import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import "./DestinationDetail.css";

const formatCount = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k+` : `${n}`);
const peso = (n) => `₱${Number(n).toLocaleString()}`;

export default function DestinationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dest, setDest] = useState(null);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [isFav, setIsFav] = useState(false);
  const [toast, setToast] = useState("");

  // modal state
  const [open, setOpen] = useState(false);
  const [trips, setTrips] = useState([]);
  const [form, setForm] = useState({ itinerary_id: "", newTitle: "", day_date: "", activity: "", start_time: "" });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  // load destination
  useEffect(() => {
    setDest(null);
    setCurrent(0);
    api.get(`/destinations/${id}`)
      .then((res) => setDest(res.data))
      .catch(() => setError("Destination not found"));
  }, [id]);

  // is it already a favorite?
  useEffect(() => {
    if (!user) return setIsFav(false);
    api.get("/favorites")
      .then((res) => setIsFav(res.data.some((d) => d.id === Number(id))))
      .catch(() => {});
  }, [user, id]);

  const toggleFavorite = async () => {
    if (!user) return navigate("/login");
    try {
      if (isFav) await api.delete(`/favorites/${id}`);
      else await api.post(`/favorites/${id}`);
      setIsFav(!isFav);
    } catch {
      showToast("Could not update favorite");
    }
  };

  const openModal = async () => {
    if (!user) return navigate("/login");
    try {
      const { data } = await api.get("/itineraries");
      setTrips(data);
      setForm((f) => ({ ...f, itinerary_id: data.length ? String(data[0].id) : "new" }));
      setOpen(true);
    } catch {
      showToast("Could not load your itineraries");
    }
  };

  const addToItinerary = async (e) => {
    e.preventDefault();
    try {
      let tripId = form.itinerary_id;
      if (tripId === "new") {
        const { data } = await api.post("/itineraries", { title: form.newTitle });
        tripId = data.id;
      }
      await api.post(`/itineraries/${tripId}/items`, {
        destination_id: Number(id),
        day_date: form.day_date,
        activity: form.activity,
        start_time: form.start_time ? `${form.start_time}:00` : "",
      });
      setOpen(false);
      setForm({ itinerary_id: "", newTitle: "", day_date: "", activity: "", start_time: "" });
      showToast("Added to your itinerary!");
    } catch {
      showToast("Could not add to itinerary");
    }
  };

  if (error) return <p className="dd-state">{error}</p>;
  if (!dest) return <p className="dd-state">Loading...</p>;

  // gallery = main image + extra images
  const photos = [dest.image_url, ...(dest.images || [])].filter(Boolean);
  const tags = dest.tags ? dest.tags.split(",").map((t) => t.trim()).filter(Boolean) : [];
  const lat = Number(dest.latitude);
  const lon = Number(dest.longitude);
  const hasMap = lat && lon;

  const prev = () => setCurrent((current - 1 + photos.length) % photos.length);
  const next = () => setCurrent((current + 1) % photos.length);

  const budgetText =
    dest.budget_min && dest.budget_max
      ? `${peso(dest.budget_min)} – ${peso(dest.budget_max)}/day`
      : dest.avg_budget ? `About ${peso(dest.avg_budget)}` : "—";

  return (
    <div className="dd">
      {/* BREADCRUMBS */}
      <nav className="dd-crumbs">
        <Link to="/">🏠</Link> / <Link to="/destinations">Destinations</Link> / <span>{dest.name}</span>
      </nav>

      {toast && <p className="dd-toast">{toast}</p>}

      <div className="dd-layout">
        {/* LEFT COLUMN */}
        <div className="dd-left">
          {/* GALLERY */}
          {photos.length > 0 && (
            <section>
              <div className="dd-main-img">
                <img src={`${photos[current]}?w=1200&q=80`} alt={dest.name} />
                <span className="dd-counter">{current + 1} / {photos.length}</span>
                {photos.length > 1 && (
                  <>
                    <button className="dd-arrow left" onClick={prev} aria-label="Previous">‹</button>
                    <button className="dd-arrow right" onClick={next} aria-label="Next">›</button>
                  </>
                )}
              </div>
              {photos.length > 1 && (
                <div className="dd-thumbs">
                  {photos.map((p, i) => (
                    <button key={i} className={i === current ? "active" : ""} onClick={() => setCurrent(i)}>
                      <img src={`${p}?w=300&q=70`} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ABOUT */}
          <section className="dd-card">
            <h2>🗺 About {dest.name}</h2>
            <p>{dest.about || dest.description}</p>
          </section>

          {/* ATTRACTIONS */}
          {dest.attractions?.length > 0 && (
            <section className="dd-card">
              <h2>⭐ Top Attractions</h2>
              <div className="dd-attractions">
                {dest.attractions.map((a) => (
                  <div className="dd-attr" key={a.id}>
                    {a.image_url && <img src={`${a.image_url}?w=500&q=70`} alt={a.name} />}
                    <div>
                      <h4>{a.name}</h4>
                      {a.description && <p>{a.description}</p>}
                      <small>{Number(a.entrance_fee) > 0 ? `Entrance: ${peso(a.entrance_fee)}` : "Free entry"}</small>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <aside className="dd-right">
          <div className="dd-info">
            <span className="dd-pill">📍 {dest.location}</span>
            <button
              className={`dd-fav ${isFav ? "on" : ""}`}
              onClick={toggleFavorite}
              aria-label="Save to favorites"
              title={isFav ? "Remove from favorites" : "Save to favorites"}
            >
              {isFav ? "♥" : "♡"}
            </button>

            <h1>{dest.name}</h1>
            {dest.rating && (
              <p className="dd-rating">
                <span>★</span> <strong>{Number(dest.rating).toFixed(1)}</strong>{" "}
                <small>({formatCount(dest.review_count)} reviews)</small>
              </p>
            )}
            <p className="dd-short">{dest.description}</p>
            {tags.length > 0 && (
              <div className="dd-tags">{tags.map((t) => <span key={t}>{t}</span>)}</div>
            )}
          </div>

          <div className="dd-card dd-quick">
            <h2>Quick Info</h2>
            <ul>
              <li><span>🕒</span><div><small>Best Time to Visit</small><b>{dest.best_time || "—"}</b></div></li>
              <li><span>💰</span><div><small>Estimated Budget</small><b>{budgetText}</b></div></li>
              <li><span>✈️</span><div><small>Travel Time</small><b>{dest.travel_time || "—"}</b></div></li>
            </ul>
            <button className="dd-add" onClick={openModal}>＋ Add to Itinerary</button>
          </div>

          {hasMap && (
            <div className="dd-card">
              <h2>📍 Location</h2>
              <div className="dd-map">
                <iframe
                  title="Map"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.06}%2C${lat - 0.04}%2C${lon + 0.06}%2C${lat + 0.04}&layer=mapnik&marker=${lat}%2C${lon}`}
                />
                <a
                  className="dd-map-link"
                  href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=13/${lat}/${lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Map ↗
                </a>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* ADD TO ITINERARY MODAL */}
      {open && (
        <div className="dd-overlay" onClick={() => setOpen(false)}>
          <form className="dd-modal" onClick={(e) => e.stopPropagation()} onSubmit={addToItinerary}>
            <h3>Add {dest.name} to a trip</h3>

            <label>Trip</label>
            <select
              value={form.itinerary_id}
              onChange={(e) => setForm({ ...form, itinerary_id: e.target.value })}
            >
              {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              <option value="new">＋ Create a new trip</option>
            </select>

            {form.itinerary_id === "new" && (
              <input
                placeholder="New trip name (e.g. Boracay Getaway)"
                value={form.newTitle}
                onChange={(e) => setForm({ ...form, newTitle: e.target.value })}
                required
              />
            )}

            <label>Date</label>
            <input type="date" value={form.day_date} onChange={(e) => setForm({ ...form, day_date: e.target.value })} />

            <label>Time</label>
            <input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />

            <label>Activity</label>
            <input
              placeholder="e.g. Island hopping"
              value={form.activity}
              onChange={(e) => setForm({ ...form, activity: e.target.value })}
            />

            <div className="dd-modal-actions">
              <button type="button" className="dd-cancel" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit">Add</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}