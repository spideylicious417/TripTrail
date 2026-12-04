import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthSide from "../components/AuthSide";
import "./Auth.css";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    role: "user",
    adminCode: "",
  });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const setRole = (role) => setForm({ ...form, role, adminCode: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    if (form.role === "admin" && !form.adminCode.trim())
      return setError("Admin access code is required.");
    setBusy(true);
    try {
      await register(form.name, form.email, form.password, form.role, form.adminCode);
      navigate("/login", { state: { registered: true } });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <AuthSide />

      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p className="auth-lead">Join TripTrail and start planning your next trip.</p>

        {error && <p className="auth-error">{error}</p>}

        <div className="auth-role">
          <span className="auth-role-label">Register as</span>
          <div className="auth-role-options">
            <button
              type="button"
              className={form.role === "user" ? "active" : ""}
              onClick={() => setRole("user")}
            >
              <User size={18} /> User
            </button>
            <button
              type="button"
              className={form.role === "admin" ? "active" : ""}
              onClick={() => setRole("admin")}
            >
              <ShieldCheck size={18} /> Admin
            </button>
          </div>
        </div>

        <div className="auth-field">
          <User size={20} />
          <input name="name" placeholder="Full Name" value={form.name} onChange={handleChange}
            required autoComplete="name" />
        </div>

        <div className="auth-field">
          <Mail size={20} />
          <input name="email" type="email" placeholder="Email Address" value={form.email}
            onChange={handleChange} required autoComplete="email" />
        </div>

        <div className="auth-field">
          <Lock size={20} />
          <input name="password" type={show ? "text" : "password"} placeholder="Password (min. 6 characters)"
            value={form.password} onChange={handleChange} required minLength={6} autoComplete="new-password" />
          <button type="button" className="auth-eye" onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <div className="auth-field">
          <Lock size={20} />
          <input name="confirm" type={show ? "text" : "password"} placeholder="Confirm Password"
            value={form.confirm} onChange={handleChange} required autoComplete="new-password" />
        </div>

        {form.role === "admin" && (
          <div className="auth-field">
            <ShieldCheck size={20} />
            <input name="adminCode" type="password" placeholder="Admin access code"
              value={form.adminCode} onChange={handleChange} required autoComplete="off" />
          </div>
        )}

        <button type="submit" className="auth-submit" disabled={busy}>
          {busy ? "Creating account..." : <>Sign Up <ArrowRight size={20} /></>}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login" className="auth-link">Log In</Link>
        </p>
      </form>
    </div>
  );
}