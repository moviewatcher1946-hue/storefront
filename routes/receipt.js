/* e-receipts: the owner (or an admin) asks for a signed link; the page shows what was charged and a QR code that opens the same page as proof */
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

router.get("/api/orders/:id/receipt", need(), wrap(async (q, s) => {
  const o = (await db.query("select * from orders where id=$1 and (user_id=$2 or $3)", [q.params.id | 0, q.u.id, q.u.role == "admin"])).rows[0];
  if (!o) throw bad("Not found", 404);
  s.json({ url: "/api/receipt/view?t=" + encodeURIComponent(receiptToken(o)) });
}));

function page(shop, o, url) {
  const ok = !!o;
  const addr = o && o.method == "delivery" && o.addr ? [o.addr.street, o.addr.brgy, o.addr.city, o.addr.prov].filter(Boolean).map(esc).join(", ") : "";
  const rows = o ? (o.items || []).map(i => `<tr><td>${esc(i.name)}${i.v ? `<br><small>Option: ${esc(i.v)}</small>` : ""}${i.size ? `<br><small>Size: ${esc(i.size)}</small>` : ""}</td><td class="r">${Number(i.n) || 0}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.price * i.n)}</td></tr>`).join("") : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt${o ? " #" + o.id : ""}</title>
<style>body{font-family:system-ui,sans-serif;color:#222;max-width:620px;margin:24px auto;padding:0 16px}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:12px}td,th{padding:8px 4px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}.r{text-align:right}.ok{background:#e8f6ea;color:#1e6b30;padding:8px 12px;border-radius:8px;margin-top:12px}.no{background:#fbeaea;color:#8a1c1c;padding:8px 12px;border-radius:8px;margin-top:12px}#qr{margin-top:16px;max-width:200px}small{color:#666}@media print{.noprint{display:none}}</style></head><body>
<h1>${esc(shop)}</h1><small>Official receipt</small>
${ok ? `<p class="ok">Verified receipt</p>
<p><b>Order #${o.id}</b><br><small>${esc(when(o.created))} · ${o.method == "pickup" ? "Pickup" : "Delivery"} · ${esc(o.status)}</small></p>
<p><b>${esc(o.name)}</b> ${esc(o.phone)}${addr ? `<br>${addr}` : ""}${o.method == "pickup" && o.pickup_at ? `<br>Pickup: ${esc(o.pickup_at)}` : ""}</p>
<table><tr><th>Product</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr>${rows}
<tr><td colspan="3" class="r">Subtotal</td><td class="r">${money(o.subtotal)}</td></tr>
${o.method == "delivery" ? `<tr><td colspan="3" class="r">Delivery fee</td><td class="r">${money(o.fee)}</td></tr>` : ""}
<tr><td colspan="3" class="r"><b>Total</b></td><td class="r"><b>${money(o.total)}</b></td></tr></table>
<p><small>Paid by: ${esc(o.pay)}</small></p>
<div id="qr"></div><small>Scan to open this receipt again and check that it is genuine.</small>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<script>try{var q=qrcode(0,"M");q.addData(${JSON.stringify(url).replace(/</g, "\\u003c")});q.make();document.getElementById("qr").innerHTML=q.createSvgTag({cellSize:3,margin:2,scalable:true})}catch(e){document.getElementById("qr").textContent="QR code unavailable"}</script>`
    : `<p class="no">This receipt could not be verified. Please check the link, or ask the shop.</p>`}
</body></html>`;
}

router.get("/api/receipt/view", lim(120), wrap(async (q, s) => {
  const o = await readReceipt(q.query.t), st = await site();
  const url = `${q.protocol}://${q.get("host")}/api/receipt/view?t=${encodeURIComponent(String(q.query.t || ""))}`;
  s.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; img-src data:; base-uri 'none'; form-action 'none'" });
  s.status(o ? 200 : 404).send(page(st.name || "Likha: Youth Craft", o, url));
}));
module.exports = router;
