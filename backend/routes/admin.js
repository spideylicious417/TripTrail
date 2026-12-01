const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { auth, adminOnly } = require("../middleware/auth");
const { refreshRating } = require("../services/rating");

const router = express.Router();
router.use(auth, adminOnly);

const clean = (v) => (v === "" || v === undefined ? null : v);
const fail = (res, err) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
};
const count = async (sql) => (await db.query(sql))[0][0].c;
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ---------- Dashboard & reports ---------- */

router.get("/stats", async (req, res) => {
  try {
    const out = {};
    for (const t of ["destinations", "users", "itineraries", "reviews"]) {
      out[t] = {
        total: await count(`SELECT COUNT(*) c FROM ${t}`),
        last30: await count(
          `SELECT COUNT(*) c FROM ${t} WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
        ),
      };
    }
    res.json(out);
  } catch (err) { fail(res, err); }
});

router.get("/analytics", async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 90);
  try {
    const series = async (table) => {
      const [rows] = await db.query(
        `SELECT DATE(created_at) d, COUNT(*) c FROM ${table}
         WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY) GROUP BY d`,
        [days - 1]
      );
      return Object.fromEntries(rows.map((r) => [r.d, r.c]));
    };
    const [users, trips] = await Promise.all([series("users"), series("itineraries")]);
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = ymd(d);
      out.push({ date: key, users: users[key] || 0, itineraries: trips[key] || 0 });
    }
    res.json(out);
  } catch (err) { fail(res, err); }
});

router.get("/activity", async (req, res) => {
  try {
    const [rows] = await db.query(`
      (SELECT 'destination' AS kind, 'New destination added' AS title, name AS detail, created_at FROM destinations)
      UNION ALL
      (SELECT 'user', 'New user registered', name, created_at FROM users)
      UNION ALL
      (SELECT 'itinerary', 'Itinerary created', title, created_at FROM itineraries)
      UNION ALL
      (SELECT 'review', 'New review submitted', CONCAT(rating, ' stars'), created_at FROM reviews)
      ORDER BY created_at DESC LIMIT 8`);
    res.json(rows);
  } catch (err) { fail(res, err); }
});

router.get("/reports", async (req, res) => {
  try {
    const [top] = await db.query(`
      SELECT * FROM (
        SELECT d.id, d.name, d.location, d.category, d.rating, d.image_url,
          (SELECT COUNT(*) FROM favorites f WHERE f.destination_id = d.id) AS saves,
          (SELECT COUNT(*) FROM itinerary_items ii WHERE ii.destination_id = d.id) AS planned
        FROM destinations d
      ) t ORDER BY (saves + planned) DESC, name LIMIT 10`);
    const [categories] = await db.query(
      `SELECT COALESCE(category, 'others') AS category, COUNT(*) AS c
       FROM destinations GROUP BY category ORDER BY c DESC`
    );
    res.json({ top, categories });
  } catch (err) { fail(res, err); }
});

/* ---------- Destinations ---------- */

const DEST_FIELDS = [
  "name", "location", "category", "description", "about", "image_url",
  "avg_budget", "budget_min", "budget_max", "best_time", "travel_time",
  "tags", "latitude", "longitude", "wiki_title",
];

async function saveImages(destId, images) {
  await db.query("DELETE FROM destination_images WHERE destination_id = ?", [destId]);
  for (const url of (images || []).map((s) => s.trim()).filter(Boolean)) {
    await db.query(
      "INSERT INTO destination_images (destination_id, image_url) VALUES (?, ?)",
      [destId, url]
    );
  }
}

router.get("/destinations", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, location, category, avg_budget, rating, review_count, image_url
       FROM destinations ORDER BY id DESC`
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

router.get("/destinations/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM destinations WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Not found" });
    const [imgs] = await db.query(
      "SELECT image_url FROM destination_images WHERE destination_id = ? ORDER BY id",
      [req.params.id]
    );
    res.json({ ...rows[0], images: imgs.map((i) => i.image_url) });
  } catch (err) { fail(res, err); }
});

router.post("/destinations", async (req, res) => {
  const b = req.body;
  if (!b.name || !b.location)
    return res.status(400).json({ message: "Name and location are required" });
  try {
    const [r] = await db.query(
      `INSERT INTO destinations (${DEST_FIELDS.join(", ")})
       VALUES (${DEST_FIELDS.map(() => "?").join(", ")})`,
      DEST_FIELDS.map((f) => clean(b[f]))
    );
    await saveImages(r.insertId, b.images);
    res.status(201).json({ id: r.insertId });
  } catch (err) { fail(res, err); }
});

router.put("/destinations/:id", async (req, res) => {
  const b = req.body;
  if (!b.name || !b.location)
    return res.status(400).json({ message: "Name and location are required" });
  try {
    const [r] = await db.query(
      `UPDATE destinations SET ${DEST_FIELDS.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`,
      [...DEST_FIELDS.map((f) => clean(b[f])), req.params.id]
    );
    if (!r.affectedRows) return res.status(404).json({ message: "Not found" });
    await saveImages(req.params.id, b.images);
    res.json({ message: "Updated" });
  } catch (err) { fail(res, err); }
});

router.delete("/destinations/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM destinations WHERE id = ?", [req.params.id]);
    res.json({ message: "Deleted" });
  } catch (err) { fail(res, err); }
});

/* ---------- Users ---------- */

router.get("/users", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.created_at,
         (SELECT COUNT(*) FROM itineraries i WHERE i.user_id = u.id) AS trips
       FROM users u ORDER BY u.created_at DESC`
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

router.put("/users/:id/role", async (req, res) => {
  if (!["user", "admin"].includes(req.body.role))
    return res.status(400).json({ message: "Invalid role" });
  if (Number(req.params.id) === req.user.id)
    return res.status(400).json({ message: "You can't change your own role" });
  try {
    await db.query("UPDATE users SET role = ? WHERE id = ?", [req.body.role, req.params.id]);
    res.json({ message: "Role updated" });
  } catch (err) { fail(res, err); }
});

router.put("/users/:id/status", async (req, res) => {
  if (!["active", "suspended"].includes(req.body.status))
    return res.status(400).json({ message: "Invalid status" });
  if (Number(req.params.id) === req.user.id)
    return res.status(400).json({ message: "You can't suspend yourself" });
  try {
    await db.query("UPDATE users SET status = ? WHERE id = ?", [req.body.status, req.params.id]);
    res.json({ message: "Status updated" });
  } catch (err) { fail(res, err); }
});

router.delete("/users/:id", async (req, res) => {
  if (Number(req.params.id) === req.user.id)
    return res.status(400).json({ message: "You can't delete yourself" });
  try {
    await db.query("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ message: "User deleted" });
  } catch (err) { fail(res, err); }
});

/* ---------- Itineraries ---------- */

router.get("/itineraries", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.id, i.title, i.start_date, i.end_date, i.travelers, i.budget, i.created_at,
         u.name AS user_name, u.email AS user_email, d.name AS destination_name,
         (SELECT COUNT(*) FROM itinerary_items ii WHERE ii.itinerary_id = i.id) AS activities
       FROM itineraries i
       JOIN users u ON u.id = i.user_id
       LEFT JOIN destinations d ON d.id = i.destination_id
       ORDER BY i.created_at DESC`
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

router.get("/itineraries/:id/items", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ii.id, ii.day_date, ii.start_time, ii.activity, ii.done, d.name AS destination_name
       FROM itinerary_items ii JOIN destinations d ON d.id = ii.destination_id
       WHERE ii.itinerary_id = ? ORDER BY ii.day_date, ii.start_time`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

router.delete("/itineraries/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM itineraries WHERE id = ?", [req.params.id]);
    res.json({ message: "Deleted" });
  } catch (err) { fail(res, err); }
});

/* ---------- Reviews ---------- */

router.get("/reviews", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at,
         u.name AS user_name, d.name AS destination_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN destinations d ON d.id = r.destination_id
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) { fail(res, err); }
});

router.delete("/reviews/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT destination_id FROM reviews WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Not found" });
    await db.query("DELETE FROM reviews WHERE id = ?", [req.params.id]);
    await refreshRating(rows[0].destination_id);
    res.json({ message: "Review deleted" });
  } catch (err) { fail(res, err); }
});

/* ---------- Settings & profile ---------- */

router.get("/settings", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT setting_key AS k, setting_value AS v FROM settings");
    res.json(Object.fromEntries(rows.map((r) => [r.k, r.v])));
  } catch (err) { fail(res, err); }
});

router.put("/settings", async (req, res) => {
  try {
    for (const k of ["site_name", "contact_email", "allow_registration"]) {
      if (k in req.body) {
        await db.query(
          `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [k, String(req.body[k])]
        );
      }
    }
    res.json({ message: "Saved" });
  } catch (err) { fail(res, err); }
});

router.put("/profile", async (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  if (!name) return res.status(400).json({ message: "Name is required" });
  try {
    if (newPassword) {
      if (newPassword.length < 6)
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      const [rows] = await db.query("SELECT password FROM users WHERE id = ?", [req.user.id]);
      if (!(await bcrypt.compare(currentPassword || "", rows[0].password)))
        return res.status(400).json({ message: "Current password is incorrect" });
      await db.query("UPDATE users SET name = ?, password = ? WHERE id = ?",
        [name, await bcrypt.hash(newPassword, 10), req.user.id]);
    } else {
      await db.query("UPDATE users SET name = ? WHERE id = ?", [name, req.user.id]);
    }
    res.json({ name });
  } catch (err) { fail(res, err); }
});

module.exports = router;