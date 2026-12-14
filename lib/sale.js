/* timed sale: the server owns the clock. Nothing runs on a timer here: the end time is a stored timestamp,
   and whether the sale is on is worked out from it on each request, so no timers can leak or stack up. */
const { db } = require("./db");

async function readSale() { return (await db.query("select v from settings where k='sale'")).rows[0]?.v || null; }

/* returns the live sale or null. "repeat" rolls the window forward by whole lengths, so it keeps going without a timer. */
function saleNow(s, now = Date.now()) {
  if (!s || !s.on || !s.endsAt) return null;
  if (s.startsAt && now < Date.parse(s.startsAt)) return null; /* scheduled: not started yet */
  let end = Date.parse(s.endsAt);
  if (!(end > 0)) return null;
  const dur = (+s.durationMin || 0) * 60000;
  if (now >= end) {
    if (s.atZero !== "repeat" || !(dur > 0)) return null;
    end += (Math.floor((now - end) / dur) + 1) * dur;
  }
  return {
    label: s.label || "", pct: +s.percentOff || 0, percentOff: +s.percentOff || 0,
    ids: Array.isArray(s.productIds) ? s.productIds : [], endsAt: new Date(end).toISOString(),
    message: s.message || "", badge: s.badge || "", color: s.color || "", countdownLabel: s.countdownLabel || "", showCountdown: s.showCountdown !== false
  };
}
module.exports = { readSale, saleNow };
