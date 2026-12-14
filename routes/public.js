/* public data: bootstrap (catalogue + settings), one product, and the location lists */
const express = require("express");
const { wrap, bad } = require("../lib/helpers");
const { db } = require("../lib/db");
const { who } = require("../lib/auth");
const { GID } = require("../lib/config");
const { CONFIG, AREA, site, geo, pick } = require("../lib/shop");
const { LIGHT, P } = require("../lib/mappers");
const { readSale, saleNow, settle } = require("../lib/sale");

const router = express.Router();
router.get("/healthz", (q, s) => s.send("ok"));
/* open /api/version on any site to see whether it is running this version of the files */
router.get("/api/version", (q, s) => s.set("Cache-Control", "no-store").json({ version: "2026-12-14.build-7", build: "7", checkout: "text-location-box", features: ["address-reader", "location-required", "map-pin-required", "dismissible-banner", "limited-sale", "size-pricing", "e-receipt-qr", "backup-restore", "support-in-sidebar", "shop-config"] }));
/* the browser measures its clock offset against this, once per visit and then every few minutes */
router.get("/api/time", (q, s) => s.set("Cache-Control", "no-store").json({ now: Date.now() }));

/* theme colors from config/shop.json, loaded after 01.css so they win. Admins can still change them at runtime. */
router.get("/css/theme.css", (q, s) => s.type("text/css").set("Cache-Control", "public, max-age=3600")
  .send(":root{" + Object.entries(CONFIG.colors).map(([k, v]) => k + ":" + v).join(";") + "}"));

router.get("/api/bootstrap", wrap(async (q, s) => {
  const u = await who(q), st = await site(), adm = u && u.role == "admin";
  await db.query("insert into settings(k,v) values('views','1') on conflict(k) do update set v=to_jsonb((settings.v#>>'{}')::int+1)");
  const pr = await db.query("select " + LIGHT(adm) + ", (select count(*) from favorites f where f.product_id=p.id)::int as favs, coalesce((select sum((i->>'n')::int) from orders o, jsonb_array_elements(o.items) i where o.status<>'Cancelled' and (i->>'id')::int=p.id),0)::int as sold from products p " + (adm ? "" : "where not p.arch ") + "order by p.id desc");
  const brand = { logo: "/brand/emblem.png", logoClear: "/brand/emblem.png", logoWide: "/brand/wide.png" };
  await settle();
  const sale = saleNow(await readSale());
  const out = { set: { ...brand, ...st }, fees: st.fees || {}, defaultFee: st.defaultFee ?? 100, area: AREA, gid: GID, user: u && { name: u.name, role: u.role }, prods: pr.rows.map(r => P(r, adm)), sale: sale && { ...sale, serverNow: Date.now() } };
  if (u) out.favs = (await db.query("select product_id from favorites where user_id=$1", [u.id])).rows.map(r => r.product_id);
  if (adm) out.views = (await db.query("select v from settings where k='views'")).rows[0]?.v;
  s.set({ "Cache-Control": "private, no-cache", Vary: "Authorization" }).json(out); /* ETag + no-cache = the browser asks, the server answers 304 when nothing changed */
}));

router.get("/api/products/:id", wrap(async (q, s) => {
  const u = await who(q), adm = u && u.role == "admin";
  const r = (await db.query("select " + LIGHT(1) + ", (select count(*) from favorites f where f.product_id=p.id)::int as favs from products p where p.id=$1 " + (adm ? "" : "and not p.arch"), [q.params.id | 0])).rows[0];
  if (!r) throw bad("Product not found", 404);
  s.set({ "Cache-Control": "private, no-cache", Vary: "Authorization" }).json(P(r, true));
}));

const geoRoute = mk => wrap(async (q, s) => {
  const c = q.params.code;
  if (c !== undefined && !/^\d{1,12}$/.test(c)) throw bad("Bad code");
  const list = pick(await geo(mk(c))); /* only a successful answer may be cached: an error must never be stored for a day */
  s.set("Cache-Control", "public, max-age=86400").json(list);
});
router.get("/api/geo/regions", geoRoute(() => "/regions/"));
router.get("/api/geo/regions/:code/provinces", geoRoute(c => `/regions/${c}/provinces/`));
router.get("/api/geo/regions/:code/cities", geoRoute(c => `/regions/${c}/cities-municipalities/`));
router.get("/api/geo/provinces/:code/cities", geoRoute(c => `/provinces/${c}/cities-municipalities/`));
router.get("/api/geo/cities/:code/barangays", geoRoute(c => `/cities-municipalities/${c}/barangays/`));
module.exports = router;
