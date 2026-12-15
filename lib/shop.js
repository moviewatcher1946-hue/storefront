/* the shop's own data: delivery area, town fees, site settings, and cached Philippine location lists */
const { db } = require("./db");
const { bad, str, num, IMG } = require("./helpers");

/* admin settings: whitelist the keys the storefront uses and check every value, so nothing unchecked reaches the shop page */
const HEXC = /^#[0-9a-f]{6}$/i;
const TEXT = { name: 80, tagline: 120, headline: 160, footer: 300, terms: 20000, privacy: 20000, supportPhone: 40, supportEmail: 120, supportHours: 120, bannerText: 200 };
const plainObj = (o, n) => { const out = {}; if (!o || typeof o != "object" || Array.isArray(o)) return out;
  for (const [k, v] of Object.entries(o).slice(0, 20)) { const key = str(k, 40); if (!key) continue; if (typeof v == "number") out[key] = num(v); else if (typeof v == "string") out[key] = str(v, n); } return out; };

/* Philippine locations from the official PSGC list, cached in memory */
const GEO = new Map();
function geo(p) {
  if (!GEO.has(p)) {
    if (GEO.size >= 500) GEO.clear(); /* bounded: random codes from visitors can not grow memory forever */
    const pr = fetch("https://psgc.gitlab.io/api" + p, { signal: AbortSignal.timeout(8000) })
      .then(r => { if (!r.ok) throw new Error("PSGC " + r.status); return r.json(); })
      .catch(() => { GEO.delete(p); throw bad("Location list unavailable, try again shortly", 502); });
    GEO.set(p, pr);
  }
  return GEO.get(p);
}
const pick = list => (list || []).map(x => ({ code: x.code, name: x.regionName || x.name }));

/* Delivery area: Oriental Mindoro (MIMAROPA). The delivery fee is set per municipality in the admin (settings.townFees).
   Nothing here needs the PSGC website, so checkout keeps working when it is slow or down.
   lat/lng are approximate town centres, only used for the map's "nearest town" hint. */
/* the shop identity and delivery area, from config/shop.json (see AGENTS.md) */
const CONFIG = require("../config/shop.json");
const AREA = CONFIG.delivery;
/* "City of Calapan", "Calapan City" and "calapan" are the same town */
const normTown = x => String(x || "").toLowerCase().replace(/\(.*?\)|\bcity of\b|\bmunicipality of\b|\bcity\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const townOf = x => AREA.towns.find(t => normTown(t.name) === normTown(x));
const coord = v => /^-?\d{1,3}(\.\d{1,7})?$/.test(String(v || "")) ? String(v) : "";

/* banner: every field is optional and validated. Colors must be hex, links must be https or a path on this site. */
const COLOR6 = /^#[0-9a-fA-F]{6}$/;
const dateOrEmpty = v => { const t = Date.parse(v); return t > 0 ? new Date(t).toISOString() : ""; };
function cleanBanner(x) {
  x = x && typeof x == "object" ? x : {};
  const link = v => { const u = str(v, 300); return /^(https:\/\/|\/(?!\/))/.test(u) ? u : ""; };
  return {
    on: !!x.on,
    text: str(x.text, 200),
    icon: str(x.icon, 4),
    linkText: str(x.linkText, 40),
    linkUrl: link(x.linkUrl),
    bg: COLOR6.test(x.bg) ? x.bg : "#530C6C",
    fg: COLOR6.test(x.fg) ? x.fg : "#FFFFFF",
    style: ["solid", "gradient", "outline"].includes(x.style) ? x.style : "solid",
    position: ["bottom", "products"].includes(x.position) ? x.position : "top",
    align: x.align === "left" ? "left" : "center",
    display: x.display === "bar" ? "bar" : "card",
    title: str(x.title, 80),
    dismissible: x.dismissible !== false,
    startsAt: dateOrEmpty(x.startsAt),
    endsAt: dateOrEmpty(x.endsAt)
  };
}

function cleanSettings(b) {
  const out = {};
  /* the announcement has its own key, "notice". Older saves kept it under "banner" as an object, so read that too. */
  const nb = b.notice && typeof b.notice == "object" ? b.notice : (b.banner && typeof b.banner == "object" ? b.banner : null);
  if (nb) out.notice = cleanBanner(nb);
  if (typeof b.banner == "string") out.banner = b.banner ? IMG(b.banner, "Image") : ""; /* the homepage banner picture */
  for (const [k, n] of Object.entries(TEXT)) if (b[k] != null) out[k] = str(b[k], n);
  for (const k of ["logo", "logoWide", "logoClear"]) if (b[k]) out[k] = IMG(b[k], "Image");
  if (Array.isArray(b.promos)) out.promos = b.promos.slice(0, 3).map(p => { const x = p && typeof p == "object" ? p : {}; return { t: str(x.t, 80), s: str(x.s, 160), img: x.img ? IMG(x.img, "Tile image") : "" }; });
  if (b.pickup && typeof b.pickup == "object") out.pickup = plainObj(b.pickup, 300);
  if (b.col && typeof b.col == "object" && !Array.isArray(b.col)) { out.col = {}; for (const [k, v] of Object.entries(b.col).slice(0, 10)) if (/^--[a-z-]{1,30}$/.test(k) && HEXC.test(String(v))) out.col[k] = v; }
  if (b.townFees && typeof b.townFees == "object" && !Array.isArray(b.townFees)) { out.townFees = {}; for (const [t, f] of Object.entries(b.townFees).slice(0, 40)) { const tw = townOf(t); if (tw) out.townFees[tw.name] = num(f); } }
  if (b.defaultFee != null) out.defaultFee = num(b.defaultFee);
  /* front page layout: where the admin dragged each part or section (pixels from its normal place) */
  if (b.heroLay && typeof b.heroLay == "object" && !Array.isArray(b.heroLay)) {
    out.heroLay = {};
    for (const k of ["hc", "bn", "ti0", "ti1", "ti2", "t0", "t1", "t2", "side", "notice", "bl-sale", "bl-picks", "bl-deals", "bl-all"]) {
      const p = b.heroLay[k];
      if (!p || typeof p != "object") continue;
      const x = Math.round(Number(p.x)), y = Math.round(Number(p.y));
      if (Number.isFinite(x) && Number.isFinite(y)) out.heroLay[k] = { x: Math.max(-600, Math.min(600, x)), y: Math.max(-400, Math.min(400, y)) };
    }
  }
  out.bannerOn = !!b.bannerOn; /* the store banner switch */
  out.mapFull = !!b.mapFull; /* false = map limited to Oriental Mindoro */
  return out;
}
/* shop settings: the saved values, with the config file filling anything not set yet */
const SITE_DEFAULTS = () => ({ name: CONFIG.name, operator: CONFIG.operator, contactEmail: CONFIG.contactEmail, currencySymbol: CONFIG.currencySymbol, col: CONFIG.colors });
const site = async () => ({ ...SITE_DEFAULTS(), ...((await db.query("select v from settings where k='site'")).rows[0]?.v || {}) });

/* official barangay names of one delivery municipality (PSGC, cached). Returns [] if the list can not be reached. */
async function barangaysOf(townName) {
  try {
    const reg = (await geo("/regions/")).find(r => /mimaropa/i.test(r.name));
    const prv = reg && (await geo("/regions/" + reg.code + "/provinces/")).find(p => /oriental mindoro/i.test(p.name));
    const city = prv && (await geo("/provinces/" + prv.code + "/cities-municipalities/")).find(c => normTown(c.name) === normTown(townName));
    return city ? (await geo("/cities-municipalities/" + city.code + "/barangays/")).map(b => b.name) : [];
  } catch (e) { return []; }
}

module.exports = { CONFIG, AREA, normTown, townOf, coord, GEO, geo, pick, site, cleanSettings, HEXC, TEXT, plainObj, barangaysOf };
