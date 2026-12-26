import { useState } from "react";
import type { FormEvent } from "react";

function TripForm() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [travellers, setTravellers] = useState(1);
  const [budget, setBudget] = useState(800);
  const [flexibility, setFlexibility] = useState(0);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (origin === destination) {
      alert("Origin and destination must be different.");
      return;
    }

    if (returnDate < departureDate) {
      alert("Return date cannot precede departure date.");
      return;
    }

    const trip = {
      origin,
      destination,
      departureDate,
      returnDate,
      travellers,
      budget,
      flexibility,
    };

    setLoading(true);

    try {
      const response = await fetch("http://localhost:8000/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(trip),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Failed to save trip."
        );
      }

      console.log(data);
      alert("Trip saved successfully!");

    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : "Unable to save trip."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Track a New Trip</h2>

      <label>Flying from</label>
      <input
        type="text"
        placeholder="YYZ"
        value={origin}
        maxLength={3}
        pattern="[A-Z]{3}"
        onChange={(e) => setOrigin(e.target.value.toUpperCase())}
        required
      />

      <label>Flying to</label>
      <input
        type="text"
        placeholder="BCN"
        value={destination}
        maxLength={3}
        pattern="[A-Z]{3}"
        onChange={(e) => setDestination(e.target.value.toUpperCase())}
        required
      />

      <label>Departure Date</label>
      <input
        type="date"
        value={departureDate}
        onChange={(e) => setDepartureDate(e.target.value)}
        required
      />

      <label>Return Date</label>
      <input
        type="date"
        value={returnDate}
        min={departureDate}
        onChange={(e) => setReturnDate(e.target.value)}
        required
      />

      <label>Date Flexibility</label>
      <select
        value={flexibility}
        onChange={(e) => setFlexibility(Number(e.target.value))}
      >
        <option value={0}>Exact dates</option>
        <option value={1}>± 1 day</option>
        <option value={3}>± 3 days</option>
        <option value={7}>± 7 days</option>
      </select>

      <label>Number of Travellers</label>
      <input
        type="number"
        min={1}
        max={9}
        value={travellers}
        onChange={(e) => setTravellers(Number(e.target.value))}
        required
      />

      <label>Budget (CAD per person)</label>
      <input
        type="number"
        min={1}
        value={budget}
        onChange={(e) => setBudget(Number(e.target.value))}
        required
      />

      <button type="submit" disabled={loading}>
        {loading ? "Saving Trip..." : "Track Flight"}
      </button>
    </form>
  );
}

export default TripForm;