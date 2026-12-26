import TripForm from "./components/TripForm";
import TripDashboard from "./components/TripDashboard";
import "./App.css";

function App() {
  return (
    <main>
      <h1>FareForecast</h1>
      <p>Find the best time to book your next trip.</p>

      <TripForm />
      <TripDashboard />
    </main>
  );
}

export default App;