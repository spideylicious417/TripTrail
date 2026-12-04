import { useState } from "react";
import api from "../../api";
import useFetch from "./useFetch";
import { fmtDate, stars } from "./utils";

export default function Reviews() {
  const { data: rows, error, reload } = useFetch("/admin/reviews");
  const [q, setQ] = useState("");
  const [rating, setRating] = useState("");
  const [msg, setMsg] = useState("");

  const shown = rows.filter(
    (r) =>
      `${r.destination_name} ${r.user_name} ${r.comment || ""}`.toLowerCase().includes(q.toLowerCase()) &&
      (!rating || r.rating === Number(rating))
  );
  const average = rows.length ? (rows.reduce((a, r) => a + r.rating, 0) / rows.length).toFixed(1) : "—";

  const remove = async (r) => {
    if (!window.confirm("Delete this review? The destination's rating will be recalculated.")) return;
    try {
      await api.delete(`/admin/reviews/${r.id}`);
      setMsg("Review deleted");
      reload();
    } catch {
      setMsg("Could not delete review");
    }
  };

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Reviews & Ratings</h1>
          <p className="adm-sub">{rows.length} reviews · average rating {average}</p>
        </div>
      </div>

      {(msg || error) && <p className={error ? "adm-error" : "adm-toast"}>{msg || error}</p>}

      <div className="adm-card">
        <div className="adm-toolbar">
          <input placeholder="Search destination, user or comment" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={rating} onChange={(e) => setRating(e.target.value)}>
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
          </select>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Destination</th><th>User</th><th>Rating</th><th>Comment</th><th>Date</th><th></th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.destination_name}</b></td>
                  <td>{r.user_name}</td>
                  <td className="adm-stars">{stars(r.rating)}</td>
                  <td>{r.comment || <span className="adm-muted">No comment</span>}</td>
                  <td>{fmtDate(r.created_at)}</td>
                  <td><button className="adm-btn danger small" onClick={() => remove(r)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="adm-empty">No reviews found.</p>}
        </div>
      </div>
    </>
  );
}