import { useEffect, useState } from "react";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState({ name: user.name, currentPassword: "", newPassword: "" });
  const [site, setSite] = useState({ site_name: "", contact_email: "", allow_registration: "true" });
  const [profileMsg, setProfileMsg] = useState(null);
  const [siteMsg, setSiteMsg] = useState(null);

  useEffect(() => {
    api.get("/admin/settings").then((r) => setSite((s) => ({ ...s, ...r.data }))).catch(() => {});
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put("/admin/profile", profile);
      updateUser({ ...user, name: data.name });
      setProfile({ name: data.name, currentPassword: "", newPassword: "" });
      setProfileMsg({ ok: true, text: "Profile updated" });
    } catch (err) {
      setProfileMsg({ ok: false, text: err.response?.data?.message || "Could not update profile" });
    }
  };

  const saveSite = async (e) => {
    e.preventDefault();
    try {
      await api.put("/admin/settings", site);
      setSiteMsg({ ok: true, text: "Settings saved" });
    } catch {
      setSiteMsg({ ok: false, text: "Could not save settings" });
    }
  };

  return (
    <>
      <div className="ad-page-head"><h1>Settings</h1></div>

      <div className="ad-grid2" style={{ alignItems: "start" }}>
        <form className="ad-card" onSubmit={saveProfile}>
          <h2>Admin profile</h2>
          {profileMsg && <p className={profileMsg.ok ? "ad-toast" : "ad-error"}>{profileMsg.text}</p>}
          <div className="ad-field">
            <label>Name</label>
            <input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div className="ad-field">
            <label>Email</label>
            <input value={user.email} disabled />
          </div>
          <div className="ad-field">
            <label>Current password</label>
            <input type="password" value={profile.currentPassword}
              onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })} />
          </div>
          <div className="ad-field">
            <label>New password (leave blank to keep)</label>
            <input type="password" minLength={6} value={profile.newPassword}
              onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })} />
          </div>
          <button className="ad-btn" type="submit">Save profile</button>
        </form>

        <form className="ad-card" onSubmit={saveSite}>
          <h2>Website settings</h2>
          {siteMsg && <p className={siteMsg.ok ? "ad-toast" : "ad-error"}>{siteMsg.text}</p>}
          <div className="ad-field">
            <label>Site name</label>
            <input value={site.site_name} onChange={(e) => setSite({ ...site, site_name: e.target.value })} />
          </div>
          <div className="ad-field">
            <label>Contact email</label>
            <input type="email" value={site.contact_email}
              onChange={(e) => setSite({ ...site, contact_email: e.target.value })} />
          </div>
          <label className="ad-check">
            <input type="checkbox" checked={site.allow_registration === "true"}
              onChange={(e) => setSite({ ...site, allow_registration: String(e.target.checked) })} />
            Allow new user registrations
          </label>
          <button className="ad-btn" type="submit">Save settings</button>
        </form>
      </div>
    </>
  );
}