import { useEffect, useState } from "react";
import api from "../../api";
import LineChart, { SERIES } from "../../components/LineChart";
import { Users, CalendarDays, MapPin, Star, Trophy, Download, Printer } from "lucide-react";

export default function Reports() {
  const [days, setDays] = useState(30);
  const [chart, setChart] = useState([]);
  const [report, setReport] = useState({ top: [], categories: [] });
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/admin/reports"), api.get("/admin/stats")])
      .then(([r, s]) => { setReport(r.data); setStats(s.data); })
      .catch(() => setError("Could not load reports"));
  }, []);

  useEffect(() => {
    api.get("/admin/analytics", { params: { days } }).then((r) => setChart(r.data)).catch(() => {});
  }, [days]);

  const sum = (k) => chart.reduce((a, d) => a + d[k], 0);
  const topMax = Math.max(1, ...report.top.map((d) => d.saves + d.planned));
  const catMax = Math.max(1, ...report.categories.map((c) => c.c));

  const exportCsv = () => {
    const rows = [
      ["Destination", "Location", "Category", "Saves", "Planned in trips", "Rating"],
      ...report.top.map((d) => [d.name, d.location, d.category || "others", d.saves, d.planned, d.rating ?? ""]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "triptrail-report.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Reports</h1>
          <p className="adm-sub">Website statistics and activity</p>
        </div>
        <div className="adm-actions adm-noprint">
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button className="adm-btn ghost" onClick={exportCsv}><Download size={16} /> Export CSV</button>
          <button className="adm-btn" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </div>
      </div>

      {error && <p className="adm-error">{error}</p>}

      <div className="adm-stats">
        <div className="adm-card adm-stat"><span className="adm-stat-icon blue"><Users size={26} /></span>
          <div><small>New users ({days} days)</small><b>{sum("users")}</b></div></div>
        <div className="adm-card adm-stat"><span className="adm-stat-icon gold"><CalendarDays size={26} /></span>
          <div><small>New itineraries ({days} days)</small><b>{sum("itineraries")}</b></div></div>
        <div className="adm-card adm-stat"><span className="adm-stat-icon sky"><MapPin size={26} /></span>
          <div><small>Total destinations</small><b>{stats ? stats.destinations.total : "…"}</b></div></div>
        <div className="adm-card adm-stat"><span className="adm-stat-icon navy"><Star size={26} /></span>
          <div><small>Total reviews</small><b>{stats ? stats.reviews.total : "…"}</b></div></div>
      </div>

      <div className="adm-card" style={{ marginBottom: 20 }}>
        <h2>Daily activity</h2>
        <div className="adm-legend">
          {SERIES.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}
        </div>
        <LineChart data={chart} />
      </div>

      <div className="adm-dash">
        <div className="adm-card">
          <h2><Trophy size={20} /> Most popular destinations</h2>
          <p className="adm-muted" style={{ marginTop: 0 }}>Ranked by favorites + times planned in trips</p>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Destination</th><th>Saves</th><th>Planned</th><th>Popularity</th></tr></thead>
              <tbody>
                {report.top.map((d) => (
                  <tr key={d.id}>
                    <td><b>{d.name}</b><br /><small className="adm-muted">{d.location}</small></td>
                    <td>{d.saves}</td>
                    <td>{d.planned}</td>
                    <td style={{ minWidth: 120 }}>
                      <div className="adm-bar"><div><i style={{ width: `${((d.saves + d.planned) / topMax) * 100}%` }} /></div></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {report.top.length === 0 && <p className="adm-empty">No data yet.</p>}
          </div>
        </div>

        <div className="adm-card">
          <h2>Destinations by category</h2>
          {report.categories.map((c) => (
            <div className="adm-bar" key={c.category}>
              <span>{c.category}</span>
              <div><i style={{ width: `${(c.c / catMax) * 100}%` }} /></div>
              <b>{c.c}</b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}