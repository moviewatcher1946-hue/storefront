/* favorites, placing orders, the customer's own orders, cancelling, and the admin's order status */
const express = require("express");
const { bad, str, num, int, wrap, lim, restock, VR } = require("../lib/helpers");
const { db } = require("../lib/db");
const { need } = require("../lib/auth");
const { PAY } = require("../lib/config");
const { AREA, townOf, coord, site } = require("../lib/shop");
const { O } = require("../lib/mappers");
const { readSale, saleNow } = require("../lib/sale");

const router = express.Router();
const CUSTOM_FEE = 150; /* must match CUSTOM_FEE in public/js/04.js */
/* the same rules for the Validate button and for placing the order (the server checks again, it never trusts the browser) */
function checkCustomAddress(raw) {
  const text = str(raw, 300).replace(/\s+/g, " ");
  if (text.length < 10) throw bad("Type your full delivery address (at least 10 characters)");
  if (text.split(" ").filter(w => /[a-z\u00f1]/i.test(w)).length < 3) throw bad("Include the house or street, barangay and town");
  if (!/[a-z\u00f1]{3,}/i.test(text)) throw bad("That does not look like an address");
  return text;
}
router.post("/api/address/validate", lim(60), wrap(async (q, s) => s.json({ ok: 1, text: checkCustomAddress((q.body || {}).text) })));

/* favorites */
router.post("/api/favorites/:id", need(), wrap(async (q, s) => {
  const id = q.params.id | 0;
  const p = await db.query("select 1 from products where id=$1", [id]);
  if (!p.rows[0]) throw bad("Not found", 404);
  await db.query("insert into favorites(user_id,product_id) values($1,$2) on conflict do nothing", [q.u.id, id]);
  s.json({ ok: 1 });
}));
router.delete("/api/favorites/:id", need(), wrap(async (q, s) => {
  await db.query("delete from favorites where user_id=$1 and product_id=$2", [q.u.id, q.params.id | 0]);
  s.json({ ok: 1 });
}));

/* orders */
router.post("/api/orders", lim(30), need(), wrap(async (q, s) => {
  const b = q.body || {}, m = b.method == "pickup" ? "pickup" : "delivery";
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) throw bad("Your cart is empty");
  const name = str(b.name, 80), phone = str(b.phone, 20);
  if (name.length < 2) throw bad("Enter your full name");
  if (!/^[0-9+\-\s()]{7,20}$/.test(phone)) throw bad("Enter a valid mobile number");
  if (!PAY[m].includes(b.pay)) throw bad("Choose a payment method");
  let addr = null, pickup = "", fee = 0;
  if (m == "delivery" && b.addr && b.addr.custom) {
    /* custom address: any place the customer writes, flat fee */
    const text = checkCustomAddress(b.addr.text);
    fee = CUSTOM_FEE;
    addr = { region: "", prov: "", city: "Custom address", brgy: "", street: text, zip: "", country: "Philippines", custom: true };
  } else if (m == "delivery") {
    const a = b.addr || {};
    const town = townOf(str(a.city, 60));
    if (!town) throw bad("Choose your municipality in " + AREA.province);
    if (!str(a.brgy, 80)) throw bad("Complete your delivery address");
    const st = await site();
    fee = num((st.townFees || {})[town.name] ?? st.defaultFee ?? 100);
    addr = { region: AREA.region, prov: AREA.province, city: town.name, brgy: str(a.brgy, 80), street: str(a.street, 120), zip: str(a.zip, 10), note: str(a.note, 200), country: "Philippines", lat: coord(a.lat), lng: coord(a.lng) };
  } else {
    pickup = str(b.pickup, 60); if (!pickup) throw bad("Choose a pickup time");
  }
  const c = await db.connect();
  try {
    await c.query("begin");
    const sale = saleNow(await readSale()); /* worked out from the stored end time, never from the browser */
    const items = [...b.items].sort((x, y) => ((x && x.id) | 0) - ((y && y.id) | 0)); let sub = 0; const lines = [];
    for (const it of items) {
      if (!it || typeof it != "object") throw bad("Bad item");
      const id = it.id | 0, n = Math.min(99, int(it.n)); if (!n) throw bad("Bad quantity");
      const p = (await c.query("select name,descr,price,stock,arch,vars,variations,sizes,size_prices from products where id=$1 for update", [id])).rows[0];
      if (!p || p.arch) throw bad("An item in your cart is no longer available");
      if (p.stock < n) throw bad(p.name + " is sold out or has too little stock");
      const vs = VR(p), sizes = Array.isArray(p.sizes) ? p.sizes : [];
      let v = null, size = "";
      if (vs.length) { /* accepts the variation id (new) or its name (carts saved before this change) */
        const key = str(it.vid ?? it.v, 40); v = vs.find(x => x.id === key || x.name === key);
        if (!v) throw bad("Pick a valid option for " + p.name);
        if (v.stockCount != null && v.stockCount < n) throw bad(p.name + " (" + v.name + ") is sold out or has too little stock");
      }
      if (sizes.length) { size = str(it.size, 40); if (!sizes.includes(size)) throw bad("Pick a size for " + p.name); }
      const upd = v && v.stockCount != null ? vs.map(x => x === v ? { ...x, stockCount: x.stockCount - n } : x) : null;
      await c.query("update products set stock=stock-$2" + (upd ? ",variations=$3" : "") + " where id=$1", upd ? [id, n, JSON.stringify(upd)] : [id, n]);
      /* price always comes from the database, never from the browser: a size price replaces the base price, the sale discount applies to that, a variation modifier stacks on top */
      const sp = size && p.size_prices ? p.size_prices[size] : undefined;
      const base = sp != null && sp !== "" && Number.isFinite(Number(sp)) ? Number(sp) : Number(p.price);
      const onSale = sale && sale.ids.includes(id) ? sale.pct : 0;
      const discounted = onSale ? num(base * (100 - onSale) / 100) : base;
      const rawPrice = discounted + (v ? v.priceModifier : 0);
      if (rawPrice < 0) throw bad(p.name + " has an invalid option price");
      const price = num(rawPrice);
      /* the description is copied onto the order so the receipt keeps it even if the product is edited later */
      const descr = String(p.descr || "").replace(/\s+/g, " ").trim().slice(0, 300);
      lines.push({ id, name: p.name, descr, v: v ? v.name : "", vid: v ? v.id : "", size, n, price }); sub += price * n;
    }
    sub = num(sub);
    const r = await c.query(
      "insert into orders(user_id,name,phone,method,addr,pickup_at,pay,note,items,subtotal,fee,total,status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning *",
      [q.u.id, name, phone, m, addr && JSON.stringify(addr), pickup, b.pay, str(b.note, 300), JSON.stringify(lines), sub, fee, sub + fee, /^(Cash on Delivery|Pay at Pickup)$/.test(b.pay) ? "Pending" : "Awaiting payment"]);
    await c.query("commit");
    s.json(O(r.rows[0]));
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; }
  finally { c.release(); }
}));
router.get("/api/orders", need(), wrap(async (q, s) => {
  const r = q.u.role == "admin" && q.query.all == "1" /* the Admin panel asks for everything; "Your orders" is always just your own */
    ? await db.query("select * from orders order by id desc limit 500")
    : await db.query("select * from orders where user_id=$1 order by id desc limit 100", [q.u.id]);
  s.json(r.rows.map(O));
}));

router.post("/api/orders/:id/cancel", need(), wrap(async (q, s) => {
  const c = await db.connect();
  try {
    await c.query("begin");
    const o = (await c.query("select * from orders where id=$1 and user_id=$2 for update", [q.params.id | 0, q.u.id])).rows[0];
    if (!o) throw bad("Not found", 404);
    if (["Awaiting payment", "Pending"].indexOf(o.status) < 0) throw bad("This order can no longer be cancelled. Please contact the shop.");
    await restock(c, o.items);
    const r = await c.query("update orders set status='Cancelled' where id=$1 returning *", [o.id]);
    await c.query("commit");
    s.json(O(r.rows[0]));
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; }
  finally { c.release(); }
}));
module.exports = router;
