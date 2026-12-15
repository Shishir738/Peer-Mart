const mysql = require("mysql2/promise");

let pool;

function getPool() {
  if (pool) return pool;

  // Optional: paste Aiven's CA certificate into DB_CA_CERT (use \n for line breaks).
  const ca = process.env.DB_CA_CERT
    ? process.env.DB_CA_CERT.replace(/\\n/g, "\n")
    : undefined;

  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "defaultdb",
    waitForConnections: true,
    connectionLimit: 5,
    ssl: ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false }
  });

  return pool;
}

module.exports = { getPool };
