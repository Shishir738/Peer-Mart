const { getPool } = require("../../lib/db");

module.exports = async function handler(req, res) {
  if (req.method !== "PATCH") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const id = Number(req.query.id);
    const { status } = req.body || {};
    const allowedStatuses = ["available", "sold", "exchanged"];

    if (!Number.isFinite(id) || !allowedStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid product ID or status." });
    }

    const db = getPool();
    const [result] = await db.query(
      "UPDATE products SET status = ? WHERE id = ?",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found." });
    }

    return res.status(200).json({ ok: true, id, status });
  } catch (err) {
    console.error("Update product status error:", err);
    return res.status(500).json({ error: "Failed to update listing status." });
  }
};
