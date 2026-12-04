import { Fragment, useState } from "react";
import api from "../../api";
import useFetch from "./useFetch";
import { fmtDate, peso } from "./utils";

export default function ManageItineraries() {
  const { data: rows, error, reload } = useFetch("/admin/itineraries");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");

  const shown = rows.filter((t) =>
    `${t.title} ${t.user_name} ${t.destination_name || ""}`.toLowerCase().includes(q.toLowerCase())
  );

  const toggle = async (t) => {
    if (open === t.id) return setOpen(null);
    setOpen(t.id);
    setItems([]);
    try {
      setItems((await api.get(`/admin/itineraries/${t.id}/items`)).data);
    } catch {
      setMsg("Could not load activities");
    }
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete "${t.title}" by ${t.user_name}?`)) return;
    try {
      await api.delete(`/admin/itineraries/${t.id}`);
      setMsg("Itinerary deleted");
      setOpen(null);
      reload();
    } catch {
      setMsg("Could not delete itinerary");
    }
  };

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Manage Itineraries</h1>
          <p className="adm-sub">{rows.length} trips created by users</p>
        </div>
      </div>

      {(msg || error) && <p className={error ? "adm-error" : "adm-toast"}>{msg || error}</p>}

      <div className="adm-card">
        <div className="adm-toolbar">
          <input placeholder="Search trip, user or destination" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Trip</th><th>User</th><th>Destination</th><th>Dates</th><th>Budget</th><th>Activities</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <Fragment key={t.id}>
                  <tr>
                    <td><b>{t.title}</b><br /><small className="adm-muted">{t.travelers} traveler(s)</small></td>
                    <td>{t.user_name}<br /><small className="adm-muted">{t.user_email}</small></td>
                    <td>{t.destination_name || "—"}</td>
                    <td>{fmtDate(t.start_date)}{t.end_date && ` – ${fmtDate(t.end_date)}`}</td>
                    <td>{peso(t.budget)}</td>
                    <td>{t.activities}</td>
                    <td>
                      <div className="adm-actions">
                        <button className="adm-btn ghost small" onClick={() => toggle(t)}>
                          {open === t.id ? "Hide" : "View"}
                        </button>
                        <button className="adm-btn danger small" onClick={() => remove(t)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                  {open === t.id && (
                    <tr className="adm-sub-row">
                      <td colSpan={7}>
                        {items.length === 0 ? (
                          <span className="adm-muted">No activities in this trip.</span>
                        ) : (
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {items.map((i) => (
                              <li key={i.id}>
                                {i.done ? "✓ " : ""}{fmtDate(i.day_date)} {i.start_time?.slice(0, 5)} · {i.activity || "Activity"} ({i.destination_name})
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="adm-empty">No itineraries found.</p>}
        </div>
      </div>
    </>
  );
}