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
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; img-src data:; base-uri 'none'; form-action 'none'" };

/* the receipt itself: signed-in owner or admin only (the page is written into a tab the app opens with the sign-in token) */
router.get("/api/orders/:id/receipt", need(), lim(60), wrap(async (q, s) => {
  const o = (await db.query("select * from orders where id=$1 and (user_id=$2 or $3)", [q.params.id | 0, q.u.id, q.u.role == "admin"])).rows[0];
  if (!o) throw bad("Not found", 404);
  const st = await site(), token = receiptToken(o);
  const url = `${q.protocol}://${q.get("host")}/api/receipt/check?t=${encodeURIComponent(token)}`;
  s.set(HTML).send(receiptPage(st.name || require("../lib/shop").CONFIG.name, o, url));
}));

function receiptPage(shop, o, url) {
  const isDelivery = o.method == "delivery";
  /* barangay, municipality, province only: the street was removed from delivery addresses */
  const addr = isDelivery && o.addr ? [o.addr.brgy, o.addr.city, o.addr.prov || o.addr.region].filter(Boolean).map(esc).join(", ") : "";
  /* the product spec is the description saved on the order at checkout, so it stays the same even if the product is edited later */
  const rows = (o.items || []).map(i => `<tr>
<td><div class="pn">${esc(i.name)}</div>${i.v ? `<small>Option: ${esc(i.v)}</small>` : ""}${i.size ? `<small>Size: ${esc(i.size)}</small>` : ""}${i.descr ? `<small>${esc(i.descr)}</small>` : ""}</td>
<td class="r" data-l="Qty">${Number(i.n) || 0}</td><td class="r" data-l="Price">${money(i.price)}</td><td class="r" data-l="Amount">${money(i.price * i.n)}</td></tr>`).join("");
  const css = `
@import url("https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;500;600;700&display=swap");
*{box-sizing:border-box}
body{margin:0;background:#f6f4f7;font-family:"League Spartan",system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#1f1726;padding:32px 16px;font-size:15px;line-height:1.45}
.sheet{max-width:680px;margin:0 auto;background:#fff;border:1px solid #e4dde8;border-radius:10px;padding:32px 36px}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;padding-bottom:20px;border-bottom:1px solid #e4dde8}
.shop{font-weight:700;font-size:18px;color:#530C6C}
.meta{color:#6b5d74;font-size:13px;margin-top:4px}
.ref{text-align:right}
.ref b{display:block;font-size:20px;color:#1f1726}
.ref span{color:#6b5d74;font-size:13px}
.info{display:grid;grid-template-columns:1fr 1fr;gap:18px 32px;padding:20px 0;border-bottom:1px solid #e4dde8}
.lbl{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6b5d74;font-weight:600;margin-bottom:4px}
.val{overflow-wrap:anywhere}
.val small{display:block;color:#6b5d74;margin-top:3px;font-size:13px}
table{width:100%;border-collapse:collapse;margin-top:6px}
th{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6b5d74;font-weight:600;text-align:left;padding:12px 6px;border-bottom:1px solid #e4dde8}
td{padding:12px 6px;border-bottom:1px solid #f0ebf3;vertical-align:top}
td small{display:block;color:#6b5d74;font-size:13px;margin-top:2px}
.r{text-align:right;white-space:nowrap}
.sums{margin:14px 0 0 auto;width:260px}
.sums div{display:flex;justify-content:space-between;padding:4px 6px;color:#4a3d54}
.sums .grand{border-top:1px solid #e4dde8;margin-top:6px;padding-top:10px;font-weight:700;font-size:17px;color:#1f1726}
.sums .grand span:last-child{color:#E7832D}
.paid{margin-top:18px;color:#6b5d74;font-size:13px}
.verify{display:flex;gap:18px;align-items:center;margin-top:24px;padding-top:20px;border-top:1px solid #e4dde8}
#qr{flex:0 0 auto;width:110px;height:110px}
#qr svg{width:110px;height:110px;display:block}
.vtxt{font-weight:700;color:#530C6C;margin-bottom:3px}
.vtxt+small{color:#6b5d74;font-size:13px;display:block}
.foot{margin-top:22px;text-align:center;color:#6b5d74;font-size:12px}
@media (max-width:600px){
 body{padding:0;background:#fff}
 .sheet{border:0;border-radius:0;padding:22px 18px;max-width:none}
 .info{grid-template-columns:1fr;gap:14px}
 .ref{text-align:left}
 thead{display:none}
 table,tbody,tr,td{display:block;width:100%}
 tr{border-bottom:1px solid #f0ebf3;padding:12px 0}
 td{border:0;padding:2px 0}
 td.r{text-align:left;white-space:normal}
 td[data-l]{display:flex;justify-content:space-between;align-items:center}
 td[data-l]::before{content:attr(data-l);color:#6b5d74;font-size:12px}
 .sums{width:100%;margin:12px 0 0}
 .verify{flex-direction:column;text-align:center}
}
@media print{body{background:#fff;padding:0}.sheet{border:0;padding:0}}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt #${o.id}</title><style>${css}</style></head><body>
<div class="sheet">
<div class="top"><div><div class="shop">${esc(shop)}</div><div class="meta">Official receipt · Verified</div></div><div class="ref"><b>Order #${o.id}</b><span>${esc(when(o.created))}</span></div></div>
<div class="info">
<div><div class="lbl">Date</div><div class="val">${esc(when(o.created))}</div></div>
<div><div class="lbl">Customer</div><div class="val"><b>${esc(o.name)}</b>${o.phone ? `<br>${esc(o.phone)}` : ""}</div></div>
<div><div class="lbl">${isDelivery ? "Delivery to" : "Pickup"}</div><div class="val">${isDelivery ? `${addr || "\u2014"}${o.addr && o.addr.note ? `<br><small>Directions: ${esc(o.addr.note)}</small>` : ""}` : esc(o.pickup_at || "\u2014")}</div></div>
</div>
<table><thead><tr><th>Product</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<div class="sums">
<div><span>Subtotal</span><span>${money(o.subtotal)}</span></div>
${isDelivery ? `<div><span>Delivery fee</span><span>${money(o.fee)}</span></div>` : ""}
<div class="grand"><span>Total</span><span>${money(o.total)}</span></div>
</div>
<div class="paid">Paid by: ${esc(o.pay)} · Status: ${esc(o.status)}</div>
<div class="verify"><div id="qr"></div><div><div class="vtxt">Scan to verify</div><small>This QR code checks that the receipt is genuine. It shows no personal details.</small></div></div>
<div class="foot">Thank you for shopping with ${esc(shop)}</div>
</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<script>try{var q=qrcode(0,"M");q.addData(${JSON.stringify(url).replace(/</g, "\\u003c")});q.make();document.getElementById("qr").innerHTML=q.createSvgTag({cellSize:3,margin:2,scalable:true})}catch(e){document.getElementById("qr").textContent="QR code unavailable"}</script>
</body></html>`;
}

/* the QR check: only says whether the receipt is genuine. No name, phone, address, items or amounts. */
router.get("/api/receipt/check", lim(120), wrap(async (q, s) => {
  const o = await readReceipt(q.query.t), st = await site(), shop = esc(st.name || require("../lib/shop").CONFIG.name);
  s.set(HTML).status(o ? 200 : 404).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt check</title>
<style>body{font-family:system-ui,sans-serif;color:#222;max-width:520px;margin:24px auto;padding:0 16px}.ok{background:#e8f6ea;color:#1e6b30;padding:12px 14px;border-radius:8px}.no{background:#fbeaea;color:#8a1c1c;padding:12px 14px;border-radius:8px}</style></head><body>
<h1 style="font-size:20px">${shop}</h1>
${o ? `<p class="ok">This is a genuine receipt issued by ${shop}.</p>` : `<p class="no">This receipt could not be verified. It may be altered or not issued by ${shop}.</p>`}
<p><small>To see the full receipt, the customer or the shop signs in to the store.</small></p>
</body></html>`);
}));
module.exports = router;
