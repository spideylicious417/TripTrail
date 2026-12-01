import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, MapPin, Users, CalendarDays, Star, BarChart3, Settings,
  Globe, LogOut, Menu, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./AdminLayout.css";

const LINKS = [
  { to: "/admin", label: "Dashboard", icon: <LayoutDashboard size={20} />, end: true },
  { to: "/admin/destinations", label: "Manage Destinations", icon: <MapPin size={20} /> },
  { to: "/admin/users", label: "Manage Users", icon: <Users size={20} /> },
  { to: "/admin/itineraries", label: "Manage Itineraries", icon: <CalendarDays size={20} /> },
  { to: "/admin/reviews", label: "Reviews & Ratings", icon: <Star size={20} /> },
  { to: "/admin/reports", label: "Reports", icon: <BarChart3 size={20} /> },
  { to: "/admin/settings", label: "Settings", icon: <Settings size={20} /> },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // close the drawer after choosing a page
  useEffect(() => setOpen(false), [location.pathname]);

  // while open: Esc closes it, page behind doesn't scroll, and widening the window closes it
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onResize = () => window.innerWidth > 900 && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="al">
      <div className={`al-overlay ${open ? "show" : ""}`} onClick={() => setOpen(false)} />

      <aside className={`al-side ${open ? "open" : ""}`}>
        <button className="al-close" onClick={() => setOpen(false)} aria-label="Close menu">
          <X size={22} />
        </button>

        <Link to="/admin" className="al-brand">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="#76B9FF">
            <path d="M2 20l7-12 4 7 3-5 6 10z" />
          </svg>
          TripTrail
          <small>Admin Panel</small>
        </Link>

        <nav className="al-nav">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.icon}{l.label}
            </NavLink>
          ))}
        </nav>

        <div className="al-bottom">
          <Link to="/"><Globe size={18} /> View website</Link>
          <button onClick={handleLogout}><LogOut size={18} /> Logout</button>
        </div>
      </aside>

      <div className="al-content">
        <header className="al-top">
          <button
            className="al-burger"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Menu size={26} />
          </button>
          <div className="al-user">
            <span>{user.name}</span>
            <span className="al-avatar">{user.name.charAt(0).toUpperCase()}</span>
          </div>
        </header>
        <main className="al-main"><Outlet /></main>
      </div>
    </div>
  );
}