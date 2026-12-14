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
  s.set(HTML).send(receiptPage(st.name || "Likha: Youth Craft", o, url));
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
@import url("https://fonts.googleapis.com/css2?family=Krona+One&family=League+Spartan:wght@400;500;600;700;800&display=swap");
:root{--purple:#530C6C;--plum:#A73954;--terra:#E7832D;--ink:#2b1438;--mute:#7d6b86;--line:#ece4ef;--paper:#fdfbfe}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(circle at 15% 0%,#f3e7f6,#e9dcef 60%,#e4d3ea);font-family:"League Spartan",system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);padding:36px 16px;line-height:1.45;min-height:100vh}
.card{position:relative;max-width:740px;margin:0 auto;background:var(--paper);border-radius:22px;box-shadow:0 18px 50px rgba(83,12,108,.22);overflow:hidden}
.card::before,.card::after{content:"";position:absolute;left:0;right:0;height:10px;background:radial-gradient(circle at 10px 0,transparent 8px,var(--paper) 8.5px) repeat-x;background-size:22px 10px}
.card::before{top:-1px;transform:rotate(180deg)}
.card::after{bottom:-1px}
.head{position:relative;background:linear-gradient(125deg,var(--purple) 0%,var(--plum) 100%);color:#fff;padding:30px 32px 26px;overflow:hidden}
.head::after{content:"";position:absolute;right:-60px;top:-60px;width:220px;height:220px;border-radius:50%;background:rgba(255,255,255,.07)}
.brand{font-family:"Krona One",system-ui,sans-serif;font-size:21px;letter-spacing:.02em;margin:0}
.kicker{font-size:12px;letter-spacing:.22em;text-transform:uppercase;opacity:.82;margin-top:6px;font-weight:600}
.stamp{position:absolute;right:28px;top:26px;transform:rotate(-8deg);border:2px solid var(--terra);color:var(--terra);background:rgba(255,255,255,.08);font-family:"Krona One",sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;padding:8px 12px;border-radius:10px;text-align:center;line-height:1.3}
.stamp b{display:block;font-size:13px;color:#fff}
.body{padding:30px 32px 26px}
.top{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;padding-bottom:20px;margin-bottom:22px;border-bottom:1px solid var(--line)}
.num{font-family:"Krona One",sans-serif;font-size:30px;color:var(--purple);line-height:1}
.num small{display:block;font-family:"League Spartan",sans-serif;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--mute);margin-bottom:8px;font-weight:700}
.status{display:inline-block;background:#fff3e6;color:#b35a0d;border:1px solid #f6d3ad;font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;padding:6px 12px;border-radius:999px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:20px 28px;margin-bottom:26px}
.lbl{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:var(--plum);margin-bottom:5px;font-weight:800}
.val{font-size:16px;overflow-wrap:anywhere}
.val b{font-weight:700}
.val small{display:block;color:var(--mute);margin-top:4px;font-size:14px}
table{width:100%;border-collapse:collapse}
th{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:var(--plum);text-align:left;padding:10px 8px;border-bottom:2px solid var(--purple);font-weight:800}
td{padding:14px 8px;border-bottom:1px solid var(--line);vertical-align:top;font-size:16px}
td small{display:block;color:var(--mute);margin-top:3px;font-size:14px}
.pn{font-weight:700;color:var(--purple)}
.r{text-align:right;white-space:nowrap}
.sums{margin:18px 0 0 auto;max-width:300px;background:linear-gradient(180deg,#faf5fc,#f4ecf7);border-radius:16px;padding:14px 18px}
.sums div{display:flex;justify-content:space-between;padding:5px 0;color:var(--mute);font-size:15px}
.sums .grand{border-top:1px dashed #cdb6d8;margin-top:8px;padding-top:12px;color:var(--purple);font-weight:800;font-size:20px;align-items:baseline}
.sums .grand span:last-child{font-family:"Krona One",sans-serif;font-size:19px;color:var(--terra);font-weight:400}
.paid{margin-top:16px;color:var(--mute);font-size:14px}
.verify{display:flex;gap:22px;align-items:center;margin-top:28px;padding:20px;border:2px dashed #d8c5e0;border-radius:18px;background:#fff}
#qr{flex:0 0 auto;width:132px;height:132px;padding:8px;background:#fff;border-radius:14px;box-shadow:0 0 0 1px var(--line)}
#qr svg{width:116px;height:116px;display:block}
.vtxt{font-family:"Krona One",sans-serif;color:var(--purple);font-size:15px;margin-bottom:6px}
.vtxt+small{color:var(--mute);font-size:14px}
.foot{margin-top:22px;text-align:center;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
@media (max-width:600px){
 body{padding:0;background:var(--paper)}
 .card{border-radius:0;box-shadow:none;max-width:none}
 .card::before,.card::after{display:none}
 .head{padding:24px 20px 20px}
 .stamp{position:static;transform:none;display:inline-block;margin-top:14px}
 .body{padding:20px 18px}
 .num{font-size:24px}
 .grid{grid-template-columns:1fr;gap:16px}
 thead{display:none}
 table,tbody,tr,td{display:block;width:100%}
 tr{border-bottom:1px solid var(--line);padding:14px 0}
 td{border:0;padding:3px 0;font-size:15px}
 td.r{text-align:left;white-space:normal}
 td[data-l]{display:flex;justify-content:space-between;align-items:center}
 td[data-l]::before{content:attr(data-l);color:var(--plum);font-size:11px;text-transform:uppercase;letter-spacing:.12em;font-weight:800}
 .sums{max-width:none;margin:16px 0 0}
 .verify{flex-direction:column;text-align:center;padding:18px}
}
@media print{body{background:#fff;padding:0}.card{box-shadow:none;border-radius:0}.head,.sums{-webkit-print-color-adjust:exact;print-color-adjust:exact}.card::before,.card::after{display:none}}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt #${o.id}</title><style>${css}</style></head><body>
<div class="card">
<div class="head"><p class="brand">${esc(shop)}</p><div class="kicker">Official receipt</div><div class="stamp"><b>Verified</b>Genuine</div></div>
<div class="body">
<div class="top"><div class="num"><small>Order</small>#${o.id}</div><span class="status">${esc(o.status)}</span></div>
<div class="grid">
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
<div class="paid">Paid by: ${esc(o.pay)}</div>
<div class="verify"><div id="qr"></div><div><div class="vtxt">Scan to verify</div><small>This QR code checks that the receipt is genuine. It shows no personal details.</small></div></div>
<div class="foot">Thank you for supporting Likha</div>
</div>
</div>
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
