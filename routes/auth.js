/* Google sign-in: checks the Google ID token and returns our own signed token */
const express = require("express");
const { wrap, bad, str, lim } = require("../lib/helpers");
const { db } = require("../lib/db");
const { GID, ADMINS } = require("../lib/config");
const { mk } = require("../lib/auth");

const router = express.Router();
const done = (s, u) => s.json({ token: mk(u.id), user: { name: u.name, role: u.role } });
router.post("/api/auth/google", lim(20), wrap(async (q, s) => {
  if (!GID) throw bad("Google sign-in is not set up");
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(q.body.credential || ""), { signal: AbortSignal.timeout(8000) }), t = await r.json().catch(() => ({}));
  if (!r.ok || t.aud !== GID || !t.email || (t.email_verified !== "true" && t.email_verified !== true)) throw bad("Google sign-in failed", 401);
  const em = String(t.email).toLowerCase(), role = ADMINS.includes(em) ? "admin" : "customer";
  const u = (await db.query(
    "insert into users(name,email,role) values($1,$2,$3) on conflict(email) do update set name=excluded.name, role=excluded.role returning id,name,role",
    [str(t.name || em, 60), em, role])).rows[0];
  done(s, u);
}));
module.exports = router;
