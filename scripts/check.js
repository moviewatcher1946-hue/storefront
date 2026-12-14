#!/usr/bin/env node
/* Quick health check, no network or database needed.
   1. Syntax-checks every server and browser file.
   2. Loads all browser scripts in order in a sandbox, the way the page does, and reports any error thrown at load time.
   Run: npm run check */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
let failed = 0;

const serverFiles = ["server.js", ...fs.readdirSync(path.join(root, "lib")).map(f => "lib/" + f), ...fs.readdirSync(path.join(root, "routes")).map(f => "routes/" + f)]
  .filter(f => f.endsWith(".js"));
const jsDir = path.join(root, "public/js");
const browserFiles = fs.readdirSync(jsDir).filter(f => /^\d+\.js$/.test(f)).sort();

for (const f of [...serverFiles, ...browserFiles.map(f => "public/js/" + f)]) {
  try { execFileSync(process.execPath, ["--check", path.join(root, f)], { stdio: "pipe" }); }
  catch (e) { failed++; console.log("SYNTAX  " + f + "\n" + String(e.stderr || e.message).slice(0, 300)); }
}
console.log("syntax: " + (serverFiles.length + browserFiles.length) + " files checked");

/* load the browser scripts together, in page order, with minimal browser stand-ins */
const noop = () => {};
const el = () => new Proxy(function () {}, {
  get: (t, k) => (k === "style" ? {} : k === "classList" ? { add: noop, remove: noop, toggle: noop, contains: () => false }
    : k === "dataset" ? {} : k === "querySelectorAll" ? () => [] : k === "value" || k === "textContent" || k === "innerHTML" ? "" : el()),
  set: () => true, apply: () => el()
});
const sandbox = {
  console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: noop, addEventListener: noop, removeEventListener: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: "", href: "", pathname: "/" },
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, sessionStorage: { getItem: () => null, setItem: noop },
  navigator: {}, fetch: () => new Promise(noop), Image: function () {}, URL, requestAnimationFrame: noop, history: {},
  IntersectionObserver: function () { return { observe: noop, disconnect: noop }; },
  document: { getElementById: () => el(), querySelector: () => el(), querySelectorAll: () => [], createElement: () => el(), body: el(), documentElement: el(), addEventListener: noop, hidden: false }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of browserFiles) {
  try { vm.runInContext(fs.readFileSync(path.join(jsDir, f), "utf8"), sandbox, { filename: f }); }
  catch (e) { failed++; console.log("LOAD    public/js/" + f + ": " + String(e.message).slice(0, 200)); }
}
console.log("browser load: " + browserFiles.length + " scripts loaded together");

/* the shop config must be complete, and no shop name may be typed into the code outside the config */
try {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "config/shop.json"), "utf8"));
  for (const k of ["name", "operator", "contactEmail", "currencySymbol", "colors", "delivery"]) if (!cfg[k]) throw new Error("missing \"" + k + "\"");
  if (!Array.isArray(cfg.delivery.towns) || !cfg.delivery.towns.length) throw new Error("delivery.towns is empty");
  for (const t of cfg.delivery.towns) if (!t.name || typeof t.lat !== "number" || typeof t.lng !== "number") throw new Error("bad town entry: " + JSON.stringify(t));
  console.log("config: config/shop.json complete (" + cfg.delivery.towns.length + " delivery towns)");
} catch (e) { failed++; console.log("CONFIG  config/shop.json: " + e.message); }
const shopName = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, "config/shop.json"), "utf8")).name; } catch (e) { return ""; } })();
if (shopName) {
  const hits = [];
  const scan = (dir) => { for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (f === "node_modules" || f === ".git" || f === "config" || f === "AGENTS.md" || f === "check.js") continue;
    if (fs.statSync(p).isDirectory()) scan(p);
    else if (/\.(js|html|css|md)$/.test(f) && fs.readFileSync(p, "utf8").toLowerCase().includes("likha")) hits.push(path.relative(root, p));
  } };
  scan(root);
  if (hits.length) { failed++; console.log("NAME    hard-coded shop name found in: " + hits.join(", ") + " (move it to config/shop.json)"); }
}

console.log(failed ? "\nFAILED: " + failed + " problem(s)" : "\nOK");
process.exit(failed ? 1 : 0);
