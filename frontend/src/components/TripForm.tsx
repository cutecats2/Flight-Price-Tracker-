import { useState } from "react";

function TripForm() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
    const [departureDate, setDepartureDate] = useState("");
    const [returnDate, setReturnDate] = useState("");
    const [travellers, setTravellers] = useState(1);
    const [budget, setBudget] = useState(800);

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  const trip = {
    origin,
    destination,
    departureDate,
    returnDate,
    travellers,
    budget,
  };

  console.log(trip);
}
  return (
    <form onSubmit={handleSubmit}>
      <h2>Track a New Trip</h2>

      <label>Flying from</label>
      <input
        type="text"
        placeholder="Toronto (YYZ)"
        value={origin}
        onChange={(e) => setOrigin(e.target.value)}
      />

      <label>Flying to</label>
      <input
        type="text"
        placeholder="Barcelona (BCN)"
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
      />

        <label>Departure Date</label>
        <input
        type="date"
        value={departureDate}
        onChange={(e) => setDepartureDate(e.target.value)}
        />

        <label>Return Date</label>
        <input
        type="date"
        value={returnDate}
        onChange={(e) => setReturnDate(e.target.value)}
        />

        <label>Number of Travellers</label>
        <input
        type="number"
        min={1}
        value={travellers}
        onChange={(e) => setTravellers(Number(e.target.value))}
        />

        <label>Budget (CAD per person)</label>
        <input
        type="number"
        min={1}
        value={budget}
        onChange={(e) => setBudget(Number(e.target.value))}
        />

        <button type="submit">Track Flight</button>
    </form>
  );
}

export default TripForm;