import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import "./AdminImport.css";

const CATEGORIES = ["beach", "mountain", "city", "nature", "historical"];

export default function AdminImport() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [picked, setPicked] = useState(null);
  const [category, setCategory] = useState("beach");
  const [budget, setBudget] = useState("");
  const [msg, setMsg] = useState(null); // { ok, text, id }
  const [busy, setBusy] = useState(false);

  const search = async (e) => {
    e.preventDefault();
    setMsg(null);
    setPicked(null);
    setBusy(true);
    try {
      const { data } = await api.get("/places/search", { params: { q } });
      setResults(data);
      if (data.length === 0) setMsg({ ok: false, text: "No results found." });
    } catch {
      setMsg({ ok: false, text: "Search failed. Are you logged in as admin?" });
    }
    setBusy(false);
  };

  const importPlace = async () => {
    setMsg(null);
    setBusy(true);
    try {
      const { data } = await api.post("/places/import", {
        title: picked.title,
        category,
        avg_budget: budget,
      });
      setMsg({ ok: true, text: `Imported ${data.name}!`, id: data.id });
      setPicked(null);
    } catch (err) {
    setMsg({
        ok: false,
        text: err.response?.data?.message || `Search failed (${err.response?.status || "no response from server"})`,
    });
    }
    setBusy(false);
  };

  return (
    <div className="ai">
      <h1>Import a Destination</h1>
      <p className="muted">
        Search for a place and TripTrail pulls its description, photos, and coordinates from Wikipedia.
      </p>

      <form className="ai-search" onSubmit={search}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Boracay, Chocolate Hills, Intramuros"
          required
        />
        <button type="submit" disabled={busy}>Search</button>
      </form>

      {msg && (
        <p className={msg.ok ? "toast" : "error"}>
          {msg.text}{" "}
          {msg.id && <Link to={`/destinations/${msg.id}`}>View page →</Link>}
        </p>
      )}

      <div className="ai-results">
        {results.map((r) => (
          <button
            key={r.title}
            className={`ai-item ${picked?.title === r.title ? "active" : ""}`}
            onClick={() => setPicked(r)}
          >
            <div className="ai-thumb">{r.thumbnail && <img src={r.thumbnail} alt="" />}</div>
            <div>
              <b>{r.title}</b>
              <small>{r.description}</small>
            </div>
          </button>
        ))}
      </div>

      {picked && (
        <div className="card ai-form">
          <h3>Import "{picked.title}"</h3>
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <label>Average budget (₱)</label>
          <input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} />
          <button onClick={importPlace} disabled={busy}>
            {busy ? "Importing..." : "Import destination"}
          </button>
        </div>
      )}

      <p className="muted ai-credit">Content from Wikipedia and OpenStreetMap contributors.</p>
    </div>
  );
}