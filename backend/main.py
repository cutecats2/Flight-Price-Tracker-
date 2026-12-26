from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from datetime import date
from pathlib import Path
import sqlite3
from flight_api import search_flights
from datetime import datetime, timezone

app = FastAPI()

DB_PATH = Path(__file__).with_name("trips.db")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Trip(BaseModel):
    origin: str
    destination: str
    departureDate: date
    returnDate: date
    travellers: int = Field(ge=1, le=9)
    budget: float = Field(gt=0)
    flexibility: int = Field(default=0, ge=0, le=7)


with sqlite3.connect(DB_PATH) as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS trips (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            origin TEXT NOT NULL,
            destination TEXT NOT NULL,
            departureDate TEXT NOT NULL,
            returnDate TEXT NOT NULL,
            travellers INTEGER NOT NULL,
            budget REAL NOT NULL,
            flexibility INTEGER NOT NULL
        )
    """)

with sqlite3.connect(DB_PATH) as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS price_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            trip_id INTEGER NOT NULL,
            price REAL NOT NULL,
            checked_at TEXT NOT NULL,
            FOREIGN KEY (trip_id) REFERENCES trips(id)
        )
    """)

with sqlite3.connect(DB_PATH) as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS provider_history (
            trip_id INTEGER NOT NULL,
            observed_at TEXT NOT NULL,
            price REAL NOT NULL,
            PRIMARY KEY (trip_id, observed_at),
            FOREIGN KEY (trip_id) REFERENCES trips(id)
        )
    """)


@app.get("/")
def home():
    return {"message": "Flight Tracker API is running"}


@app.post("/trips")
def create_trip(trip: Trip):
    if trip.returnDate < trip.departureDate:
        raise HTTPException(
            status_code=400,
            detail="Return date cannot precede departure date"
        )

    if trip.departureDate < date.today():
        raise HTTPException(
            status_code=400,
            detail="Departure date cannot be in the past"
        )

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute(
            """
            INSERT INTO trips (
                origin, destination, departureDate,
                returnDate, travellers, budget, flexibility
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                trip.origin.upper(),
                trip.destination.upper(),
                str(trip.departureDate),
                str(trip.returnDate),
                trip.travellers,
                trip.budget,
                trip.flexibility
            )
        )

        trip_id = cursor.lastrowid

    return {"message": "Trip saved", "id": trip_id}


@app.get("/trips")
def get_trips():
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row

        rows = conn.execute("SELECT * FROM trips").fetchall()

        return [dict(row) for row in rows]

@app.post("/trips/{trip_id}/check")
def check_price(trip_id: int):

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row

        trip = conn.execute(
            "SELECT * FROM trips WHERE id = ?",
            (trip_id,)
        ).fetchone()

    if trip is None:
        raise HTTPException(
            status_code=404,
            detail="Trip not found"
        )

    try:
        result = search_flights(
            trip["origin"],
            trip["destination"],
            trip["departureDate"],
            trip["returnDate"]
        )

    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )

    price = result["lowest_price"]

    if price is None:
        raise HTTPException(
            status_code=404,
            detail="No flight prices found"
        )

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO price_history
            (trip_id, price, checked_at)
            VALUES (?, ?, ?)
            """,
            (
                trip_id,
                price,
                datetime.now(timezone.utc).isoformat()
            )
        )

    with sqlite3.connect(DB_PATH) as conn:
        for timestamp, historical_price in result.get(
            "historical_prices", []
        ):
            observed_at = datetime.fromtimestamp(
                timestamp, timezone.utc
            ).isoformat()

            conn.execute(
                """
                INSERT OR IGNORE INTO provider_history
                (trip_id, observed_at, price)
                VALUES (?, ?, ?)
                """,
                (trip_id, observed_at, historical_price)
            )

    return {
        "trip_id": trip_id,
        **result,
        "estimated_group_cost": price * trip["travellers"],
        "within_budget": price <= trip["budget"]
    }

@app.get("/trips/{trip_id}/prices")
def get_price_history(trip_id: int):

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row

        prices = conn.execute(
            """
            SELECT price, checked_at AS observed_at,
                   'tracked' AS source
            FROM price_history
            WHERE trip_id = ?

            UNION ALL

            SELECT price, observed_at,
                   'provider' AS source
            FROM provider_history
            WHERE trip_id = ?

            ORDER BY observed_at ASC
            """,
            (trip_id, trip_id)
        ).fetchall()

    return [dict(price) for price in prices]