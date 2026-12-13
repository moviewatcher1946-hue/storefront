/* the Postgres connection pool */
const pg = require("pg");
pg.types.setTypeParser(1700, parseFloat);
const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL, max: 5,
  ssl: /\.render\.com/.test(process.env.DATABASE_URL || "") ? { rejectUnauthorized: false } : false
});
module.exports = { db };
