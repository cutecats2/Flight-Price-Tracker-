import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Plane, RefreshCw } from "lucide-react";

interface Trip {
  id: number;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travellers: number;
  budget: number;
  flexibility: number;
}

interface Price {
  price: number;
  observed_at?: string;
  checked_at?: string;
  source?: string;
}

interface FlightResult {
  lowest_price: number;
  price_level: string;
  typical_price_range: number[];
  estimated_group_cost: number;
  within_budget: boolean;
}

const API = "http://localhost:8000";

function TripDashboard() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<number | null>(null);
  const [prices, setPrices] = useState<Price[]>([]);
  const [result, setResult] = useState<FlightResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchTrips() {
    try {
      const response = await fetch(`${API}/trips`);

      if (!response.ok) {
        throw new Error("Unable to retrieve trips.");
      }

      const data: Trip[] = await response.json();
      setTrips(data);

      setSelectedTrip((previous) =>
        data.some((trip) => trip.id === previous)
          ? previous
          : data[0]?.id ?? null
      );
    } catch (error) {
      setError("Unable to retrieve trips.");
    }
  }

  useEffect(() => {
    fetchTrips();
  }, []);

  async function fetchPrices(tripId: number) {
    const response = await fetch(`${API}/trips/${tripId}/prices`);

    if (!response.ok) {
      throw new Error("Unable to retrieve price history.");
    }

    const data = await response.json();
    setPrices(data);
  }

  useEffect(() => {
    setResult(null);
    setPrices([]);

    if (selectedTrip !== null) {
      fetchPrices(selectedTrip).catch((error) =>
        setError(error.message)
      );
    }
  }, [selectedTrip]);

  async function checkPrice() {
    if (selectedTrip === null) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/trips/${selectedTrip}/check`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Price check failed.");
      }

      setResult(data);
      await fetchPrices(selectedTrip);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to retrieve price."
      );
    } finally {
      setLoading(false);
    }
  }

  const trip = trips.find((t) => t.id === selectedTrip);

  const latestPrice =
    result?.lowest_price ??
    [...prices].reverse().find((p) => p.source === "tracked")?.price ??
    prices.at(-1)?.price;

  const lowestPrice = prices.length
    ? Math.min(...prices.map((p) => p.price))
    : null;

  const chartData = prices.map((item) => ({
    date: new Date(
      item.observed_at || item.checked_at || ""
    ).toLocaleDateString("en-CA", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    price: item.price,
  }));

  return (
    <section className="dashboard">
      <h2>Tracked Flights</h2>

      <button onClick={fetchTrips} disabled={loading}>
        Refresh Trips
      </button>

      <select
        value={selectedTrip ?? ""}
        disabled={loading}
        onChange={(e) => setSelectedTrip(Number(e.target.value))}
      >
        {trips.length === 0 && (
          <option value="">No saved trips</option>
        )}

        {trips.map((trip) => (
          <option key={trip.id} value={trip.id}>
            {trip.origin} → {trip.destination}
          </option>
        ))}
      </select>

      {error && <p>{error}</p>}

      {trip && (
        <div className="trip-card">
          <h2>
            <Plane size={22} />
            {trip.origin} → {trip.destination}
          </h2>

          <p>
            {trip.departureDate} to {trip.returnDate}
          </p>

          <p>{trip.travellers} travellers</p>

          <div className="price-grid">
            <div>
              <p>Latest Recorded Price</p>
              <h1>
                {latestPrice !== undefined
                  ? `$${latestPrice}`
                  : "Not checked"}
              </h1>
            </div>

            <div>
              <p>Historical Low</p>
              <h1>
                {lowestPrice !== null
                  ? `$${lowestPrice}`
                  : "—"}
              </h1>
            </div>

            <div>
              <p>Target Budget</p>
              <h1>${trip.budget}</h1>
            </div>
          </div>

          {result && (
            <div>
              <p>Price level: {result.price_level || "Unknown"}</p>

              <p>
                Estimated group total: $
                {result.estimated_group_cost}
              </p>

              <p>
                {result.within_budget
                  ? "Within your budget!"
                  : "Currently above your budget."}
              </p>
            </div>
          )}

          <button onClick={checkPrice} disabled={loading}>
            <RefreshCw size={16} />
            {loading ? "Checking Prices..." : "Check Live Price"}
          </button>

          <h3>Historical Flight Prices (CAD per adult)</h3>

          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line
                  type="linear"
                  dataKey="price"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p>No price history recorded yet.</p>
          )}
        </div>
      )}
    </section>
  );
}

export default TripDashboard;