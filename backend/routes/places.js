const express = require("express");
const db = require("../config/db");
const { auth, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(auth, adminOnly);

const UA = { "User-Agent": "TripTrail/1.0 (school project)" };
const WIKI = "https://en.wikipedia.org";
const https = (u) => (u && u.startsWith("//") ? `https:${u}` : u);
const slug = (t) => encodeURIComponent(t.replace(/ /g, "_"));

// Use a sharper thumbnail when the original is big enough
function bestImage(d) {
  const o = d.originalimage, t = d.thumbnail;
  if (t && o && o.width >= 1000) return t.source.replace(/\/\d+px-/, "/1000px-");
  return o?.source || t?.source || null;
}

async function getGallery(title) {
  const r = await fetch(`${WIKI}/api/rest_v1/page/media-list/${slug(title)}`, { headers: UA });
  if (!r.ok) return [];
  const { items = [] } = await r.json();
  return items
    .filter((i) => i.type === "image" && i.showInGallery && /\.jpe?g$/i.test(i.title))
    .map((i) => https(i.srcset?.[i.srcset.length - 1]?.src))
    .filter(Boolean)
    .slice(0, 4);
}

async function getLocation(lat, lon, fallback) {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2&zoom=8&accept-language=en`,
      { headers: UA }
    );
    const a = (await r.json()).address || {};
    const place = a.province || a.county || a.state || a.region;
    const text = [place, a.country].filter(Boolean).join(", ");
    return text || fallback;
  } catch {
    return fallback;
  }
}

// GET /api/places/search?q=boracay
router.get("/search", async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json([]);
  try {
    const r = await fetch(
      `${WIKI}/w/rest.php/v1/search/title?q=${encodeURIComponent(q)}&limit=6`,
      { headers: UA }
    );
    if (!r.ok) return res.status(502).json({ message: "Search service unavailable" });
    const { pages = [] } = await r.json();
    res.json(
      pages.map((p) => ({
        title: p.title,
        description: p.description || "",
        thumbnail: https(p.thumbnail?.url) || null,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(502).json({ message: "Search service unavailable" });
  }
});

// POST /api/places/import  { title, category, avg_budget }
router.post("/import", async (req, res) => {
  const { title, category, avg_budget } = req.body;
  if (!title) return res.status(400).json({ message: "title is required" });
  try {
    const r = await fetch(`${WIKI}/api/rest_v1/page/summary/${slug(title)}`, { headers: UA });
    if (!r.ok) return res.status(404).json({ message: "Place not found on Wikipedia" });
    const d = await r.json();

    const [dupe] = await db.query("SELECT id FROM destinations WHERE name = ?", [d.title]);
    if (dupe.length)
      return res.status(409).json({ message: "Already imported", id: dupe[0].id });

    const lat = d.coordinates?.lat ?? null;
    const lon = d.coordinates?.lon ?? null;
    const location = lat != null ? await getLocation(lat, lon, d.description || "") : d.description || "";
    const shortDesc = (d.extract || "").split(/(?<=\.)\s/)[0];
    const gallery = await getGallery(d.title);

    const [result] = await db.query(
      `INSERT INTO destinations
         (name, location, description, about, image_url, category, avg_budget, latitude, longitude, wiki_title)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.title, location, shortDesc, d.extract, bestImage(d), category || null,
       avg_budget || null, lat, lon, d.title]
    );

    for (const url of gallery) {
      await db.query(
        "INSERT INTO destination_images (destination_id, image_url) VALUES (?, ?)",
        [result.insertId, url]
      );
    }
    res.status(201).json({ id: result.insertId, name: d.title });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Import failed" });
  }
});

module.exports = router;