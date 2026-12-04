import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  MapPin, Users, CalendarDays, Star, BarChart3, Megaphone, Trophy, Zap,
  Plus, UserPlus, Pencil,
} from "lucide-react";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import LineChart, { SERIES } from "../../components/LineChart";
import { timeAgo } from "./utils";

const CARDS = [
  { key: "destinations", label: "Total Destinations", icon: <MapPin size={26} />, cls: "blue" },
  { key: "users", label: "Total Users", icon: <Users size={26} />, cls: "sky" },
  { key: "itineraries", label: "Total Itineraries", icon: <CalendarDays size={26} />, cls: "gold" },
  { key: "reviews", label: "Total Reviews", icon: <Star size={26} />, cls: "navy" },
];
const FEED_ICONS = {
  destination: <Plus size={18} />,
  user: <UserPlus size={18} />,
  itinerary: <Pencil size={18} />,
  review: <Star size={18} />,
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [top, setTop] = useState([]);
  const [days, setDays] = useState(30);
  const [chart, setChart] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/admin/stats"), api.get("/admin/activity"), api.get("/admin/reports")])
      .then(([s, a, r]) => {
        setStats(s.data);
        setActivity(a.data);
        setTop(r.data.top.slice(0, 4));
      })
      .catch(() => setError("Could not load dashboard data"));
  }, []);

  useEffect(() => {
    api.get("/admin/analytics", { params: { days } })
      .then((r) => setChart(r.data))
      .catch(() => {});
  }, [days]);

  return (
    <>
      <section className="adm-hero">
        <h1>Welcome back, {user.name}!</h1>
        <p>Here's what's happening with TripTrail today.</p>
      </section>

      {error && <p className="adm-error">{error}</p>}

      <div className="adm-stats">
        {CARDS.map((c) => (
          <div className="adm-card adm-stat" key={c.key}>
            <span className={`adm-stat-icon ${c.cls}`}>{c.icon}</span>
            <div>
              <small>{c.label}</small>
              <b>{stats ? stats[c.key].total.toLocaleString() : "…"}</b>
              {stats && <em>+{stats[c.key].last30} in 30 days</em>}
            </div>
          </div>
        ))}
      </div>

      <div className="adm-dash">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2><BarChart3 size={20} /> Analytics Overview</h2>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>
          <div className="adm-legend">
            {SERIES.map((s) => (
              <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>
            ))}
          </div>
          <LineChart data={chart} />
        </div>

        <div className="adm-card">
          <h2><Megaphone size={20} /> Recent Activities</h2>
          <ul className="adm-feed">
            {activity.map((a, i) => (
              <li key={i}>
                <span className="adm-feed-icon">{FEED_ICONS[a.kind]}</span>
                <div><b>{a.title}</b><small>{a.detail}</small></div>
                <time>{timeAgo(a.created_at)}</time>
              </li>
            ))}
            {activity.length === 0 && <li className="adm-muted">No activity yet.</li>}
          </ul>
        </div>
      </div>

      <div className="adm-dash">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2><Trophy size={20} /> Top Destinations</h2>
            <Link to="/admin/reports">View All →</Link>
          </div>
          <div className="adm-top">
            {top.map((d) => (
              <Link to={`/destinations/${d.id}`} key={d.id}>
                <img src={d.image_url || undefined} alt="" />
                <div>
                  <b>{d.name}</b>
                  <small>{d.saves} saves · {d.planned} planned</small>
                </div>
              </Link>
            ))}
            {top.length === 0 && <p className="adm-muted">No destinations yet.</p>}
          </div>
        </div>

        <div className="adm-card">
          <h2><Zap size={20} /> Quick Actions</h2>
          <div className="adm-quick">
            <Link to="/admin/destinations/new"><MapPin size={24} />Add Destination</Link>
            <Link to="/admin/users"><Users size={24} />Manage Users</Link>
            <Link to="/admin/itineraries"><CalendarDays size={24} />Manage Itineraries</Link>
            <Link to="/admin/reports"><BarChart3 size={24} />View Reports</Link>
          </div>
        </div>
      </div>
    </>
  );
}