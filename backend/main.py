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