const bcrypt = require("bcryptjs");
const { getPool } = require("../lib/db");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) {
      return res.status(400).json({ error: "Enter email and password." });
    }

    const db = getPool();
    const [rows] = await db.query(
      "SELECT name, phone, address, email, college_id, password_hash FROM users WHERE email = ?",
      [email]
    );

    // Same message for unknown email and wrong password, so emails can't be probed.
    const invalid = () => res.status(401).json({ error: "Incorrect email or password." });
    if (rows.length === 0) return invalid();

    const match = await bcrypt.compare(password, rows[0].password_hash);
    if (!match) return invalid();

    res.status(200).json({
      user: {
        name: rows[0].name,
        phone: rows[0].phone,
        address: rows[0].address,
        email: rows[0].email,
        collegeId: rows[0].college_id
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed." });
  }
};
