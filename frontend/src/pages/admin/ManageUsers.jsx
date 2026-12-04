import { useState } from "react";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import useFetch from "./useFetch";
import { fmtDate } from "./utils";

export default function ManageUsers() {
  const { user: me } = useAuth();
  const { data: rows, error, reload } = useFetch("/admin/users");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  const run = async (fn, okMsg) => {
    try {
      await fn();
      setMsg(okMsg);
      reload();
    } catch (err) {
      setMsg(err.response?.data?.message || "Action failed");
    }
  };

  const shown = rows.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Manage Users</h1>
          <p className="adm-sub">{rows.length} accounts</p>
        </div>
      </div>

      {(msg || error) && <p className={error ? "adm-error" : "adm-toast"}>{msg || error}</p>}

      <div className="adm-card">
        <div className="adm-toolbar">
          <input placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>User</th><th>Role</th><th>Status</th><th>Trips</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id}>
                    <td><b>{u.name}</b>{self && " (you)"}<br /><small className="adm-muted">{u.email}</small></td>
                    <td>
                      <select
                        value={u.role}
                        disabled={self}
                        onChange={(e) =>
                          run(() => api.put(`/admin/users/${u.id}/role`, { role: e.target.value }), "Role updated")
                        }
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`adm-badge ${u.status === "suspended" ? "bad" : "ok"}`}>{u.status}</span>
                    </td>
                    <td>{u.trips}</td>
                    <td>{fmtDate(u.created_at)}</td>
                    <td>
                      <div className="adm-actions">
                        <button
                          className="adm-btn ghost small"
                          disabled={self}
                          onClick={() =>
                            run(
                              () => api.put(`/admin/users/${u.id}/status`, {
                                status: u.status === "suspended" ? "active" : "suspended",
                              }),
                              u.status === "suspended" ? "Account reactivated" : "Account suspended"
                            )
                          }
                        >
                          {u.status === "suspended" ? "Activate" : "Suspend"}
                        </button>
                        <button
                          className="adm-btn danger small"
                          disabled={self}
                          onClick={() =>
                            window.confirm(`Delete ${u.name}? Their trips and favorites are removed too.`) &&
                            run(() => api.delete(`/admin/users/${u.id}`), "User deleted")
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {shown.length === 0 && <p className="adm-empty">No users found.</p>}
        </div>
      </div>
    </>
  );
}