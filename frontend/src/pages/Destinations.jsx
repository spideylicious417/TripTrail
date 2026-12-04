import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import "./Destinations.css";

const CATEGORIES = ["beach", "mountain", "city", "nature", "historical"];

const BUDGETS = [
  { label: "Any Budget", min: 0, max: Infinity },
  { label: "Under ₱5,000", min: 0, max: 5000 },
  { label: "₱5,000 – ₱10,000", min: 5000, max: 10000 },
  { label: "₱10,000 – ₱20,000", min: 10000, max: 20000 },
  { label: "Over ₱20,000", min: 20000, max: Infinity },
];

const SORTS = [
  { value: "popular", label: "Most Popular" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name", label: "Name (A–Z)" },
];

const PAGE_SIZE = 6;
const DEFAULT_FILTERS = { location: "", categories: [], budget: 0, sort: "popular" };

const formatCount = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k+` : `${n}`);

export default function Destinations() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [all, setAll] = useState([]);
  const [favorites, setFavorites] = useState(new Set());
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [draft, setDraft] = useState(DEFAULT_FILTERS);     // what the sidebar shows
  const [applied, setApplied] = useState(DEFAULT_FILTERS); // what's actually used
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // load destinations once
  useEffect(() => {
    api.get("/destinations")
      .then((res) => setAll(res.data))
      .catch(() => setMessage("Could not load destinations"));
  }, []);

  // load my favorites (only when logged in)
  useEffect(() => {
    if (!user) return setFavorites(new Set());
    api.get("/favorites")
      .then((res) => setFavorites(new Set(res.data.map((d) => d.id))))
      .catch(() => {});
  }, [user]);

  // keep search box in sync when arriving from the homepage search
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  // go back to page 1 whenever the results change
  useEffect(() => setPage(1), [search, applied]);

  const locations = useMemo(
    () => [...new Set(all.map((d) => d.location))].sort(),
    [all]
  );

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    const { min, max } = BUDGETS[applied.budget];

    const filtered = all.filter((d) => {
      const cat = (d.category || "").toLowerCase();
      const budget = Number(d.avg_budget) || 0;

      if (q && !`${d.name} ${d.location}`.toLowerCase().includes(q)) return false;
      if (applied.location && d.location !== applied.location) return false;
      if (applied.categories.length) {
        const known = CATEGORIES.includes(cat);
        const match =
          applied.categories.includes(cat) ||
          (applied.categories.includes("others") && !known);
        if (!match) return false;
      }
      if (budget < min || budget > max) return false;
      return true;
    });

    return filtered.sort((a, b) => {
      switch (applied.sort) {
        case "price-asc": return a.avg_budget - b.avg_budget;
        case "price-desc": return b.avg_budget - a.avg_budget;
        case "name": return a.name.localeCompare(b.name);
        default: return (Number(b.rating) || 0) - (Number(a.rating) || 0);
      }
    });
  }, [all, search, applied]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const visible = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleCategory = (cat) =>
    setDraft((d) => ({
      ...d,
      categories: d.categories.includes(cat)
        ? d.categories.filter((c) => c !== cat)
        : [...d.categories, cat],
    }));

  const resetFilters = () => {
    setDraft(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    setSearch("");
  };

  const toggleFavorite = async (id) => {
    if (!user) return navigate("/login");
    const isFav = favorites.has(id);
    try {
      if (isFav) await api.delete(`/favorites/${id}`);
      else await api.post(`/favorites/${id}`);
      setFavorites((prev) => {
        const next = new Set(prev);
        isFav ? next.delete(id) : next.add(id);
        return next;
      });
    } catch {
      setMessage("Could not update favorite");
      setTimeout(() => setMessage(""), 2000);
    }
  };

  return (
    <div className="dp">
      {/* HERO */}
      <section className="dp-hero">
        <h1>Discover Amazing Places</h1>
        <p>Find your next adventure, one destination at a time.</p>
      </section>

      <div className="dp-layout">
        {/* SIDEBAR */}
        <aside className={`dp-sidebar ${filtersOpen ? "open" : ""}`}>
          <button
            type="button"
            className="dp-side-toggle"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls="dp-filter-body"
          >
            <span>☰ Filter Results</span>
            <span className="dp-chevron">▾</span>
          </button>

          <div className="dp-filter-body" id="dp-filter-body">
            <label className="dp-label">📍 Location</label>
            <select
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
            >
              <option value="">All Locations</option>
              {locations.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>

            <label className="dp-label">▦ Category</label>
            <div className="dp-checks">
              {[...CATEGORIES, "others"].map((c) => (
                <label key={c} className="dp-check">
                  <input
                    type="checkbox"
                    checked={draft.categories.includes(c)}
                    onChange={() => toggleCategory(c)}
                  />
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </label>
              ))}
            </div>

            <label className="dp-label">👛 Budget</label>
            <select
              value={draft.budget}
              onChange={(e) => setDraft({ ...draft, budget: Number(e.target.value) })}
            >
              {BUDGETS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}
            </select>

            <label className="dp-label">⇅ Sort By</label>
            <select
              value={draft.sort}
              onChange={(e) => setDraft({ ...draft, sort: e.target.value })}
            >
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>

            <button
              className="dp-apply"
              onClick={() => {
                setApplied(draft);
                setFiltersOpen(false); // collapse after applying so results are visible
              }}
            >
              Apply
            </button>
            <button className="dp-reset" onClick={resetFilters}>Reset filters</button>
          </div>
        </aside>

        {/* MAIN */}
        <section className="dp-main">
          <div className="dp-topbar">
            <div className="dp-search">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
              </svg>
              <input
                placeholder="Search destinations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="dp-map-btn" onClick={() => setMessage("Map view coming soon!")}>
              🗺 View Map
            </button>
          </div>

          {message && <p className="dp-toast">{message}</p>}

          <div className="dp-grid">
            {visible.map((d) => (
              <article className="dp-card" key={d.id}>
                <div className="dp-img">
                  {d.image_url && <img src={`${d.image_url}?w=600&q=80`} alt={d.name} />}
                  <span className={`dp-badge ${(d.category || "others").toLowerCase()}`}>
                    {d.category || "Others"}
                  </span>
                  <button
                    className={`dp-heart ${favorites.has(d.id) ? "on" : ""}`}
                    onClick={() => toggleFavorite(d.id)}
                    aria-label="Toggle favorite"
                  >
                    {favorites.has(d.id) ? "♥" : "♡"}
                  </button>
                </div>

                <div className="dp-body">
                  <h3>{d.name}</h3>
                  <p className="dp-loc">📍 {d.location}</p>
                  <p className="dp-desc">{d.description}</p>
                  <div className="dp-foot">
                    <span className="dp-rating">
                      {d.rating ? (
                        <>★ <strong>{Number(d.rating).toFixed(1)}</strong>{" "}
                          <small>({formatCount(d.review_count)})</small></>
                      ) : (
                        <small>₱{Number(d.avg_budget).toLocaleString()}</small>
                      )}
                    </span>
                    <Link to={`/destinations/${d.id}`} className="dp-details">
                      View Details →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {results.length === 0 && <p className="dp-empty">No destinations found.</p>}

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="dp-pager">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>‹</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={n === page ? "active" : ""} onClick={() => setPage(n)}>
                  {n}
                </button>
              ))}
              <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>›</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}