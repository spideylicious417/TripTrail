import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="var(--primary)">
          <path d="M2 20l7-12 4 7 3-5 6 10z" />
        </svg>
        TripTrail
      </Link>

      <div className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/destinations">Destinations</NavLink>
        <NavLink to="/itineraries">My Itinerary</NavLink>
        <NavLink to="/favorites">Favorites</NavLink>
        {user?.role === "admin" && <NavLink to="/admin/import">Import</NavLink>}
      </div>

      <div className="nav-actions">
        <span className="avatar">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="var(--primary)">
            <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6z" />
          </svg>
        </span>
        {user ? (
          <>
            <span className="hello">{user.name}</span>
            <button className="btn-pill" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <Link to="/login" className="btn-pill">Login</Link>
        )}
      </div>
    </nav>
  );
}