const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const router = express.Router();

router.post("/register", async (req, res) => {
  const { name, email, password, role, adminCode } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "All fields are required" });
  try {
    const [s] = await db.query(
      "SELECT setting_value FROM settings WHERE setting_key = 'allow_registration'"
    );
    if (s.length && s[0].setting_value === "false")
      return res.status(403).json({ message: "Registration is currently closed" });
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length)
      return res.status(409).json({ message: "Email already registered" });

    // Only "admin" with the correct secret code becomes admin; everything else is "user"
    let finalRole = "user";
    if (role === "admin") {
      const expected = process.env.ADMIN_SIGNUP_CODE;
      if (!expected || adminCode !== expected)
        return res.status(403).json({ message: "Invalid admin access code" });
      finalRole = "admin";
    }

    const hash = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name, email, hash, finalRole]
    );
    res.status(201).json({ message: "Registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: "Invalid email or password" });
    if (user.status === "suspended")
      return res.status(403).json({ message: "This account has been suspended" });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;