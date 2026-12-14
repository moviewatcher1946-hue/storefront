/* admin only: site settings, products, order status, support inbox, backup export, and the admin assistant */
const express = require("express");
const { bad, str, num, int, arr, IMG, keepOwn, cleanSizeImages, sizeImgsFrom, sizeList, cleanVars, restock, wrap, lim } = require("../lib/helpers");
const { db } = require("../lib/db");
const { need } = require("../lib/auth");
const { AI_KEY, AI_MODEL, ST } = require("../lib/config");
const { site, cleanSettings } = require("../lib/shop");
const { readSale, saleNow } = require("../lib/sale");
const { P, O, SUP } = require("../lib/mappers");

const router = express.Router();
/* size prices: { "M": 180, "L": 200 }. Only real, non-negative numbers are kept. */
const cleanSizePrices = o => { const out = {}; if (!o || typeof o != "object" || Array.isArray(o)) return out; for (const [k, x] of Object.entries(o).slice(0, 20)) { const key = str(k, 40), n = Number(x); if (key && x !== "" && x != null && Number.isFinite(n) && n >= 0) out[key] = num(n); } return out; };
const F = { size_prices: v => JSON.stringify(cleanSizePrices(v)), size_images: v => JSON.stringify(v && typeof v == "object" && !Array.isArray(v) ? cleanSizeImages(v) : {}), name: v => str(v, 120), price: num, was: num, cat: v => str(v, 60), stock: int, vars: v => JSON.stringify(arr(v)), img: v => IMG(v, "Image"), arch: v => !!v, descr: v => str(v, 2000), sizes: v => JSON.stringify(sizeList(v)), variations: v => JSON.stringify(cleanVars(v)), gallery: v => JSON.stringify((Array.isArray(v) ? v : []).slice(0, 8).map(x => IMG(x, "Gallery image")).filter(Boolean)) };

router.put("/api/admin/settings", need(1), wrap(async (q, s) => {
  const b = q.body; if (!b || typeof b != "object" || Array.isArray(b)) throw bad("Bad settings");
  await db.query("insert into settings(k,v) values('site',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify(cleanSettings(b))]);
  s.json({ ok: 1 });
}));

/* timed sale: the end time is set here, when the admin starts it. percentOff 1-90, length 1 minute to 7 days.
   A sale targets whole products or single variations, can end when its units sell out, and ends with base prices or out of stock. */
router.post("/api/admin/sale/start", need(1), wrap(async (q, s) => {
  const b = q.body || {}, pct = Math.floor(+b.percentOff), dur = Math.floor(+b.durationMin), limit = Math.floor(+b.stockLimit || 0);
  if (!(pct >= 1 && pct <= 90)) throw bad("Percent off must be between 1 and 90");
  if (!(dur >= 1 && dur <= 10080)) throw bad("The sale must last between 1 minute and 7 days");
  if (!(limit >= 0 && limit <= 100000)) throw bad("Units in the sale must be between 0 (no limit) and 100000");
  const raw = Array.isArray(b.targets) ? b.targets : (Array.isArray(b.productIds) ? b.productIds.map(id => ({ id })) : []);
  const seen = new Set(), targets = [];
  for (const t of raw.slice(0, 300)) { /* a target is a whole product (no vid) or one variation of it */
    const obj = t && typeof t == "object", id = (obj ? t.id : t) | 0, vid = obj ? str(t.vid, 40) : "", key = id + "|" + vid;
    if (id > 0 && !seen.has(key)) { seen.add(key); targets.push({ id, vid }); }
  }
  if (!targets.length) throw bad("Choose at least one product or variation for the sale");
  const sale = { on: true, label: str(b.label, 80), percentOff: pct, durationMin: dur, atZero: b.atZero === "repeat" ? "repeat" : "end",
    stockLimit: limit, soldCount: 0, endAction: b.endAction === "soldout" ? "soldout" : "base", settled: false,
    targets, productIds: [...new Set(targets.map(t => t.id))], endsAt: new Date(Date.now() + dur * 60000).toISOString() };
  await db.query("insert into settings(k,v) values('sale',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify(sale)]);
  s.json(saleNow(sale));
}));
router.post("/api/admin/sale/stop", need(1), wrap(async (q, s) => {
  const cur = (await readSale()) || {};
  await db.query("insert into settings(k,v) values('sale',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify({ ...cur, on: false })]);
  s.json({ ok: 1 });
}));

router.post("/api/admin/products", need(1), wrap(async (q, s) => {
  const b = q.body; if (!str(b.name, 120) || !num(b.price)) throw bad("Name and price required");
  const vars = cleanVars(Array.isArray(b.variations) ? b.variations.map(v => v && typeof v == "object" ? { ...v, imageUrl: keepOwn(v.imageUrl, null) } : v) : arr(b.vars).map(name => ({ name }))), names = vars.map(v => v.name);
  const gal = (Array.isArray(b.gallery) ? b.gallery : []).slice(0, 8).map(x => IMG(keepOwn(x, null), "Gallery image")).filter(Boolean), szs = sizeList(b.sizes);
  const r = await db.query("insert into products(name,price,was,cat,stock,vars,img,sizes,variations,descr,gallery,size_images,size_prices) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *",
    [str(b.name, 120), num(b.price), num(b.was), str(b.cat, 60), int(b.stock), JSON.stringify(names), IMG(keepOwn(b.img, null), "Image"), JSON.stringify(sizeList(b.sizes)), JSON.stringify(vars), str(b.desc, 2000), JSON.stringify(gal), JSON.stringify(sizeImgsFrom(b.sizeImages, null, szs)), JSON.stringify(cleanSizePrices(b.sizePrices))]);
  s.json(P(r.rows[0], true));
}));

router.patch("/api/admin/products/:id", need(1), wrap(async (q, s) => {
  const b = { ...q.body }; if ("desc" in b) b.descr = b.desc;
  if (["img", "variations", "gallery", "sizeImages", "sizes"].some(k => k in b)) {
    const row = (await db.query("select id,img,variations,vars,gallery,sizes,size_images from products where id=$1", [q.params.id | 0])).rows[0]; if (!row) throw bad("Not found", 404);
    if ("img" in b) b.img = keepOwn(b.img, row);
    if ("variations" in b) b.variations = (Array.isArray(b.variations) ? b.variations : []).map(v => v && typeof v == "object" ? { ...v, imageUrl: keepOwn(v.imageUrl, row) } : v);
    if ("gallery" in b) b.gallery = (Array.isArray(b.gallery) ? b.gallery : []).map(x => keepOwn(x, row));
    if ("sizeImages" in b || "sizes" in b) /* a size that is removed loses its photo */
      b.size_images = sizeImgsFrom("sizeImages" in b ? b.sizeImages : row.size_images, row, "sizes" in b ? sizeList(b.sizes) : Array.isArray(row.sizes) ? row.sizes : []);
  }
  if ("sizePrices" in b) b.size_prices = b.sizePrices;
  if ("variations" in b) b.vars = cleanVars(b.variations).map(v => v.name); /* keep the legacy name list in step */
  const ks = Object.keys(F).filter(k => k in b); if (!ks.length) throw bad("Nothing to change");
  const r = await db.query(`update products set ${ks.map((k, i) => k + "=$" + (i + 2)).join(",")}, rev=rev+1 where id=$1 returning *`, [q.params.id | 0, ...ks.map(k => F[k](b[k]))]);
  if (!r.rows[0]) throw bad("Not found", 404);
  s.json(P(r.rows[0], true));
}));

router.delete("/api/admin/products/:id", need(1), wrap(async (q, s) => {
  await db.query("delete from products where id=$1", [q.params.id | 0]); s.json({ ok: 1 });
}));

router.patch("/api/admin/orders/:id", need(1), wrap(async (q, s) => {
  const c = await db.connect();
  try {
    await c.query("begin");
    const o = (await c.query("select * from orders where id=$1 for update", [q.params.id | 0])).rows[0];
    if (!o) throw bad("Not found", 404);
    const st = q.body.status; if (!ST[o.method].includes(st)) throw bad("Bad status");
    if (o.status == "Cancelled" && st != "Cancelled") throw bad("Cancelled orders can't be reopened");
    if (st == "Cancelled" && o.status != "Cancelled") await restock(c, o.items);
    const r = await c.query("update orders set status=$2 where id=$1 returning *", [o.id, st]);
    await c.query("commit");
    s.json(O(r.rows[0]));
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; }
  finally { c.release(); }
}));

router.get("/api/admin/support", need(1), wrap(async (q, s) => {
  s.json((await db.query("select * from support order by id desc limit 300")).rows.map(SUP));
}));
router.patch("/api/admin/support/:id", need(1), wrap(async (q, s) => {
  const st = q.body && q.body.status; if (!["Open", "Resolved"].includes(st)) throw bad("Bad status");
  const r = await db.query("update support set status=$2 where id=$1 returning *", [q.params.id | 0, st]);
  if (!r.rows[0]) throw bad("Not found", 404);
  s.json(SUP(r.rows[0]));
}));

/* Lumix for the admin only: full store data (orders and products) to answer questions. Read only: it cannot change anything. */
router.post("/api/admin/ai", need(1), lim(40), wrap(async (q, s) => {
  if (!AI_KEY) throw bad("Lumix is not set up yet. Add GROQ_API_KEY on the server.", 503);
  const raw = Array.isArray((q.body || {}).messages) ? q.body.messages.slice(-12) : [];
  const msgs = raw.filter(m => m && (m.role === "user" || m.role === "assistant")).map(m => ({ role: m.role, content: str(m.content, 1000) })).filter(m => m.content);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") throw bad("Ask a question first");
  const orders = (await db.query("select id,status,method,pay,created,total,items from orders order by id desc limit 150")).rows;
  const prods = (await db.query("select id,name,price,stock,arch,variations from products order by id desc limit 300")).rows;
  const st = await site();
  const orderLines = orders.map(o => `#${o.id} | ${o.status} | ${o.method} | ${o.pay} | ${new Date(o.created).toISOString().slice(0, 16)} | total P${num(o.total)} | ` + (o.items || []).map(i => `${i.name}${i.v ? " (" + i.v + ")" : ""}${i.size ? " size " + i.size : ""} x${i.n}`).join(", "));
  const prodLines = prods.map(p => `${p.name} | P${num(p.price)} | stock ${p.stock} | ${p.arch ? "archived" : "active"}` + ((p.variations || []).length ? " | options: " + p.variations.map(v => v.name + " (stock " + (v.stockCount ?? "untracked") + ")").join(", ") : ""));
  const system = [
    "You are Lumix, the admin assistant for the shop \"" + (st.name || require("../lib/shop").CONFIG.name) + "\". You answer the shop owner's questions about orders, products, stock and sales, and suggest next steps.",
    "You can read the data below. You CANNOT change orders, products, stock or settings. If the owner wants a change, tell them which screen in the Admin panel to use.",
    "Customer phone numbers, addresses and names are not included. Do not guess them.",
    "Be concise and clear. Use the figures exactly as given. If the data does not answer the question, say so.",
    "",
    "ORDERS (latest first; format: id | status | method | pay | date | total | items):",
    orderLines.join("\n") || "(no orders)",
    "",
    "PRODUCTS (format: name | price | stock | active or archived | options):",
    prodLines.join("\n") || "(no products)"
  ].join("\n");
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + AI_KEY },
    body: JSON.stringify({ model: AI_MODEL, max_tokens: 800, temperature: 0.2, messages: [{ role: "system", content: system }, ...msgs] }),
    signal: AbortSignal.timeout(30000)
  });
  if (!r.ok) throw bad("Lumix is busy. Please try again in a moment.", 502);
  const j = await r.json().catch(() => ({}));
  const reply = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "").trim();
  s.json({ reply: reply || "I couldn’t come up with an answer. Try asking in a different way." });
}));

/* backup (free Render DB is not forever: download this often) */
router.get("/api/admin/export", need(1), wrap(async (q, s) => {
  const out = {
    exported: new Date().toISOString(),
    site: await site(),
    sale: await readSale(),
    products: (await db.query("select * from products order by id")).rows,
    orders: (await db.query("select * from orders order by id")).rows,
    users: (await db.query("select id,name,email,role,created from users order by id")).rows
  };
  s.set("Content-Disposition", 'attachment; filename="storefront-backup.json"').json(out);
}));

/* restore: puts a downloaded backup back. It MERGES by id: rows in the file are added or updated, nothing in the shop is deleted.
   It all happens in one transaction, so a bad file changes nothing. */
const COLS = {
  users: { cols: ["id", "name", "email", "role", "created"], json: [] },
  products: { cols: ["id", "name", "price", "was", "cat", "stock", "vars", "img", "descr", "arch", "created", "sizes", "variations", "gallery", "rev", "size_images", "size_prices"], json: ["vars", "sizes", "variations", "gallery", "size_images", "size_prices"] },
  orders: { cols: ["id", "user_id", "name", "phone", "method", "addr", "pickup_at", "pay", "note", "items", "subtotal", "fee", "total", "status", "created"], json: ["addr", "items"] }
};
async function upsert(c, table, row, skipUpdate) {
  const { cols, json } = COLS[table], use = cols.filter(k => row[k] !== undefined);
  const vals = use.map(k => json.includes(k) ? (row[k] == null ? null : JSON.stringify(row[k])) : row[k]);
  const ph = use.map((k, i) => "$" + (i + 1) + (json.includes(k) ? "::jsonb" : ""));
  const set = use.filter(k => k !== "id").map(k => k + "=excluded." + k);
  await c.query("insert into " + table + "(" + use.join(",") + ") values(" + ph.join(",") + ") on conflict(id) " + (skipUpdate || !set.length ? "do nothing" : "do update set " + set.join(",")), vals);
}
router.post("/api/admin/restore", need(1), lim(5), express.json({ limit: "80mb" }), wrap(async (q, s) => {
  const b = q.body;
  if (!b || typeof b != "object" || Array.isArray(b)) throw bad("This is not a backup file");
  const list = k => { const a = b[k]; if (a == null) return []; if (!Array.isArray(a) || a.length > 100000) throw bad("The backup file is damaged (" + k + ")"); return a; };
  const users = list("users"), products = list("products"), orders = list("orders");
  if (!users.length && !products.length && !orders.length && !b.site && !b.sale) throw bad("This backup file has nothing in it");
  for (const [k, a] of [["users", users], ["products", products], ["orders", orders]]) for (const r of a) if (!r || typeof r != "object" || !Number.isInteger(+r.id) || +r.id < 1) throw bad("The backup file is damaged (" + k + ")");
  const c = await db.connect(), done = { users: 0, products: 0, orders: 0, settings: 0 };
  try {
    await c.query("begin");
    const uids = new Set((await c.query("select id from users")).rows.map(r => r.id));
    for (const u of users) {
      if (u.id === q.u.id) { uids.add(u.id); continue; } /* never change the admin who is restoring */
      const em = u.email ? String(u.email) : null;
      const clash = em ? (await c.query("select id from users where email=$1 and id<>$2", [em, u.id])).rows[0] : null;
      await upsert(c, "users", { ...u, email: clash ? null : em, name: str(u.name, 80) || "Customer", role: u.role == "admin" ? "admin" : "customer" });
      uids.add(+u.id); done.users++;
    }
    for (const p of products) {
      if (!str(p.name, 120)) throw bad("A product in the file has no name");
      await upsert(c, "products", { ...p, price: num(p.price), was: num(p.was), stock: int(p.stock) }); done.products++;
    }
    for (const o of orders) {
      if (!o.items || !Array.isArray(o.items)) throw bad("An order in the file has no items");
      await upsert(c, "orders", { ...o, user_id: uids.has(+o.user_id) ? +o.user_id : null }); done.orders++;
    }
    if (b.site && typeof b.site == "object" && !Array.isArray(b.site)) { await c.query("insert into settings(k,v) values('site',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify(b.site)]); done.settings++; }
    if (b.sale && typeof b.sale == "object" && !Array.isArray(b.sale)) await c.query("insert into settings(k,v) values('sale',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify(b.sale)]);
    /* keep the id counters ahead of the restored rows, so new products and orders do not clash */
    for (const t of ["users", "products", "orders"]) await c.query("select setval(pg_get_serial_sequence('" + t + "','id'), greatest((select coalesce(max(id),0) from " + t + "),1))");
    await c.query("commit");
  } catch (e) { await c.query("rollback").catch(() => {}); throw e.status ? e : bad("Could not restore this file: " + String(e.message).slice(0, 120)); }
  finally { c.release(); }
  s.json({ ok: 1, ...done });
}));
module.exports = router;
