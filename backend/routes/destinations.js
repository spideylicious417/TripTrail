const express = require("express");
const db = require("../config/db");
const { auth, adminOnly } = require("../middleware/auth");
const { getWikipedia, getAttractions } = require("../services/externalData");

const router = express.Router();

// GET /api/destinations?search=bohol&category=beach&maxBudget=20000
router.get("/", async (req, res) => {
  const { search, category, maxBudget } = req.query;
  let sql = "SELECT * FROM destinations WHERE 1=1";
  const params = [];

  if (search) {
    sql += " AND (name LIKE ? OR location LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    sql += " AND category = ?";
    params.push(category);
  }
  if (maxBudget) {
    sql += " AND avg_budget <= ?";
    params.push(maxBudget);
  }

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/destinations/:id (includes attractions and gallery images)
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM destinations WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Not found" });
    const d = rows[0];

    const [dbAttractions] = await db.query(
      "SELECT * FROM attractions WHERE destination_id = ?", [d.id]
    );
    const [images] = await db.query(
      "SELECT image_url FROM destination_images WHERE destination_id = ?", [d.id]
    );

    // API data fills the gaps; if an API fails, the page still loads from MySQL
    const [wiki, apiAttractions] = await Promise.all([
      getWikipedia(d.wiki_title || d.name).catch(() => null),
      dbAttractions.length ? [] : getAttractions(d.latitude, d.longitude).catch(() => []),
    ]);

    res.json({
      ...d,
      about: d.about || wiki?.about || d.description,
      image_url: d.image_url || wiki?.image || null,
      attractions: dbAttractions.length ? dbAttractions : apiAttractions,
      images: images.map((i) => i.image_url),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin only
router.post("/", auth, adminOnly, async (req, res) => {
  const { name, location, description, image_url, category, avg_budget, latitude, longitude } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO destinations (name, location, description, image_url, category, avg_budget, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, location, description, image_url, category, avg_budget, latitude, longitude]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.put("/:id", auth, adminOnly, async (req, res) => {
  const { name, location, description, image_url, category, avg_budget, latitude, longitude } = req.body;
  try {
    await db.query(
      `UPDATE destinations SET name=?, location=?, description=?, image_url=?, category=?,
       avg_budget=?, latitude=?, longitude=? WHERE id=?`,
      [name, location, description, image_url, category, avg_budget, latitude, longitude, req.params.id]
    );
    res.json({ message: "Updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/:id", auth, adminOnly, async (req, res) => {
  try {
    await db.query("DELETE FROM destinations WHERE id = ?", [req.params.id]);
    res.json({ message: "Deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;