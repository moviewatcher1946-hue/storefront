/* product images: far-future caching (the ?v= revision changes whenever the product is edited).
   Mounted before the rate limiter on purpose: one page can show dozens of images. */
const express = require("express");
const { bad, wrap, VR } = require("../lib/helpers");
const { db } = require("../lib/db");

const router = express.Router();
function sendImg(s, v) {
  v = String(v || ""); if (!v) throw bad("No image", 404);
  const i = v.indexOf(";base64,");
  if (/^data:image\//i.test(v) && i > 0) return s.set({ "Content-Type": v.slice(5, i), "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'; sandbox" }).send(Buffer.from(v.slice(i + 8), "base64"));
  if (/^(https?:\/\/|\/(?!\/))/.test(v)) return s.set("Cache-Control", "public, max-age=3600").redirect(302, v);
  throw bad("No image", 404);
}
const imgRow = (cols, id) => db.query(`select ${cols} from products where id=$1`, [id | 0]).then(r => r.rows[0] || (() => { throw bad("No image", 404); })());
router.get("/api/img/p/:id/main", wrap(async (q, s) => sendImg(s, (await imgRow("img", q.params.id)).img)));
router.get("/api/img/p/:id/v/:vid", wrap(async (q, s) => { const r = await imgRow("variations,vars", q.params.id), v = VR(r).find(x => x.id === q.params.vid); sendImg(s, v && v.imageUrl); }));
router.get("/api/img/p/:id/s/:size", wrap(async (q, s) => sendImg(s, (await imgRow("size_images", q.params.id)).size_images[q.params.size])));
router.get("/api/img/p/:id/g/:i", wrap(async (q, s) => sendImg(s, ((await imgRow("gallery", q.params.id)).gallery || [])[q.params.i | 0])));
module.exports = router;
