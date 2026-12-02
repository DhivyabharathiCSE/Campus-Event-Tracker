const mysql = require('mysql2/promise');
require('dotenv').config();

// Managed MySQL providers (Aiven, PlanetScale, TiDB, Railway, ...) usually
// require TLS. Set DB_SSL=true for those. Set DB_SSL_REJECT_UNAUTHORIZED=false
// when the provider does not use a publicly trusted CA, or pass the CA with
// DB_SSL_CA_B64 (base64-encoded PEM).
const useSsl = process.env.DB_SSL === 'true';
const sslCa = process.env.DB_SSL_CA_B64
  ? Buffer.from(process.env.DB_SSL_CA_B64, 'base64').toString('utf8')
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_event_tracker',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // return DATE/DATETIME/TIME columns as strings, not JS Date objects
  ssl: useSsl
    ? {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
        ...(sslCa ? { ca: sslCa } : {}),
      }
    : undefined,
});

// Quick sanity check on startup
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('MySQL connected successfully.');
    conn.release();
  } catch (err) {
    console.error('MySQL connection failed:', err.message);
  }
}

module.exports = { pool, testConnection };
