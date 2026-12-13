const crypto = require("crypto");
const { SECRET } = require("./config");
const { db } = require("./db");

const sigOf = s => crypto.createHmac("sha256", SECRET + ":receipt").update(s).digest("base64url");
const bind = o => `${o.id}|${Number(o.total).toFixed(2)}|${new Date(o.created).getTime()}`;
function receiptToken(o) { const p = Buffer.from(bind(o)).toString("base64url"); return p + "." + sigOf(p); }
async function readReceipt(token) {
  const [p, s] = String(token || "").split(".");
  if (!p || !s || s.length > 200) return null;
  const a = Buffer.from(s), b = Buffer.from(sigOf(p));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const id = (Buffer.from(p, "base64url").toString().split("|")[0]) | 0;
  const o = (await db.query("select * from orders where id=$1", [id])).rows[0];
  if (!o || receiptToken(o) !== String(token)) return null; /* the order must still match what was signed */
  return o;
}
module.exports = { receiptToken, readReceipt };
