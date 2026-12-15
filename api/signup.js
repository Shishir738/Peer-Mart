const bcrypt = require("bcryptjs");
const { getPool } = require("../lib/db");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  try {
    const { name, phone, address, email, collegeId, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanId = String(collegeId || "").trim();

    if (!name || !phone || !address || !cleanEmail || !cleanId || !password) {
      return res.status(400).json({ error: "Please fill in all fields." });
    }
    if (!/^[0-9]{5}$/.test(cleanId)) {
      return res.status(400).json({ error: "College ID must be 5 digits." });
    }
    if (String(password).length !== 7) {
      return res.status(400).json({ error: "Password must be 7 characters." });
    }

    const db = getPool();
    const [exists] = await db.query("SELECT id FROM users WHERE email = ?", [cleanEmail]);
    if (exists.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists. Please log in." });
    }

    const hash = await bcrypt.hash(String(password), 10);
    await db.query(
      "INSERT INTO users (name, phone, address, email, college_id, password_hash) VALUES (?, ?, ?, ?, ?, ?)",
      [String(name).trim(), String(phone).trim(), String(address).trim(), cleanEmail, cleanId, hash]
    );

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create account." });
  }
};
