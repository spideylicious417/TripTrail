const cache = new Map();
const TTL = 24 * 60 * 60 * 1000; // cache for 24 hours

async function cached(key, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < TTL) return hit.value;
  const value = await fn();
  cache.set(key, { value, time: Date.now() });
  return value;
}

async function getWikipedia(title) {
  return cached(`wiki:${title}`, async () => {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      { headers: { "User-Agent": "TripTrail/1.0 (school project)" } }
    );
    if (!res.ok) return null;
    const d = await res.json();
    return { about: d.extract, image: d.originalimage?.source || d.thumbnail?.source || null };
  });
}

async function getAttractions(lat, lon) {
  const key = process.env.OPENTRIPMAP_KEY;
  if (!key || !lat || !lon) return [];
  return cached(`otm:${lat},${lon}`, async () => {
    const base = "https://api.opentripmap.com/0.1/en/places";
    const listRes = await fetch(
      `${base}/radius?radius=10000&lon=${lon}&lat=${lat}&rate=1&kinds=interesting_places&format=json&limit=15&apikey=${key}`
    );
    if (!listRes.ok) return [];
    const named = (await listRes.json()).filter((p) => p.name).slice(0, 6);

    const details = await Promise.all(
      named.map(async (p) => {
        const r = await fetch(`${base}/xid/${p.xid}?apikey=${key}`);
        if (!r.ok) return null;
        const d = await r.json();
        return {
          id: p.xid,
          name: d.name,
          description: d.wikipedia_extracts?.text?.slice(0, 120) || null,
          image_url: d.preview?.source || null,
          entrance_fee: null, // unknown from the API
        };
      })
    );
    return details.filter(Boolean);
  });
}

module.exports = { getWikipedia, getAttractions };