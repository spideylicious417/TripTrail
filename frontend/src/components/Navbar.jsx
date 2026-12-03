import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";
import "./LogoutModal.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const cancelRef = useRef(null);

  const handleLogout = () => {
    setConfirmOpen(false);
    logout();
    navigate("/login");
  };

  // close on Escape + focus Cancel when the dialog opens
  useEffect(() => {
    if (!confirmOpen) return;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && setConfirmOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmOpen]);

  return (
    <>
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
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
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
              <button className="btn-pill" onClick={() => setConfirmOpen(true)}>Logout</button>
            </>
          ) : (
            <Link to="/login" className="btn-pill">Login</Link>
          )}
        </div>
      </nav>

      {confirmOpen && (
        <div className="lm-overlay" onClick={() => setConfirmOpen(false)}>
          <div
            className="lm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="lm-title">Log out of TripTrail?</h2>
            <p>You'll need to log in again to see your favorites and itineraries.</p>
            <div className="lm-actions">
              <button ref={cancelRef} className="lm-btn lm-cancel" onClick={() => setConfirmOpen(false)}>
                Cancel
              </button>
              <button className="lm-btn lm-confirm" onClick={handleLogout}>
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}