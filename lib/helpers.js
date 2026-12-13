/* shared helpers: input checks, images, product variations, restock, rate limit, route wrapper */
const crypto = require("crypto");
const { db } = require("./db");

const bad = (m, s = 400) => Object.assign(new Error(m), { status: s });
const str = (s, n) => String(s ?? "").trim().slice(0, n);
const num = x => Math.max(0, Math.round((+x || 0) * 100) / 100);
const int = x => Math.max(0, Math.floor(+x || 0));
const arr = a => Array.isArray(a) ? a.map(x => str(x, 40)).filter(Boolean).slice(0, 20) : [];
const slug = x => str(x, 40).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const sn = x => Math.round((+x || 0) * 100) / 100; /* signed money, used for price modifiers */
const IMG = (x, what) => {
  const t = String(x || ""); if (t.length > 1.5e6) throw bad(what + " is too large");
  /* these values end up inside src="..." on the storefront, so only accept real image sources */
  if (t && !/^(data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+\/=]+$|https?:\/\/[^\s"'<>]+$|\/(?!\/)[^\s"'<>]*$)/i.test(t)) throw bad(what + " must be an image");
  return t;
};
/* Images are stored as data URLs in the database but never sent inside JSON: lists and details carry short URLs
   (/api/img/p/:id/...?v=rev) that the browser and the service worker cache for a year. "@data" is what the light SQL puts in place of the real bytes. */
const isData = x => x === "@data" || /^data:/i.test(String(x || ""));
const IU = (id, rev, tail, x) => !x ? "" : isData(x) ? `/api/img/p/${id}/${tail}?v=${rev || 0}` : x;
const OWN = /^\/api\/img\/p\/(\d+)\/(?:main|v\/([^/?]+)|g\/(\d+)|s\/([^/?]+))(?:\?.*)?$/;

/* products saved before variations existed only have the plain-text `vars` list; expose those as variations too */
const VR = r => Array.isArray(r.variations) && r.variations.length ? r.variations : (r.vars || []).map(n => ({ id: slug(n) || n, name: n, colorHex: "", imageUrl: "", priceModifier: 0, stockCount: null }));

/* when the admin page sends our own image URL back, put the stored image back instead of saving the URL */
function keepOwn(x, row) {
  const t = String(x || ""), m = OWN.exec(t); if (!m) return t;
  if (!row || +m[1] !== row.id) return "";
  if (m[2] != null) { const v = VR(row).find(y => y.id === decodeURIComponent(m[2])); return v ? v.imageUrl || "" : ""; }
  if (m[3] != null) return (row.gallery || [])[+m[3]] || "";
  if (m[4] != null) return (row.size_images || {})[decodeURIComponent(m[4])] || "";
  return row.img || "";
}
/* an optional photo for each size, e.g. { "M": "data:image/..." } */
const cleanSizeImages = o => { const out = {}; for (const [k, x] of Object.entries(o || {}).slice(0, 20)) { const key = str(k, 40), img = IMG(x, "Size photo"); if (key && img) out[key] = img; } return out; };
const sizeImgsFrom = (raw, row, sizes) => Object.fromEntries(Object.entries(cleanSizeImages(Object.fromEntries(Object.entries(raw && typeof raw == "object" && !Array.isArray(raw) ? raw : {}).map(([k, x]) => [k, keepOwn(x, row)])))).filter(([k]) => sizes.includes(k)));
const sizeList = a => [...new Set(arr(a))]; /* no duplicate size buttons */
/* Variation = { id, name, colorHex, imageUrl, priceModifier, stockCount (null = not tracked per variation) } */
const cleanVars = a => {
  if (!Array.isArray(a)) throw bad("Bad variations");
  const seen = new Set();
  return a.slice(0, 30).map((v, i) => {
    const name = str(v && v.name, 40); if (!name) throw bad("Every variation needs a name");
    let id = slug(v.id) || slug(name) || "v" + i; while (seen.has(id)) id = slug(id + "-" + i) + i; seen.add(id);
    return { id, name, colorHex: /^#[0-9a-f]{6}$/i.test(v.colorHex) ? v.colorHex : "", imageUrl: IMG(v.imageUrl, "Variation image"), priceModifier: sn(v.priceModifier), stockCount: v.stockCount == null || v.stockCount === "" ? null : int(v.stockCount) };
  });
};
/* put cancelled quantities back, per product and (when tracked) per variation */
async function restock(c, items) {
  for (const it of [...items].sort((a, b) => a.id - b.id)) {
    const p = (await c.query("select variations from products where id=$1 for update", [it.id])).rows[0]; if (!p) continue;
    const vs = Array.isArray(p.variations) ? p.variations : [], hit = it.vid && vs.some(x => x.id === it.vid && x.stockCount != null);
    await c.query("update products set stock=stock+$2" + (hit ? ",variations=$3" : "") + " where id=$1",
      hit ? [it.id, it.n, JSON.stringify(vs.map(x => x.id === it.vid && x.stockCount != null ? { ...x, stockCount: x.stockCount + it.n } : x))] : [it.id, it.n]);
  }
}
const eq = (a, b) => crypto.timingSafeEqual(crypto.createHash("sha256").update(a).digest(), crypto.createHash("sha256").update(b).digest());
const wrap = f => (q, s, n) => f(q, s, n).catch(n);

/* tiny rate limit */
const hits = new Map(); setInterval(() => hits.clear(), 60e3).unref();
const lim = n => (q, s, x) => { const k = n + q.ip, c = (hits.get(k) || 0) + 1; hits.set(k, c); c > n ? s.status(429).json({ error: "Too many requests, slow down" }) : x(); };

module.exports = {
  bad, str, num, int, arr, slug, sn, IMG, isData, IU, OWN, VR, keepOwn, cleanSizeImages, sizeImgsFrom, sizeList, cleanVars,
  restock, eq, wrap, lim, db
};
