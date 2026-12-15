const { getPool } = require("../../lib/db");

module.exports = async function handler(req, res) {
  const id = Number(req.query.id);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ error: "Invalid product ID." });
  }

  try {
    const db = getPool();

    if (req.method === "PATCH") {
      const { status } = req.body || {};
      const allowedStatuses = ["available", "sold", "exchanged"];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid status." });
      }

      const [result] = await db.query(
        "UPDATE products SET status = ? WHERE id = ?",
        [status, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Product not found." });
      }

      return res.status(200).json({ ok: true, id, status });
    }

    if (req.method === "DELETE") {
      const ownerEmail = String(req.body?.ownerEmail || "").trim().toLowerCase();
      if (!ownerEmail) {
        return res.status(400).json({ error: "Owner email is required." });
      }

      const [result] = await db.query(
        "DELETE FROM products WHERE id = ? AND owner_email = ? AND is_default = FALSE",
        [id, ownerEmail]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Listing not found or cannot be deleted." });
      }

      return res.status(200).json({ ok: true, id });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Product ID route error:", err);
    return res.status(500).json({ error: "Failed to process listing request." });
  }
};