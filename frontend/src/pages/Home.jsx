import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [popular, setPopular] = useState([]);

  useEffect(() => {
    api.get("/destinations")
      .then((res) => setPopular(res.data.slice(0, 4)))
      .catch(() => setPopular([]));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/destinations?search=${encodeURIComponent(query)}`);
  };

  return (
    <div className="home">
      {/* HERO */}
      <section className="hero">
        <div className="hero-text">
          <h1>
            Plan Your Next <span className="accent">Adventure</span>
          </h1>
          <p>
            Discover amazing destinations, create personalized itineraries,
            and make unforgettable memories.
          </p>
          <form className="hero-search" onSubmit={handleSearch}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              placeholder="Search destinations..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </div>
        <div className="hero-image" />
      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="popular">
        <div className="popular-head">
          <h2>Popular Destinations</h2>
          <Link to="/destinations">View All →</Link>
        </div>

        <div className="popular-grid">
          {popular.map((d) => (
            <Link to="/destinations" className="dest-card" key={d.id}>
              {d.image_url && <img src={`${d.image_url}?w=600&q=80`} alt={d.name} />}
              <div className="dest-info">
                <h3>📍 {d.name}</h3>
                <p>{d.description}</p>
              </div>
            </Link>
          ))}
          {popular.length === 0 && <p className="muted">No destinations yet.</p>}
        </div>
      </section>
    </div>
  );
}