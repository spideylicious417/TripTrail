const jwt = require("jsonwebtoken");
const db = require("../config/db");

async function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "No token provided" });
  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    const [rows] = await db.query("SELECT role, status FROM users WHERE id = ?", [decoded.id]);
    if (!rows.length || rows[0].status === "suspended")
      return res.status(401).json({ message: "Account unavailable" });
    req.user = { id: decoded.id, role: rows[0].role };
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admins only" });
  next();
}

module.exports = { auth, adminOnly };