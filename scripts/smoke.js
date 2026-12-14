#!/usr/bin/env node
/* Smoke test: starts the real server and calls the main routes.
   Needs a Postgres database and installed packages (npm install).
   Run: DATABASE_URL=postgres://... npm run smoke
   It reads data and never places orders (it does count one page view). Use a test database. */
const { spawn } = require("child_process");
const path = require("path");

if (!process.env.DATABASE_URL) {
  console.log("SKIP: set DATABASE_URL to a TEST database to run the smoke test.");
  process.exit(0);
}

const port = 4100 + Math.floor(Math.random() * 500);
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
  env: { ...process.env, PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"]
});
let log = "";
server.stdout.on("data", d => (log += d));
server.stderr.on("data", d => (log += d));

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok, detail });

async function get(p, opts) {
  const r = await fetch(base + p, opts);
  const text = await r.text();
  return { status: r.status, type: r.headers.get("content-type") || "", text };
}

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try { if ((await get("/healthz")).status === 200) return true; } catch (e) {}
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

(async () => {
  let code = 1;
  try {
    if (!(await waitUp())) throw new Error("server did not start:\n" + log.slice(-600));

    const h = await get("/healthz");
    check("health check answers", h.status === 200);

    const v = await get("/api/version");
    check("version route", v.status === 200 && v.text.includes("version"));

    const t = await get("/css/theme.css");
    check("theme colors from config", t.status === 200 && t.text.includes("--terra"));

    const b = await get("/api/bootstrap");
    let boot = null;
    try { boot = JSON.parse(b.text); } catch (e) {}
    check("shop data loads", b.status === 200 && boot && boot.set && boot.set.name, b.status);
    check("delivery area has towns", boot && boot.area && boot.area.towns && boot.area.towns.length > 0);
    check("products list is an array", boot && Array.isArray(boot.prods));

    const short = await get("/api/address/parse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "ab" }) });
    check("address reader rejects very short text", short.status === 400);

    const typed = await get("/api/address/parse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "pakyas victoria oriental mindoro" }) });
    let addr = null;
    try { addr = JSON.parse(typed.text); } catch (e) {}
    check("address reader answers with the expected fields", typed.status === 200 && addr && "barangay" in addr && "municipality" in addr && "postal_code" in addr && !("street" in addr), typed.status);

    const bad = await get("/api/receipt/check?t=not-a-real-receipt");
    check("receipt check refuses a fake receipt", bad.status === 404 && bad.text.includes("could not be verified"));

    const noAuth = await get("/api/orders");
    check("orders need sign-in", noAuth.status === 401 || noAuth.status === 403, noAuth.status);

    const adm = await get("/api/admin/export");
    check("admin export needs sign-in", adm.status === 401 || adm.status === 403, adm.status);
    code = 0;
  } catch (e) {
    results.push({ name: "smoke test ran", ok: false, detail: e.message });
  } finally {
    server.kill();
    for (const r of results) console.log((r.ok ? "PASS  " : "FAIL  ") + r.name + (r.ok || !r.detail ? "" : "  (" + r.detail + ")"));
    const failed = results.filter(r => !r.ok).length;
    console.log(failed ? "\n" + failed + " check(s) failed" : "\nAll smoke checks passed");
    process.exit(failed ? 1 : code);
  }
})();
