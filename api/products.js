const { getPool } = require("../lib/db");

const DEFAULT_SELLER = {
  name: "Avnish Singh",
  phone: "8624075235",
  address: "Gomti nagar",
  email: "avnishavs826@gmail.com",
  collegeId: "28014"
};

const SEED = [
  { id: 1, t: "Data Structures & Algorithms", c: "Books", p: 350, e: "📚", b: "#f5e5cc", d: "Good condition · Semester 3" },
  { id: 2, t: "Scientific Calculator", c: "Electronics", p: 500, e: "🧮", b: "#e5eff7", d: "Like New · Student listing" },
  { id: 3, t: "DBMS Complete Notes", c: "Notes", p: 0, e: "📝", b: "#f7e7ee", d: "Good condition · Semester 4" },
  { id: 4, t: "Engineering Drawing Kit", c: "Stationery", p: 250, e: "✏️", b: "#e9f1df", d: "Good condition · Student listing" },
  { id: 5, t: "C++ Programming Book", c: "Books", p: 280, e: "📖", b: "#eee8f7", d: "Used · Student listing" },
  { id: 6, t: "USB Mechanical Keyboard", c: "Electronics", p: 900, e: "⌨️", b: "#e7edf0", d: "Like New · Student listing" },
  { id: 7, t: "Operating Systems Notes", c: "Notes", p: 0, e: "📄", b: "#fff0d8", d: "Good condition · Semester 5" },
  { id: 8, t: "Lab Coat", c: "Other", p: 180, e: "🥼", b: "#e9edf2", d: "Good condition · Student listing" }
];

module.exports = async function handler(req, res) {
  try {
    const db = getPool();
    const [[{ cnt }]] = await db.query("SELECT COUNT(*) AS cnt FROM products");

    if (Number(cnt) === 0) {
      for (const item of SEED) {
        await db.query(
          `INSERT IGNORE INTO products
            (id, title, category, price, emoji, bg_color, description, status, is_default,
             owner_name, owner_phone, owner_address, owner_email, owner_college_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'available', TRUE, ?, ?, ?, ?, ?)`,
          [
            item.id, item.t, item.c, item.p, item.e, item.b, item.d,
            DEFAULT_SELLER.name, DEFAULT_SELLER.phone, DEFAULT_SELLER.address,
            DEFAULT_SELLER.email, DEFAULT_SELLER.collegeId
          ]
        );
      }
    }

    if (req.method === "GET") {
      const [rows] = await db.query("SELECT * FROM products ORDER BY id DESC");
      return res.status(200).json({
        products: rows.map((r) => ({
          id: Number(r.id),
          t: r.title,
          c: r.category,
          p: Number(r.price) || 0,
          e: r.emoji,
          b: r.bg_color,
          d: r.description,
          status: r.status,
          isDefault: Boolean(r.is_default),
          ownerEmail: r.owner_email,
          owner: {
            name: r.owner_name,
            phone: r.owner_phone,
            address: r.owner_address,
            email: r.owner_email,
            collegeId: r.owner_college_id
          }
        }))
      });
    }

    if (req.method === "POST") {
      const { title, category, price, listingType, condition, description, owner } = req.body || {};
      if (!title || !category || !owner?.email) {
        return res.status(400).json({ error: "Missing listing details or login." });
      }

      const id = Date.now();
      const safePrice = Math.max(0, Number(price) || 0);
      const emoji = listingType === "Donate" ? "🎁" : "📦";
      const desc = description && String(description).trim()
        ? String(description).trim()
        : `${condition || "Good"} · ${listingType || "Sell"} · Student listing`;

      await db.query(
        `INSERT INTO products
          (id, title, category, price, emoji, bg_color, description, status, is_default,
           owner_name, owner_phone, owner_address, owner_email, owner_college_id)
         VALUES (?, ?, ?, ?, ?, '#fff0d8', ?, 'available', FALSE, ?, ?, ?, ?, ?)`,
        [
          id, String(title).trim(), String(category).trim(), safePrice, emoji, desc,
          String(owner.name || ""), String(owner.phone || ""), String(owner.address || ""),
          String(owner.email || "").trim().toLowerCase(), String(owner.collegeId || "00000")
        ]
      );

      return res.status(201).json({ ok: true, id });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Products database error." });
  }
};
