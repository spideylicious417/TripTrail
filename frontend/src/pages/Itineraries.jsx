import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import "./Itineraries.css";

const TIPS = [
  "Don't forget to bring sunscreen and a reusable water bottle!",
  "Keep digital and printed copies of your bookings.",
  "Carry some cash. Small islands and local shops may not accept cards.",
  "Check the weather forecast a few days before you leave.",
  "Arrive early at popular spots to beat the crowds.",
];
const EMPTY_ACT = { destination_id: "", day_date: "", activity: "", start_time: "" };

const sized = (url, w) => (url && url.includes("unsplash.com") ? `${url}?w=${w}&q=80` : url);
const peso = (n) => `₱${Number(n).toLocaleString()}`;
const day10 = (s) => (s ? String(s).slice(0, 10) : "");
const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt = (s, opts) => new Date(`${day10(s)}T00:00:00`).toLocaleDateString("en-US", opts);
const range = (a, b) =>
  a && b
    ? `${fmt(a, { month: "short", day: "numeric" })} – ${fmt(b, { month: "short", day: "numeric", year: "numeric" })}`
    : "No dates set";
const fmtTime = (t) => {
  if (!t) return "";
  const [h, m] = t.split(":");
  const hr = Number(h);
  return `${((hr + 11) % 12) + 1}:${m} ${hr >= 12 ? "PM" : "AM"}`;
};
const daysBetween = (start, end) => {
  const out = [];
  const d = new Date(`${day10(start)}T00:00:00`);
  const e = new Date(`${day10(end)}T00:00:00`);
  while (d <= e && out.length < 60) {
    out.push(toISO(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
};

export default function Itineraries() {
  const navigate = useNavigate();
  const location = useLocation();
  const [trips, setTrips] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [trip, setTrip] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const [actModal, setActModal] = useState(null); // { id? } | null
  const [actForm, setActForm] = useState(EMPTY_ACT);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const loadTrips = useCallback(async (selectId) => {
    const { data } = await api.get("/itineraries");
    setTrips(data);
    setSelectedId((cur) =>
      selectId ?? (data.some((t) => t.id === cur) ? cur : data[0]?.id ?? null)
    );
    setLoading(false);
  }, []);

  const loadTrip = useCallback(async (id) => {
    const { data } = await api.get(`/itineraries/${id}`);
    setTrip(data);
  }, []);

  useEffect(() => {
    loadTrips(location.state?.selectId).catch(() => { setLoading(false); showToast("Could not load your trips"); });
    api.get("/destinations").then((r) => setDestinations(r.data)).catch(() => {});
  }, [loadTrips]);

  useEffect(() => {
    if (!selectedId) return setTrip(null);
    loadTrip(selectedId).catch(() => showToast("Could not load this trip"));
  }, [selectedId, loadTrip]);

  // ---- derived data ----
  const groups = useMemo(() => {
    if (!trip) return [];
    const items = trip.items || [];
    const dates = trip.start_date && trip.end_date ? daysBetween(trip.start_date, trip.end_date) : [];
    const g = dates.map((date, i) => ({
      key: date, label: `Day ${i + 1}`, date,
      items: items.filter((it) => day10(it.day_date) === date),
    }));
    const loose = items.filter((it) => !it.day_date || !dates.includes(day10(it.day_date)));
    if (loose.length) g.push({ key: "loose", label: "Unscheduled", date: null, items: loose });
    return g;
  }, [trip]);

  const scheduled = groups.filter((g) => g.date);
  const completedDays = scheduled.filter((g) => g.items.length && g.items.every((i) => i.done)).length;
  const pct = scheduled.length ? Math.round((completedDays / scheduled.length) * 100) : 0;
  const prefs = trip?.preferences ? trip.preferences.split(",").filter(Boolean) : [];

  // ---- trip actions ----
  const deleteTrip = async () => {
    if (!window.confirm(`Delete "${trip.title}" and all its activities?`)) return;
    try {
      await api.delete(`/itineraries/${selectedId}`);
      setTrip(null);
      await loadTrips(null);
      showToast("Trip deleted");
    } catch {
      showToast("Could not delete trip");
    }
  };

  // ---- activity actions ----
  const openAddActivity = (date = "") => {
    setActForm({ ...EMPTY_ACT, destination_id: trip.destination_id ? String(trip.destination_id) : "", day_date: date });
    setActModal({});
  };
  const openEditActivity = (it) => {
    setActForm({
      destination_id: String(it.destination_id),
      day_date: day10(it.day_date),
      activity: it.activity || "",
      start_time: it.start_time ? it.start_time.slice(0, 5) : "",
    });
    setActModal({ id: it.id });
  };

  const saveActivity = async (e) => {
    e.preventDefault();
    const payload = { ...actForm, start_time: actForm.start_time ? `${actForm.start_time}:00` : null };
    try {
      if (actModal.id) await api.put(`/itineraries/${selectedId}/items/${actModal.id}`, payload);
      else await api.post(`/itineraries/${selectedId}/items`, payload);
      setActModal(null);
      await loadTrip(selectedId);
    } catch {
      showToast("Could not save activity");
    }
  };

  const toggleDone = async (it) => {
    const done = !it.done;
    setTrip((t) => ({ ...t, items: t.items.map((x) => (x.id === it.id ? { ...x, done: done ? 1 : 0 } : x)) }));
    try {
      await api.put(`/itineraries/${selectedId}/items/${it.id}`, { done });
    } catch {
      showToast("Could not update activity");
      loadTrip(selectedId);
    }
  };

  const deleteActivity = async (it) => {
    if (!window.confirm("Remove this activity?")) return;
    try {
      await api.delete(`/itineraries/${selectedId}/items/${it.id}`);
      await loadTrip(selectedId);
    } catch {
      showToast("Could not remove activity");
    }
  };

  // ---- quick actions ----
  const tripText = () => {
    const lines = [
      trip.title,
      trip.destination_name ? `${trip.destination_name}, ${trip.destination_location}` : "",
      range(trip.start_date, trip.end_date),
      `Travelers: ${trip.travelers}`,
      trip.budget ? `Budget: ${peso(trip.budget)}` : "",
      "",
    ];
    groups.forEach((g) => {
      lines.push(g.date ? `${g.label} - ${fmt(g.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}` : g.label);
      g.items.forEach((i) =>
        lines.push(`  ${fmtTime(i.start_time)} ${i.activity || ""} (${i.destination_name})`.replace("  ", "  - "))
      );
      lines.push("");
    });
    return lines.filter((l, i) => l !== "" || i > 5).join("\n");
  };

  const downloadTrip = () => {
    const blob = new Blob([tripText()], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${trip.title.replace(/\s+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const shareTrip = async () => {
    try {
      await navigator.clipboard.writeText(tripText());
      showToast("Trip copied to clipboard!");
    } catch {
      showToast("Could not copy. Try Download instead.");
    }
  };

  const mapUrl =
    trip?.latitude && trip?.longitude
      ? `https://www.openstreetmap.org/?mlat=${trip.latitude}&mlon=${trip.longitude}#map=12/${trip.latitude}/${trip.longitude}`
      : null;

  return (
    <div className="it">
      <section className="it-hero">
        <h1>My Itinerary</h1>
        <p>Plan, organize, and keep track of your travel adventures.</p>
      </section>

      {toast && <p className="it-toast">{toast}</p>}

      <div className="it-layout">
        {/* SIDEBAR */}
        <aside className="it-side">
          <h3>🧳 My Trips</h3>
          <button className="it-new" onClick={() => navigate("/itineraries/new")}>＋ New Itinerary</button>

          <div className="it-trips">
            {trips.map((t) => (
              <button
                key={t.id}
                className={`it-trip ${t.id === selectedId ? "active" : ""}`}
                onClick={() => setSelectedId(t.id)}
              >
                <div className="it-thumb">
                  {t.destination_image && <img src={sized(t.destination_image, 200)} alt="" />}
                </div>
                <div>
                  <b>{t.title}</b>
                  <small>📅 {range(t.start_date, t.end_date)}</small>
                </div>
              </button>
            ))}
            {!loading && trips.length === 0 && (
              <p className="it-muted">No trips yet. Create your first itinerary!</p>
            )}
          </div>
        </aside>

        {/* MAIN */}
        <section className="it-main">
          {!trip && !loading && (
            <div className="it-card it-empty">
              <h2>Start planning</h2>
              <p>Create a new itinerary, or add destinations to one from their details page.</p>
            </div>
          )}

          {trip && (
            <>
              {/* OVERVIEW */}
              <div className="it-card it-overview">
                <div className="it-cover">
                  {trip.destination_image && <img src={sized(trip.destination_image, 700)} alt="" />}
                </div>
                <div className="it-ov-body">
                  <div className="it-ov-top">
                    <h2>{trip.title}</h2>
                    <div className="it-btns">
                      <button className="it-ghost" onClick={() => navigate(`/itineraries/${selectedId}/edit`)}>✎ Edit</button>
                      <button className="it-ghost" onClick={shareTrip}>⤴ Share</button>
                      <button className="it-ghost danger" onClick={deleteTrip}>🗑 Delete</button>
                    </div>
                  </div>

                  <div className="it-ov-grid">
                    <ul className="it-facts">
                      <li>📍 {trip.destination_name ? `${trip.destination_name}, ${trip.destination_location}` : "No destination set"}</li>
                      <li>📅 {range(trip.start_date, trip.end_date)}{scheduled.length > 0 && ` (${scheduled.length} days)`}</li>
                      <li>👥 {trip.travelers} traveler{trip.travelers > 1 ? "s" : ""}</li>
                      {prefs.length > 0 && (
                        <li className="it-tags">{prefs.map((p) => <span key={p}>{p}</span>)}</li>
                      )}
                    </ul>
                    <div className="it-summary">
                      <h4>Trip Summary</h4>
                      <p><small>Estimated Budget</small><b>{trip.budget ? peso(trip.budget) : "—"}</b></p>
                      <p><small>Destination Rating</small><b>{trip.destination_rating ? `${Number(trip.destination_rating).toFixed(1)} / 5` : "—"}</b></p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="it-cols">
                {/* DETAILS */}
                <div className="it-card">
                  <div className="it-card-head">
                    <h2>📅 Itinerary Details</h2>
                    <button className="it-add" onClick={() => openAddActivity()}>＋ Add Activity</button>
                  </div>

                  {groups.length === 0 && (
                    <p className="it-muted">Set start and end dates (Edit) to see your daily schedule.</p>
                  )}

                  <div className="it-days">
                    {groups.map((g) => {
                      const cover = g.items.find((i) => i.destination_image)?.destination_image;
                      return (
                        <div className="it-day" key={g.key}>
                          <div className="it-day-label">
                            <b>{g.label}</b>
                            {g.date && <small>{fmt(g.date, { month: "short", day: "numeric", weekday: "short" })}</small>}
                          </div>
                          <div className="it-day-img">{cover && <img src={sized(cover, 300)} alt="" />}</div>
                          <div className="it-day-body">
                            {g.items.length === 0 && <p className="it-muted">Nothing planned yet.</p>}
                            {g.items.map((it) => (
                              <div className={`it-act ${it.done ? "done" : ""}`} key={it.id}>
                                <input type="checkbox" checked={!!it.done} onChange={() => toggleDone(it)} />
                                <div className="it-act-text">
                                  <b>{it.activity || it.destination_name}</b>
                                  <small>
                                    {fmtTime(it.start_time) && `${fmtTime(it.start_time)} · `}
                                    <Link to={`/destinations/${it.destination_id}`}>{it.destination_name}</Link>
                                  </small>
                                </div>
                                <button className="it-icon" title="Edit" onClick={() => openEditActivity(it)}>✎</button>
                                <button className="it-icon" title="Remove" onClick={() => deleteActivity(it)}>✕</button>
                              </div>
                            ))}
                          </div>
                          {g.date && (
                            <button className="it-view" onClick={() => openAddActivity(g.date)}>＋ Add</button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT COLUMN */}
                <div className="it-right">
                  <div className="it-card">
                    <h2>Travel Progress</h2>
                    <div className="it-ring" style={{ "--deg": `${pct * 3.6}deg` }}>
                      <span>{pct}%</span>
                    </div>
                    <p className="it-center">{completedDays} of {scheduled.length} days completed</p>
                  </div>

                  <div className="it-card">
                    <h2>Quick Actions</h2>
                    <ul className="it-quick">
                      <li>
                        {mapUrl
                          ? <a href={mapUrl} target="_blank" rel="noreferrer">🗺 View Map</a>
                          : <span className="it-muted">🗺 View Map (pick a destination)</span>}
                      </li>
                      <li><button onClick={downloadTrip}>⬇ Download Itinerary</button></li>
                      <li><button onClick={shareTrip}>⤴ Share Trip</button></li>
                    </ul>
                  </div>
                </div>
              </div>

              <p className="it-tip">💡 <b>Travel Tip:</b> {TIPS[trip.id % TIPS.length]}</p>
            </>
          )}
        </section>
      </div>

      {/* ACTIVITY MODAL */}
      {actModal && (
        <div className="it-overlay" onClick={() => setActModal(null)}>
          <form className="it-modal" onClick={(e) => e.stopPropagation()} onSubmit={saveActivity}>
            <h3>{actModal.id ? "Edit Activity" : "Add Activity"}</h3>

            <label>Activity</label>
            <input value={actForm.activity} placeholder="e.g. Island hopping tour"
              onChange={(e) => setActForm({ ...actForm, activity: e.target.value })} />

            <label>Destination</label>
            <select required value={actForm.destination_id}
              onChange={(e) => setActForm({ ...actForm, destination_id: e.target.value })}>
              <option value="">Select a destination</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.location}</option>)}
            </select>

            <div className="it-row">
              <div>
                <label>Date</label>
                <input type="date" value={actForm.day_date}
                  min={day10(trip.start_date)} max={day10(trip.end_date)}
                  onChange={(e) => setActForm({ ...actForm, day_date: e.target.value })} />
              </div>
              <div>
                <label>Time</label>
                <input type="time" value={actForm.start_time}
                  onChange={(e) => setActForm({ ...actForm, start_time: e.target.value })} />
              </div>
            </div>

            <div className="it-modal-actions">
              <button type="button" className="it-cancel" onClick={() => setActModal(null)}>Cancel</button>
              <button type="submit">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}