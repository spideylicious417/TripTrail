import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api";

const CATEGORIES = ["beach", "mountain", "city", "nature", "historical"];
const EMPTY = {
  name: "", location: "", category: "", description: "", about: "",
  image_url: "", images: "", avg_budget: "", budget_min: "", budget_max: "",
  best_time: "", travel_time: "", tags: "", latitude: "", longitude: "", wiki_title: "",
};

export default function DestinationForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    api.get(`/admin/destinations/${id}`)
      .then(({ data }) =>
        setForm({
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] ?? ""])),
          images: (data.images || []).join("\n"),
        })
      )
      .catch(() => setError("Could not load this destination"));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const input = (k, label, props = {}) => (
    <div className="adm-field">
      <label>{label}</label>
      <input value={form[k]} onChange={set(k)} {...props} />
    </div>
  );

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const payload = { ...form, images: form.images.split("\n") };
    try {
      if (editing) await api.put(`/admin/destinations/${id}`, payload);
      else await api.post("/admin/destinations", payload);
      navigate("/admin/destinations");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save destination");
    }
  };

  return (
    <>
      <div className="adm-page-head">
        <h1>{editing ? "Edit Destination" : "Add Destination"}</h1>
        <Link to="/admin/destinations" className="adm-btn ghost">← Back</Link>
      </div>

      <form className="adm-form" onSubmit={submit}>
        {error && <p className="adm-error">{error}</p>}

        <div className="adm-card">
          <h2>Basic info</h2>
          <div className="adm-grid2">
            {input("name", "Name *", { required: true })}
            {input("location", "Location * (e.g. Aklan, Philippines)", { required: true })}
          </div>
          <div className="adm-grid2">
            <div className="adm-field">
              <label>Category</label>
              <select value={form.category} onChange={set("category")}>
                <option value="">Others</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {input("tags", "Tags (comma separated)", { placeholder: "Beach, Island, Relaxation" })}
          </div>
          <div className="adm-field">
            <label>Short description</label>
            <textarea rows="2" value={form.description} onChange={set("description")} />
          </div>
          <div className="adm-field">
            <label>About (full description)</label>
            <textarea rows="5" value={form.about} onChange={set("about")} />
          </div>
        </div>

        <div className="adm-card">
          <h2>Budget & travel</h2>
          <div className="adm-grid3">
            {input("avg_budget", "Average budget (₱)", { type: "number", min: 0 })}
            {input("budget_min", "Min per day (₱)", { type: "number", min: 0 })}
            {input("budget_max", "Max per day (₱)", { type: "number", min: 0 })}
          </div>
          <div className="adm-grid2">
            {input("best_time", "Best time to visit", { placeholder: "November – April" })}
            {input("travel_time", "Travel time", { placeholder: "~1 hr (from Manila)" })}
          </div>
        </div>

        <div className="adm-card">
          <h2>Location & photos</h2>
          <div className="adm-grid3">
            {input("latitude", "Latitude", { type: "number", step: "any" })}
            {input("longitude", "Longitude", { type: "number", step: "any" })}
            {input("wiki_title", "Wikipedia title (optional)")}
          </div>
          {input("image_url", "Main image URL")}
          <div className="adm-field">
            <label>Gallery image URLs (one per line)</label>
            <textarea rows="4" value={form.images} onChange={set("images")} />
          </div>
        </div>

        <div className="adm-form-actions">
          <Link to="/admin/destinations" className="adm-btn ghost">Cancel</Link>
          <button type="submit" className="adm-btn">{editing ? "Save changes" : "Add destination"}</button>
        </div>
      </form>
    </>
  );
}