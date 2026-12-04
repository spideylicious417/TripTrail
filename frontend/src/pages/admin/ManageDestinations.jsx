import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api";
import useFetch from "./useFetch";
import { peso } from "./utils";

const CATEGORIES = ["beach", "mountain", "city", "nature", "historical"];

export default function ManageDestinations() {
  const { data: rows, error, reload } = useFetch("/admin/destinations");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [msg, setMsg] = useState("");

  const shown = rows.filter(
    (d) =>
      `${d.name} ${d.location}`.toLowerCase().includes(q.toLowerCase()) &&
      (!cat || (d.category || "") === cat)
  );

  const remove = async (d) => {
    if (!window.confirm(`Delete "${d.name}"? Its favorites, reviews and itinerary activities are removed too.`)) return;
    try {
      await api.delete(`/admin/destinations/${d.id}`);
      setMsg("Destination deleted");
      reload();
    } catch {
      setMsg("Could not delete destination");
    }
  };

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Manage Destinations</h1>
          <p className="adm-sub">{rows.length} destinations in total</p>
        </div>
        <div className="adm-actions">
          <Link to="/admin/import" className="adm-btn ghost">Import from Wikipedia</Link>
          <Link to="/admin/destinations/new" className="adm-btn">＋ Add Destination</Link>
        </div>
      </div>

      {(msg || error) && <p className={error ? "adm-error" : "adm-toast"}>{msg || error}</p>}

      <div className="adm-card">
        <div className="adm-toolbar">
          <input placeholder="Search name or location" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th></th><th>Destination</th><th>Category</th><th>Avg budget</th><th>Rating</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((d) => (
                <tr key={d.id}>
                  <td>{d.image_url ? <img className="adm-thumb" src={d.image_url} alt="" /> : <div className="adm-thumb" />}</td>
                  <td><b>{d.name}</b><br /><small className="adm-muted">{d.location}</small></td>
                  <td><span className="adm-badge">{d.category || "others"}</span></td>
                  <td>{peso(d.avg_budget)}</td>
                  <td>{d.rating ? `★ ${Number(d.rating).toFixed(1)} (${d.review_count})` : "—"}</td>
                  <td>
                    <div className="adm-actions">
                      <Link to={`/destinations/${d.id}`} className="adm-btn ghost small">View</Link>
                      <Link to={`/admin/destinations/${d.id}/edit`} className="adm-btn ghost small">Edit</Link>
                      <button className="adm-btn danger small" onClick={() => remove(d)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="adm-empty">No destinations found.</p>}
        </div>
      </div>
    </>
  );
}