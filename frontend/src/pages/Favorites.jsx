import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./Favorites.css";

const PER_PAGE = 6;

const SORTS = [
  { value: "recent", label: "Recently Added" },
  { value: "name", label: "Name (A–Z)" },
  { value: "rating", label: "Highest Rated" },
];

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "";
const dateRange = (p) =>
  p.start_date ? `${fmtDate(p.start_date)}${p.end_date ? ` – ${fmtDate(p.end_date)}` : ""}` : "No dates yet";

const HeartIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);
const PinIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z" />
  </svg>
);
const StarIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2l3 6.900 7.500.7-5.700 5 1.700 7.400L12 18l-6.500 4 1.700-7.400-5.700-5 7.500-.7z" />
  </svg>
);
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
  </svg>
);

export default function Favorites() {
  const navigate = useNavigate();

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // search / filter / sort
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);

  // add-to-itinerary modal
  const [target, setTarget] = useState(null);
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    api.get("/favorites")
      .then((res) => setFavorites(res.data))
      .catch(() => setError("Could not load your favorites."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => setPage(1), [search, location, category, sort]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e) => e.key === "Escape" && setTarget(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target]);

  const locations = useMemo(() => [...new Set(favorites.map((d) => d.location))].sort(), [favorites]);
  const categories = useMemo(
    () => [...new Set(favorites.map((d) => (d.category || "").toLowerCase()).filter(Boolean))].sort(),
    [favorites]
  );

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = favorites.filter(
      (d) =>
        (!q || `${d.name} ${d.location}`.toLowerCase().includes(q)) &&
        (!location || d.location === location) &&
        (!category || (d.category || "").toLowerCase() === category)
    );
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "rating") list.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
    return list; // "recent" keeps the server order (newest first)
  }, [favorites, search, location, category, sort]);

  const filtersActive = search || location || category || sort !== "recent";
  const clearFilters = () => {
    setSearch(""); setLocation(""); setCategory(""); setSort("recent");
  };

  const totalPages = Math.max(1, Math.ceil(results.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const visible = results.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const removeFavorite = async (id) => {
    const prev = favorites;
    setFavorites((f) => f.filter((d) => d.id !== id)); // optimistic
    try {
      await api.delete(`/favorites/${id}`);
    } catch {
      setFavorites(prev);
      setError("Could not remove that favorite. Try again.");
    }
  };

  const openAdd = (d) => {
    setTarget(d);
    setSelected(null);
    setModalError("");
    setPlansLoading(true);
    api.get("/itineraries")
      .then((res) => {
        setPlans(res.data);
        if (res.data.length === 1) setSelected(res.data[0].id);
      })
      .catch(() => setModalError("Could not load your itineraries."))
      .finally(() => setPlansLoading(false));
  };

  const confirmAdd = async () => {
    if (!selected) return;
    setSaving(true);
    setModalError("");
    try {
      await api.post(`/itineraries/${selected}/items`, { destination_id: target.id });
      const plan = plans.find((p) => p.id === selected);
      setToast(`${target.name} added to "${plan?.title}".`);
      setTarget(null);
    } catch (e) {
      setModalError(e.response?.data?.message || "Could not add this destination. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fav-page">
      <header className="fav-hero">
        <div className="fav-hero-badge"><HeartIcon size={44} /></div>
        <div>
          <h1>My Favorites</h1>
          <p>Your saved destinations, all in one place.</p>
        </div>
        <svg className="fav-hero-art" viewBox="0 0 600 200" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <path d="M0 200 L170 70 L250 130 L360 20 L520 160 L600 110 L600 200Z" fill="#c9dcf7" />
          <path d="M120 200 L300 90 L420 170 L520 80 L600 150 L600 200Z" fill="#a9c6f2" />
          <path d="M60 70 C 160 20, 240 90, 360 40" fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="6 6" />
        </svg>
      </header>

      <main className="fav-content">
        {error && <p className="fav-error" role="alert">{error}</p>}

        {loading ? (
          <p className="fav-state">Loading your favorites…</p>
        ) : favorites.length === 0 ? (
          <div className="fav-state">
            <p>No favorites yet. Tap the heart on any destination to save it here.</p>
            <button className="fav-btn fav-btn-primary fav-cta" onClick={() => navigate("/destinations")}>
              Browse destinations
            </button>
          </div>
        ) : (
          <>
            {/* Search + filter */}
            <div className="fav-toolbar">
              <div className="fav-search">
                <SearchIcon />
                <input
                  placeholder="Search saved destinations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search saved destinations"
                />
              </div>
              <select value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Filter by location">
                <option value="">All Locations</option>
                {locations.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c} value={c}>{cap(c)}</option>)}
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort favorites">
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              {filtersActive && (
                <button className="fav-clear" onClick={clearFilters}>Clear</button>
              )}
            </div>

            {results.length === 0 ? (
              <div className="fav-state">
                <p>No saved destinations match your search.</p>
                <button className="fav-btn fav-btn-outline fav-cta" onClick={clearFilters}>Clear filters</button>
              </div>
            ) : (
              <div className="fav-grid">
                {visible.map((d) => (
                  <article className="fav-card" key={d.id}>
                    <div className="fav-img-wrap">
                      {d.image_url && <img src={`${d.image_url}?w=600&q=80`} alt={d.name} loading="lazy" />}
                      <button
                        className="fav-heart"
                        onClick={() => removeFavorite(d.id)}
                        aria-label={`Remove ${d.name} from favorites`}
                      >
                        <HeartIcon />
                      </button>
                    </div>
                    <div className="fav-body">
                      <div className="fav-row">
                        <h3>{d.name}</h3>
                        {d.rating != null && (
                          <span className="fav-rating"><StarIcon />{Number(d.rating).toFixed(1)}</span>
                        )}
                      </div>
                      <p className="fav-loc"><PinIcon />{d.location}</p>
                      <p className="fav-desc">{d.description}</p>
                      <div className="fav-actions">
                        <button className="fav-btn fav-btn-outline" onClick={() => navigate(`/destinations/${d.id}`)}>
                          <PinIcon /> View Details
                        </button>
                        <button className="fav-btn fav-btn-primary" onClick={() => openAdd(d)}>
                          + Add to Itinerary
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {results.length > 0 && totalPages > 1 && (
              <nav className="fav-pager" aria-label="Favorites pages">
                <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">‹</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    className={n === current ? "active" : ""}
                    aria-current={n === current ? "page" : undefined}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                ))}
                <button disabled={current === totalPages} onClick={() => setPage(current + 1)} aria-label="Next page">›</button>
              </nav>
            )}
          </>
        )}
      </main>

      {toast && <div className="fav-toast" role="status">{toast}</div>}

      {/* Add to itinerary */}
      {target && (
        <div className="fav-overlay" onClick={() => setTarget(null)}>
          <div
            className="fav-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fav-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="fav-modal-title">Add {target.name} to an itinerary</h2>

            {plansLoading ? (
              <p className="fav-modal-note">Loading your itineraries…</p>
            ) : plans.length === 0 && !modalError ? (
              <>
                <p className="fav-modal-note">You don't have any itineraries yet.</p>
                <div className="fav-modal-actions">
                  <button className="fav-btn fav-btn-outline" onClick={() => setTarget(null)}>Cancel</button>
                  <button
                    className="fav-btn fav-btn-primary"
                    onClick={() => navigate(`/itineraries/new?destination=${target.id}`)}
                  >
                    Create itinerary
                  </button>
                </div>
              </>
            ) : (
              <>
                <ul className="fav-plans">
                  {plans.map((p) => (
                    <li key={p.id}>
                      <label className={selected === p.id ? "on" : ""}>
                        <input
                          type="radio"
                          name="plan"
                          checked={selected === p.id}
                          onChange={() => setSelected(p.id)}
                        />
                        <span>
                          <strong>{p.title}</strong>
                          <small>{dateRange(p)}</small>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                {modalError && <p className="fav-error" role="alert">{modalError}</p>}
                <div className="fav-modal-actions">
                  <button className="fav-btn fav-btn-outline" onClick={() => setTarget(null)}>Cancel</button>
                  <button
                    className="fav-btn fav-btn-primary"
                    disabled={!selected || saving}
                    onClick={confirmAdd}
                  >
                    {saving ? "Adding…" : "Add to itinerary"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}