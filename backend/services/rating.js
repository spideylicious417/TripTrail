const db = require("../config/db");

// Recalculate a destination's average rating and review count from the reviews table
async function refreshRating(destinationId) {
  await db.query(
    `UPDATE destinations SET
       rating = (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.destination_id = ?),
       review_count = (SELECT COUNT(*) FROM reviews r WHERE r.destination_id = ?)
     WHERE id = ?`,
    [destinationId, destinationId, destinationId]
  );
}

module.exports = { refreshRating };