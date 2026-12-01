import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import "./TripForm.css";

const PREFS = ["Relaxation", "Adventure", "Culture", "Food", "Nature", "Nightlife"];
const EMPTY = { title: "", destination_id: "", start_date: "", end_date: "", travelers: 1, budget: "", preferences: [] };
const day10 = (s) => (s ? String(s).slice(0, 10) : "");

export default function TripForm() {
  const { id } = useParams(); // present when editing
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/destinations").then((r) => setDestinations(r.data)).catch(() => {});
    if (editing) {
      api.get(`/itineraries/${id}`)
        .then(({ data }) =>
          setForm({
            title: data.title,
            destination_id: data.destination_id ? String(data.destination_id) : "",
            start_date: day10(data.start_date),
            end_date: day10(data.end_date),
            travelers: data.travelers || 1,
            budget: data.budget || "",
            preferences: data.preferences ? data.preferences.split(",").filter(Boolean) : [],
          })
        )
        .catch(() => setError("Could not load this trip"));
    }
  }, [id, editing]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const togglePref = (p) =>
    setForm((f) => ({
      ...f,
      preferences: f.preferences.includes(p) ? f.preferences.filter((x) => x !== p) : [...f.preferences, p],
    }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.start_date && form.end_date && form.end_date < form.start_date)
      return setError("End date must be after the start date");

    const payload = { ...form, preferences: form.preferences.join(",") };
    try {
      let tripId = id;
      if (editing) await api.put(`/itineraries/${id}`, payload);
      else tripId = (await api.post("/itineraries", payload)).data.id;
      navigate("/itineraries", { state: { selectId: Number(tripId) } });
    } catch (err) {
      setError(err.response?.data?.message || "Could not save trip");
    }
  };

  return (
    <div className="tf">
      <Link to="/itineraries" className="tf-back">← Back to My Itinerary</Link>

      <form className="tf-card" onSubmit={handleSubmit}>
        <h1>{editing ? "Edit Trip" : "New Itinerary"}</h1>
        <p className="tf-sub">Fill in the details of your trip. You can add activities afterward.</p>

        {error && <p className="error">{error}</p>}

        <label>Trip name</label>
        <input required value={form.title} placeholder="e.g. Boracay Getaway" onChange={set("title")} />

        <label>Destination</label>
        <select value={form.destination_id} onChange={set("destination_id")}>
          <option value="">No specific destination</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>{d.name} · {d.location}</option>
          ))}
        </select>

        <div className="tf-row">
          <div>
            <label>Start date</label>
            <input type="date" value={form.start_date} onChange={set("start_date")} />
          </div>
          <div>
            <label>End date</label>
            <input type="date" value={form.end_date} min={form.start_date} onChange={set("end_date")} />
          </div>
        </div>

        <div className="tf-row">
          <div>
            <label>Travelers</label>
            <input type="number" min="1" value={form.travelers} onChange={set("travelers")} />
          </div>
          <div>
            <label>Estimated budget (₱)</label>
            <input type="number" min="0" value={form.budget} onChange={set("budget")} />
          </div>
        </div>

        <label>Travel preferences</label>
        <div className="tf-chips">
          {PREFS.map((p) => (
            <button
              type="button"
              key={p}
              className={form.preferences.includes(p) ? "on" : ""}
              onClick={() => togglePref(p)}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="tf-actions">
          <Link to="/itineraries" className="tf-cancel">Cancel</Link>
          <button type="submit">{editing ? "Save changes" : "Create itinerary"}</button>
        </div>
      </form>
    </div>
  );
}