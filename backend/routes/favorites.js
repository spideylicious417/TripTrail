const express = require("express");
const db = require("../config/db");
const { auth } = require("../middleware/auth");

const router = express.Router();
router.use(auth);

// GET /api/favorites - my saved destinations
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.* FROM favorites f
       JOIN destinations d ON d.id = f.destination_id
       WHERE f.user_id = ?`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/favorites/:destinationId
router.post("/:destinationId", async (req, res) => {
  try {
    await db.query(
      "INSERT IGNORE INTO favorites (user_id, destination_id) VALUES (?, ?)",
      [req.user.id, req.params.destinationId]
    );
    res.status(201).json({ message: "Saved" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/favorites/:destinationId
router.delete("/:destinationId", async (req, res) => {
  try {
    await db.query(
      "DELETE FROM favorites WHERE user_id = ? AND destination_id = ?",
      [req.user.id, req.params.destinationId]
    );
    res.json({ message: "Removed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;