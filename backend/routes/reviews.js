const express = require("express");
const db = require("../config/db");
const { auth } = require("../middleware/auth");
const { refreshRating } = require("../services/rating");

const router = express.Router();

// GET /api/reviews/destination/:id
router.get("/destination/:id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.destination_id = ? ORDER BY r.created_at DESC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/reviews/destination/:id  { rating, comment } (one per user; resubmitting updates it)
router.post("/destination/:id", auth, async (req, res) => {
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return res.status(400).json({ message: "Rating must be 1 to 5" });
  try {
    await db.query(
      `INSERT INTO reviews (user_id, destination_id, rating, comment) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [req.user.id, req.params.id, rating, req.body.comment || null]
    );
    await refreshRating(req.params.id);
    res.status(201).json({ message: "Review saved" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;