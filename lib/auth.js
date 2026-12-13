/* sign-in tokens (HMAC signed, 30 days), the current user, and the admin/sign-in guard */
const crypto = require("crypto");
const { SECRET, ADMINS } = require("./config");
const { db } = require("./db");
const { wrap, bad } = require("./helpers");

const b64 = b => Buffer.from(b).toString("base64url"), sig = s => crypto.createHmac("sha256", SECRET).update(s).digest("base64url");
const mk = id => { const p = b64(JSON.stringify({ id, exp: Date.now() + 30 * 864e5 })); return p + "." + sig(p); };
function vf(t) {
  const [p, s] = (t || "").split("."); if (!p || !s) return 0;
  const a = Buffer.from(s), b = Buffer.from(sig(p));
  if (a.length != b.length || !crypto.timingSafeEqual(a, b)) return 0;
  try { const o = JSON.parse(Buffer.from(p, "base64url")); return o.exp > Date.now() ? o.id : 0; } catch { return 0; }
}
const who = async q => {
  const id = vf((q.headers.authorization || "").slice(7)); if (!id) return null;
  const u = (await db.query("select id,name,email from users where id=$1", [id])).rows[0];
  if (!u) return null;
  u.role = u.email && ADMINS.includes(u.email.toLowerCase()) ? "admin" : "customer";
  return u;
};
const need = admin => wrap(async (q, s, n) => {
  q.u = await who(q);
  if (!q.u) throw bad("Please sign in", 401);
  if (admin && q.u.role != "admin") throw bad("Admins only", 403);
  n();
});
module.exports = { mk, vf, who, need };
