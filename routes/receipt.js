/* e-receipts, private: only the customer who placed the order and the seller (admin) can open a receipt.
   The receipt is served to a signed-in request only. The QR code leads to a check page that says whether a receipt is genuine
   and shows no personal details, amounts or items. */
const express = require("express");
const { bad, wrap, lim } = require("../lib/helpers");
const { db } = require("../lib/db");
const { need } = require("../lib/auth");
const { site } = require("../lib/shop");
const { receiptToken, readReceipt } = require("../lib/receipt");

const router = express.Router();
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => "\u20b1" + Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 });
const when = d => new Date(d).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
const HTML = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; img-src data:; base-uri 'none'; form-action 'none'" };

/* the receipt itself: signed-in owner or admin only (the page is written into a tab the app opens with the sign-in token) */
router.get("/api/orders/:id/receipt", need(), lim(60), wrap(async (q, s) => {
  const o = (await db.query("select * from orders where id=$1 and (user_id=$2 or $3)", [q.params.id | 0, q.u.id, q.u.role == "admin"])).rows[0];
  if (!o) throw bad("Not found", 404);
  const st = await site(), token = receiptToken(o);
  const url = `${q.protocol}://${q.get("host")}/api/receipt/check?t=${encodeURIComponent(token)}`;
  s.set(HTML).send(receiptPage(st.name || "Likha: Youth Craft", o, url));
}));

function receiptPage(shop, o, url) {
  const addr = o.method == "delivery" && o.addr ? [o.addr.street, o.addr.brgy, o.addr.city, o.addr.prov].filter(Boolean).map(esc).join(", ") : "";
  /* the product spec is the description saved on the order at checkout, so it stays the same even if the product is edited later */
  const rows = (o.items || []).map(i => `<tr><td>${esc(i.name)}${i.v ? `<br><small>Option: ${esc(i.v)}</small>` : ""}${i.size ? `<br><small>Size: ${esc(i.size)}</small>` : ""}${i.descr ? `<br><small>${esc(i.descr)}</small>` : ""}</td><td class="r">${Number(i.n) || 0}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.price * i.n)}</td></tr>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt #${o.id}</title>
<style>body{font-family:system-ui,sans-serif;color:#222;max-width:620px;margin:24px auto;padding:0 16px}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:12px}td,th{padding:8px 4px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}.r{text-align:right}.ok{background:#e8f6ea;color:#1e6b30;padding:8px 12px;border-radius:8px;margin-top:12px}#qr{margin-top:16px;max-width:200px}small{color:#666}</style></head><body>
<h1>${esc(shop)}</h1><small>Official receipt</small>
<p class="ok">Verified receipt</p>
<p><b>Order #${o.id}</b><br><small>${esc(when(o.created))} \u00b7 ${o.method == "pickup" ? "Pickup" : "Delivery"} \u00b7 ${esc(o.status)}</small></p>
<p><b>${esc(o.name)}</b> ${esc(o.phone)}${addr ? `<br>${addr}` : ""}${o.method == "delivery" && o.addr && o.addr.note ? `<br><small>Directions: ${esc(o.addr.note)}</small>` : ""}${o.method == "pickup" && o.pickup_at ? `<br>Pickup: ${esc(o.pickup_at)}` : ""}</p>
<table><tr><th>Product</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr>${rows}
<tr><td colspan="3" class="r">Subtotal</td><td class="r">${money(o.subtotal)}</td></tr>
${o.method == "delivery" ? `<tr><td colspan="3" class="r">Delivery fee</td><td class="r">${money(o.fee)}</td></tr>` : ""}
<tr><td colspan="3" class="r"><b>Total</b></td><td class="r"><b>${money(o.total)}</b></td></tr></table>
<p><small>Paid by: ${esc(o.pay)}</small></p>
<div id="qr"></div><small>The QR code checks that this receipt is genuine. It shows no personal details.</small>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<script>try{var q=qrcode(0,"M");q.addData(${JSON.stringify(url).replace(/</g, "\\u003c")});q.make();document.getElementById("qr").innerHTML=q.createSvgTag({cellSize:3,margin:2,scalable:true})}catch(e){document.getElementById("qr").textContent="QR code unavailable"}</script>
</body></html>`;
}

/* the QR check: only says whether the receipt is genuine. No name, phone, address, items or amounts. */
router.get("/api/receipt/check", lim(120), wrap(async (q, s) => {
  const o = await readReceipt(q.query.t), st = await site(), shop = esc(st.name || "Likha: Youth Craft");
  s.set(HTML).status(o ? 200 : 404).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt check</title>
<style>body{font-family:system-ui,sans-serif;color:#222;max-width:520px;margin:24px auto;padding:0 16px}.ok{background:#e8f6ea;color:#1e6b30;padding:12px 14px;border-radius:8px}.no{background:#fbeaea;color:#8a1c1c;padding:12px 14px;border-radius:8px}</style></head><body>
<h1 style="font-size:20px">${shop}</h1>
${o ? `<p class="ok">This is a genuine receipt issued by ${shop}.</p>` : `<p class="no">This receipt could not be verified. It may be altered or not issued by ${shop}.</p>`}
<p><small>To see the full receipt, the customer or the shop signs in to the store.</small></p>
</body></html>`);
}));
module.exports = router;
