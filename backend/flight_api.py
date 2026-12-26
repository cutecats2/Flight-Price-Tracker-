import os
import requests

from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

API_KEY = os.getenv("SERPAPI_API_KEY")


def search_flights(origin, destination, departure, return_date):

    if not API_KEY:
        raise RuntimeError("Missing SerpApi API key.")

    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": destination,
        "outbound_date": departure,
        "return_date": return_date,
        "currency": "CAD",
        "gl": "ca",
        "hl": "en",
        "type": 1,
        "adults": 1,
        "travel_class": 1,
        "api_key": API_KEY
    }

    try:
        response = requests.get(
            "https://serpapi.com/search.json",
            params=params,
            timeout=30
        )
        response.raise_for_status()
        data = response.json()

    except (requests.RequestException, ValueError):
        raise RuntimeError("Flight API request failed.") from None

    if data.get("error"):
        raise RuntimeError("Flight provider returned an error.")

    flights = (
        data.get("best_flights", [])
        + data.get("other_flights", [])
    )

    prices = [
        flight["price"]
        for flight in flights
        if isinstance(flight.get("price"), (int, float))
        and flight["price"] > 0
    ]

    insights = data.get("price_insights") or {}

    return {
        "lowest_price": min(prices) if prices else None,
        "currency": "CAD",
        "number_of_flights": len(prices),
        "price_level": insights.get("price_level"),
        "typical_price_range": insights.get("typical_price_range"),
        "historical_prices": insights.get("price_history", [])
    }