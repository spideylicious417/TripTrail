const express = require("express");
const db = require("../config/db");
const { auth } = require("../middleware/auth");

const router = express.Router();
router.use(auth);

const clean = (v) => (v === "" || v === undefined ? null : v);
const fail = (res, err) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
};

// GET /api/itineraries - my trips (with destination info for the sidebar)
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.*, d.name AS destination_name, d.location AS destination_location,
              d.image_url AS destination_image
       FROM itineraries i
       LEFT JOIN destinations d ON d.id = i.destination_id
       WHERE i.user_id = ?
       ORDER BY i.start_date IS NULL, i.start_date`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

// GET /api/itineraries/:id - one trip with its activities
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.*, d.name AS destination_name, d.location AS destination_location,
              d.image_url AS destination_image, d.rating AS destination_rating,
              d.latitude, d.longitude
       FROM itineraries i
       LEFT JOIN destinations d ON d.id = i.destination_id
       WHERE i.id = ? AND i.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: "Not found" });

    const [items] = await db.query(
      `SELECT ii.*, d.name AS destination_name, d.location, d.image_url AS destination_image
       FROM itinerary_items ii
       JOIN destinations d ON d.id = ii.destination_id
       WHERE ii.itinerary_id = ?
       ORDER BY ii.day_date, ii.start_time`,
      [req.params.id]
    );
    res.json({ ...rows[0], items });
  } catch (err) { fail(res, err); }
});

// POST /api/itineraries
router.post("/", async (req, res) => {
  const { title, destination_id, start_date, end_date, travelers, budget, preferences, notes } = req.body;
  if (!title) return res.status(400).json({ message: "Title is required" });
  if (start_date && end_date && end_date < start_date)
    return res.status(400).json({ message: "End date must be after start date" });
  try {
    const [result] = await db.query(
      `INSERT INTO itineraries
         (user_id, title, destination_id, start_date, end_date, travelers, budget, preferences, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, clean(destination_id), clean(start_date), clean(end_date),
       clean(travelers) || 1, clean(budget), clean(preferences), clean(notes)]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) { fail(res, err); }
});

// PUT /api/itineraries/:id
router.put("/:id", async (req, res) => {
  const { title, destination_id, start_date, end_date, travelers, budget, preferences, notes } = req.body;
  if (!title) return res.status(400).json({ message: "Title is required" });
  if (start_date && end_date && end_date < start_date)
    return res.status(400).json({ message: "End date must be after start date" });
  try {
    const [result] = await db.query(
      `UPDATE itineraries SET title=?, destination_id=?, start_date=?, end_date=?,
         travelers=?, budget=?, preferences=?, notes=?
       WHERE id = ? AND user_id = ?`,
      [title, clean(destination_id), clean(start_date), clean(end_date),
       clean(travelers) || 1, clean(budget), clean(preferences), clean(notes),
       req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Updated" });
  } catch (err) { fail(res, err); }
});

// DELETE /api/itineraries/:id
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM itineraries WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Deleted" });
  } catch (err) { fail(res, err); }
});

// ---- Activities ----

// POST /api/itineraries/:id/items
router.post("/:id/items", async (req, res) => {
  const { destination_id, day_date, activity, start_time } = req.body;
  if (!destination_id) return res.status(400).json({ message: "destination_id is required" });
  try {
    const [own] = await db.query(
      "SELECT id FROM itineraries WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!own.length) return res.status(404).json({ message: "Not found" });

    const [result] = await db.query(
      `INSERT INTO itinerary_items (itinerary_id, destination_id, day_date, activity, start_time)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, destination_id, clean(day_date), clean(activity), clean(start_time)]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) { fail(res, err); }
});

// PUT /api/itineraries/:id/items/:itemId - edit fields and/or mark done
router.put("/:id/items/:itemId", async (req, res) => {
  const allowed = ["destination_id", "day_date", "activity", "start_time", "done"];
  const sets = [];
  const vals = [];
  for (const f of allowed) {
    if (f in req.body) {
      sets.push(`ii.${f} = ?`);
      vals.push(f === "done" ? (req.body.done ? 1 : 0) : clean(req.body[f]));
    }
  }
  if (!sets.length) return res.status(400).json({ message: "Nothing to update" });
  try {
    const [result] = await db.query(
      `UPDATE itinerary_items ii
       JOIN itineraries i ON i.id = ii.itinerary_id
       SET ${sets.join(", ")}
       WHERE ii.id = ? AND i.id = ? AND i.user_id = ?`,
      [...vals, req.params.itemId, req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Updated" });
  } catch (err) { fail(res, err); }
});

// DELETE /api/itineraries/:id/items/:itemId
router.delete("/:id/items/:itemId", async (req, res) => {
  try {
    const [result] = await db.query(
      `DELETE ii FROM itinerary_items ii
       JOIN itineraries i ON i.id = ii.itinerary_id
       WHERE ii.id = ? AND i.id = ? AND i.user_id = ?`,
      [req.params.itemId, req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Not found" });
    res.json({ message: "Deleted" });
  } catch (err) { fail(res, err); }
});

module.exports = router;