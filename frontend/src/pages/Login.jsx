import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthSide from "../components/AuthSide";
import "./Auth.css";

export default function Login() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState("user");
  const [form, setForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.registered ? "Account created! You can log in now." : "");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const u = await login(form.email, form.password, remember);
      if (role === "admin" && u.role !== "admin") {
        logout();
        setError("This account is not an administrator.");
        return;
      }
      navigate(role === "admin" ? "/admin" : location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const comingSoon = (what) => {
    setError("");
    setNotice(`${what} isn't set up yet.`);
  };

  return (
    <div className="auth">
      <AuthSide />

      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>Welcome Back!</h1>
        <p className="auth-lead">Log in to continue your journey with TripTrail.</p>

        <div className="auth-toggle">
          <button type="button" className={role === "user" ? "on" : ""} onClick={() => setRole("user")}>
            <User size={20} /> User
          </button>
          <button type="button" className={role === "admin" ? "on" : ""} onClick={() => setRole("admin")}>
            <ShieldCheck size={20} /> Admin
          </button>
        </div>

        {error && <p className="auth-error">{error}</p>}
        {notice && <p className="auth-notice">{notice}</p>}

        <div className="auth-field">
          <Mail size={20} />
          <input name="email" type="email" placeholder="Email Address" value={form.email}
            onChange={handleChange} required autoComplete="email" />
        </div>

        <div className="auth-field">
          <Lock size={20} />
          <input name="password" type={show ? "text" : "password"} placeholder="Password"
            value={form.password} onChange={handleChange} required autoComplete="current-password" />
          <button type="button" className="auth-eye" onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <div className="auth-row">
          <label className="auth-check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember Me
          </label>
          <button type="button" className="auth-link" onClick={() => comingSoon("Password reset")}>
            Forgot Password?
          </button>
        </div>

        <button type="submit" className="auth-submit" disabled={busy}>
          {busy ? "Logging in..." : <>Log In <ArrowRight size={20} /></>}
        </button>

        <div className="auth-or"><span>or</span></div>

        <button type="button" className="auth-google" onClick={() => comingSoon("Google sign-in")}>
          <svg width="20" height="20" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
          </svg>
          Continue with Google
        </button>

        <p className="auth-switch">
          Don't have an account? <Link to="/register" className="auth-link">Sign Up</Link>
        </p>
      </form>
    </div>
  );
}