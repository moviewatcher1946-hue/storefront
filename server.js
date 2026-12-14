/* entry point: sets up Express, mounts the route modules, serves the storefront files, and starts the server.
   The logic lives in lib/ (shared helpers, sign-in, delivery area, data shapes) and routes/ (one file per area). */
const express = require("express"), path = require("path");
let compression = null; try { compression = require("compression"); } catch {}
const { lim } = require("./lib/helpers");
const { init } = require("./lib/schema");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((q, s, n) => { s.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin" }); n(); });
if (compression) app.use(compression());
const smallJson = express.json({ limit: "12mb" });
app.use((q, s, n) => q.path === "/api/admin/restore" ? n() : smallJson(q, s, n)); /* the restore route reads its own, larger body, after the admin check */

/* order matters: image routes sit before the rate limiter */
app.use(require("./routes/images"));
app.use("/api", lim(300));
app.use(require("./routes/public"));
app.use(require("./routes/auth"));
app.use(require("./routes/admin"));
app.use(require("./routes/orders"));
app.use(require("./routes/support"));
app.use(require("./routes/address"));
app.use(require("./routes/receipt"));

/* the page and the service worker always revalidate; logos and icons are cached for a day and refreshed in the background after that */
app.use(express.static(path.join(__dirname, "public"), { setHeaders: (r, p) => {
  const sw = /[\\/]sw\.js$/.test(p);
  /* scripts, styles, the page and the service worker are checked again on every visit (a 304 when unchanged), so a deploy shows up at once */
  const live = sw || /\.(html|js|css)$/.test(p);
  r.setHeader("Cache-Control", live ? "no-cache" : "public, max-age=86400, stale-while-revalidate=604800");
  if (/\.html$/.test(p)) r.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.gstatic.com https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://nominatim.openstreetmap.org https://accounts.google.com; frame-src https://accounts.google.com; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  if (sw) r.setHeader("Service-Worker-Allowed", "/");
} }));
app.use((e, q, s, n) => { if (!e.status) console.error(e); s.status(e.status || 500).json({ error: e.status ? e.message : "Server error" }); });

init().then(() => app.listen(process.env.PORT || 3000, () => console.log("storefront up"))).catch(e => { console.error(e); process.exit(1); });
