/* timed or stock-limited sale. The server owns the clock and the stock count, and nothing runs on a timer:
   state is worked out from stored values on each request, so no timers can leak or stack up.
   A sale targets whole products (vid "") or single variations (vid = the variation id).
   It ends when its timer runs out (unless it repeats) or when its units sell out.
   endAction "base": the price goes back to normal. "soldout": the targeted products or variations are set to out of stock, once. */
const { db } = require("./db");

async function readSale(c, lock) {
  return (c || db).query("select v from settings where k='sale'" + (lock ? " for update" : "")).then(r => r.rows[0]?.v || null);
}

/* products saved by the earlier version only have productIds: they cover every variation */
function targetsOf(s) {
  if (Array.isArray(s.targets) && s.targets.length) return s.targets;
  return (Array.isArray(s.productIds) ? s.productIds : []).map(id => ({ id, vid: "" }));
}

function ended(s, now = Date.now()) {
  if (!s || !s.on) return true;
  if (s.stockLimit > 0 && (s.soldCount || 0) >= s.stockLimit) return true;
  return now >= Date.parse(s.endsAt) && s.atZero !== "repeat";
}

/* the live sale or null. "repeat" rolls the window forward by whole lengths, so it needs no timer. */
function saleNow(s, now = Date.now()) {
  if (!s || !s.on || !s.endsAt) return null;
  let end = Date.parse(s.endsAt);
  if (!(end > 0)) return null;
  const dur = (+s.durationMin || 0) * 60000;
  if (now >= end) {
    if (s.atZero !== "repeat" || !(dur > 0)) return null;
    end += (Math.floor((now - end) / dur) + 1) * dur;
  }
  if (s.stockLimit > 0 && (s.soldCount || 0) >= s.stockLimit) return null;
  const targets = targetsOf(s);
  return {
    label: s.label || "", pct: +s.percentOff || 0, percentOff: +s.percentOff || 0, targets, ids: targets.map(t => t.id),
    endsAt: new Date(end).toISOString(), stockLimit: +s.stockLimit || 0,
    left: s.stockLimit > 0 ? Math.max(0, s.stockLimit - (s.soldCount || 0)) : null,
    endAction: s.endAction === "soldout" ? "soldout" : "base"
  };
}

/* does a cart line (product id, variation id) get the sale? A target with no variation covers every variation of that product. */
function saleHits(sale, id, vid) {
  return !!sale && sale.targets.some(t => t.id === id && (!t.vid || t.vid === vid));
}

/* once a sale has ended and its end action is "soldout", set the targeted stock to zero. Runs once (settled flag). */
async function settle(c) {
  const q = c || db, s = await readSale(q, true);
  if (!s || s.settled || s.endAction !== "soldout" || !ended(s)) return;
  for (const t of targetsOf(s)) {
    if (!t.vid) { await q.query("update products set stock=0 where id=$1", [t.id]); continue; }
    const p = (await q.query("select variations from products where id=$1", [t.id])).rows[0];
    if (!p) continue;
    const vs = (Array.isArray(p.variations) ? p.variations : []).map(v => v.id === t.vid ? { ...v, stockCount: 0 } : v);
    await q.query("update products set variations=$2 where id=$1", [t.id, JSON.stringify(vs)]);
  }
  await q.query("update settings set v=$1 where k='sale'", [JSON.stringify({ ...s, settled: true })]);
}

module.exports = { readSale, saleNow, saleHits, settle, ended, targetsOf };
