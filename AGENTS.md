# Storefront: guide for Claude, editors and coders

This is the Likha: Youth Craft shop. Read this before you change anything.
It explains how the project is put together, the rules that keep it working, and how to add a feature without breaking the others.

## 1. What this is

- A small Node.js (Express) server plus a browser app made of plain script files. There is no bundler, no framework and no build step.
- PostgreSQL stores everything. The browser talks to the server through `/api/...` routes.
- Hosted on Render (see `render.yaml`). The Blueprint's build command is `npm install`. `package.json` also has a no-op `build` script so a dashboard build command of `npm install && npm run build` still passes.

## 2. Running and checking

| Command | What it does |
|---|---|
| `npm install` | Installs express, pg and compression |
| `npm start` | Starts the server (`node server.js`) |
| `npm run check` | Syntax-checks every file, loads all browser scripts together, validates `config/shop.json`, and fails if the shop name is typed into the code. Needs no database or network. Run it after every change. |
| `DATABASE_URL=<test db> npm run smoke` | Starts the real server and checks the main routes: health, version, theme, shop data, the address reader, receipts and sign-in protection. Use a test database, never the live one. |
| `npm test` | Runs `check`, then `smoke` (smoke skips itself if no `DATABASE_URL` is set). |

Required environment variables (set them in Render or in your shell):

| Name | Needed for |
|---|---|
| `DATABASE_URL` | Postgres connection (required) |
| `SESSION_SECRET` | Signing sessions (Render can generate it) |
| `GOOGLE_CLIENT_ID` | Google sign-in |
| `ADMIN_EMAILS` | Comma-separated emails that get the admin role |
| `GROQ_API_KEY` | The address reader and Lumix assistant. Optional: without it the reader still matches the typed text to the list, but the AI parts are off. |
| `GROQ_MODEL` | Optional model name. Default in `lib/config.js`. |
| `PORT` | Optional, set by the host |

Database tables are created on startup by `lib/schema.js`. Add new columns there with `alter table ... add column if not exists`, never by editing old `create table` statements.

## 3. Shop configuration (start here for a new shop)

All shop identity lives in **`config/shop.json`**:

- `name`, `operator`, `contactEmail`, `currencySymbol`: the shop's name and the details used in the legal pages and the receipt.
- `colors`: the theme variables (served as `/css/theme.css`, loaded after `01.css`). Admins can change colors and the name at runtime in Settings; the file is the starting point.
- `delivery`: the region, province, map bounds and the list of delivery towns with coordinates. The address reader, the delivery fees and the map all read from this.

Nothing else should contain the shop's name. `npm run check` fails if it finds the name in the code. The payment methods and order statuses are fixed in `lib/config.js` (`PAY`, `ST`) and need code changes to alter.

## 4. Map of the project

```
server.js            Express setup, security headers (CSP), route mounting
lib/
  config.js          env vars, payment methods, order status lists
  db.js              Postgres pool
  schema.js          table creation and column additions (runs on startup)
  auth.js            sign-in checks: need(), admin-only checks
  helpers.js         bad() (errors), wrap() (async route errors), lim() (rate limits), str(), num(), int(), and the order and product helpers
  shop.js            site settings (cleanSettings), delivery area (AREA), PSGC location lookups, barangaysOf()
  sale.js            limited-sale state, computed on the server
  receipt.js         receipt signing and verification
  mappers.js         turns database rows into the shapes the browser expects
routes/
  public.js          shop data (/api/bootstrap), products, geo lists, /api/time, /api/version
  auth.js            Google sign-in
  orders.js          place, list and cancel orders (includes the church and event pickup places)
  admin.js           products, orders, settings, sale start/stop, backup export and restore, support inbox, the Lumix assistant (/api/admin/ai)
  address.js         /api/address/parse: the location reader (matches typed text to the delivery list)
  receipt.js         receipt page, QR verification page
  support.js         customer support requests and the support chat (/api/support/chat)
  images.js          product photos served from the database
public/
  index.html         the page shell. It lists every script and stylesheet, in order.
  js/01.js … 22.js   the browser app, split by topic. Load order matters (see section 5).
  css/01.css … 18.css  the styles, in load order. Later files win.
  sw.js              service worker (only clears old caches)
config/
  shop.json          shop name, operator, contact, colors, delivery towns. Edit this for a new shop.
scripts/
  check.js           npm run check
  smoke.js           npm run smoke (needs a test database)
  update.sh          keeps a server on the latest main branch
types.d.ts           documentation of the data shapes (not imported by anything)
```

Browser script topics (roughly, from the file contents):

| File | Topic |
|---|---|
| 01 | Shared state (`P` = customer data, `V` = shop data, `AD` = admin view state, `FA` = address reader state), startup |
| 02 | Location lists, the address reader's browser side, the header and footer |
| 03 | Routing (`go()`), role checks, pin hint text, sign-in |
| 04 | Checkout delivery form: location box, directions, manual fields, GPS button |
| 05 | The delivery map (Leaflet), pin placement, the "use my current location" lookup |
| 06 | Product cards and the home lists, sale price on cards |
| 07 | Announcement card or bar, home page sections, the sale section, the product detail page |
| 08 | The customer's orders page and receipt button |
| 09 | Cart, pricing (`unit()`, `saleOf()`), cart totals, pickup place choice |
| 10 | Saving settings (with flush on page leave), checkout submit, backup download and restore |
| 11 | Admin shell: tabs, order cards |
| 12 | Admin order list and product list |
| 13 | Admin product editor (photos, sizes, size prices, variations) |
| 14 | Admin "Look & banner" settings and the announcement form |
| 15 | Lumix panel (customer inbox, admin chat) and the admin support contact |
| 16 | Lumix greeting and chat helpers |
| 17 | Support pages for customers (Lumix chat first) |
| 18 | Admin settings: Delivery and pickup places, Limited sale, Backup, and the pickup places list |
| 19 | Location and policy pages |
| 20 | `draw()`, the render loop, the keyboard chat mode. Calls `mountMap()` after each draw. |
| 21 | Startup, hash changes, live updates every 20 seconds |
| 22 | Limited-sale banner and countdown, clock offset |

## 5. Rules that keep it working

0. **Shop identity comes from config.** Never type the shop's name, operator, email, colors or town list into code. Read them from `CONFIG` (server) or `V.set` (browser). Legal pages use the `{{OPERATOR}}` and `{{EMAIL}}` placeholders, filled from settings.
1. **Load order is the contract.** The browser files are plain scripts that share one global scope. A file may use anything defined in an earlier file. If you add a file, add its `<script>` tag to `public/index.html` in the right place and keep the number order. `npm run check` will catch a file that loads too early.
2. **Stylesheets cascade.** Later files override earlier ones. Put overrides in the highest-numbered file (currently `18.css`), with a comment that says what they override. Do not fight old rules with more specific selectors in a random file.
3. **The server decides money and eligibility.** Prices, sale discounts, delivery fees, sale timing and stock are computed on the server. The browser mirrors the same math for display only (`unit()` in `09.js` must match `lib/sale.js` and the checkout route). If they disagree, the server wins.
4. **Validate everything on the server.** Every route checks its input (`str()`, `num()`, `int()`, `bad()`). Never trust the body, the URL or the browser's state.
5. **Escape all user text.** Use `esc()` in browser template strings and the equivalent in server HTML. Names, notes, addresses and product text are user input.
6. **Content Security Policy.** `server.js` sets the page policy and `routes/receipt.js` sets the receipt policy. A new external script, font or image host must be added to the right one, or it fails silently. Current allowed hosts: cdnjs (scripts), Google Fonts (styles and fonts), OpenStreetMap tiles (images), Google sign-in, and Nominatim (the map's address lookup).
7. **Receipts keep the prices they were sold at.** An order stores its own item descriptions and prices. Do not re-price old orders when a product changes.
8. **Delivery needs a location, a pin and directions.** Checkout requires a municipality, a barangay, a map pin inside the delivery area (`AREA` in `lib/shop.js`), and the specific directions. There is no street field.
9. **Barangays come from the official list.** `barangaysOf()` loads the PSGC list for the chosen municipality. The reader returns only names from that list, so a barangay can never belong to the wrong municipality.
10. **Only the owner or an admin can see an order or receipt.** Check `need()` and the owner or admin condition on every order route.
11. **Restore merges, never deletes.** The backup restore adds or updates rows by id in one transaction. Keep it that way.
12. **One key, one meaning.** A settings key must hold one kind of value. The homepage picture is `banner` (an image). The announcement is `announce` (an object). Mixing them made saves fail silently, so check the key name before adding a setting.

## 6. How to add a feature

Follow these steps. Most earlier problems came from skipping step 4 or 5.

1. **Decide where the data lives.** A setting that is one value goes in `settings` (a JSON row, like `site` and `sale`). A list of things goes in its own table, added in `lib/schema.js`.
2. **Write the server part first.** Add a route in the right `routes/` file. Use `need()` for signed-in users and `need(1)` for admins. Validate the input. Add the field to `lib/mappers.js` if the browser needs it. Add it to the backup export in `routes/admin.js` if it should survive a restore.
3. **Write the browser part in the right topic file.** Put the visible control in the template string that draws that screen. Put its behavior in a function next to it.
4. **Prove the control is drawn.** This is the step that was missed before. Search for the control's id or class in the files that draw the screen, and for the function that calls it. A function that nothing calls is not a feature. Then check that the screen that should show the control actually calls the function that draws it.
5. **Style it, last.** Add overrides to `18.css` if the existing styles don't fit.
6. **Run `npm run check`.** It must print OK.
7. **Test in a browser.** Deploy to a staging copy or a second Render service. Open the page, do the task as a customer and as an admin, and check the browser console for errors. Only then call it done.
8. **Update this guide** if you added a file, a rule, an environment variable or a route group.

Do not call a feature done because its functions exist. Done means: the control is on the screen, it calls the server, the server saves it, and it shows the result.

## 7. Admin map

Admin sign-in is by email (`ADMIN_EMAILS`). The admin panel has four tabs, defined in `TABS` in `public/js/11.js`:

- **Orders:** the order list with status buttons (`STEPS` in `public/js/01.js`, button labels `STEP_BTN` in `public/js/11.js`). The server's own status list is `ST` in `lib/config.js`; keep the two in step.
- **Products:** the product list and editor (`13.js`).
- **Shop settings:** four sub-tabs (`18.js`): Look & banner (name, colors, logos, the announcement, tiles, terms), Delivery (fees, pickup place, church and event pickup places), Sales (limited sale), and Backup & restore.
- **Lumix:** the complaints and problems inbox at the top, then the Lumix chat (`15.js`). There is no separate Messages tab.

Admin helper text (grey lines under headings and fields) is hidden by `.adm .hint` and `.adm .fld small` in `18.css`. Admins can restore a backup from Shop settings, then Backup & restore. Export always includes the sale and site settings.

## 8. Known decisions and limits

- **No build step.** The browser files are served as they are. This is deliberate. Do not add a bundler without a reason.
- **The map needs Leaflet from cdnjs.** If it can't load, customers see "The map couldn't load" and cannot pin, so delivery cannot be placed. Test the map on the real host after any CSP change.
- **Banner and sale are configured in Settings.** The announcement (`announce`) has a title and text, an icon, a button, colors, a style (solid, gradient, outline), a display of card or thin bar, a position (top, bottom between the homepage tiles and the sale, or a fixed bottom bar), a show-from and hide-after schedule, and a Dismiss option. Dismiss hides it until the page is reloaded. Links are limited to https or a path on this site. The sale has its own bar message, badge, color, countdown label and optional start time. Both are validated in `cleanBanner()` (`lib/shop.js`) and `routes/admin.js`.
- **Settings save to the database.** A change is saved about half a second after the last edit, and sent right away when the page is closed or hidden. A failed save shows the server's message.
- **Live updates.** Open shop tabs check the server every 20 seconds (`public/js/21.js`) and reload their data only when something changed. The check pauses while someone is typing. A hidden tab updates when it comes back into view.
- **Limited-sale timing is computed on the server.** The browser keeps a clock offset (`V.clockOff`), re-synced every five minutes, so the countdown matches the server. Countdowns show days when the time is over a day.
- **Pickup places.** A customer on Pickup can choose the main place (with time slots) or a church or event place, which has its own date and time set in Shop settings → Delivery. Orders store the chosen place.
- **The AI is optional.** The address reader and Lumix need `GROQ_API_KEY`. The reader still works without it, by matching the typed words to the list.
- **Old orders keep their saved address.** An order placed before a change may show an old address (for example one with a street). Correct it by hand if needed.
- **Browser tests are manual.** `npm run check` and `npm run smoke` catch syntax, loading and basic route errors. Nothing checks the screens automatically, so visual changes and the full checkout still need a person to try them.
- **The smoke test needs a database.** It has not been run against a real Postgres yet; run it once on a test database after setup and fix anything it reports.
- **Pushes need checking.** Large files pushed through a text tool can pick up escaping mistakes. After a push, compare the Git blob hash of the local file (`git hash-object`) with the repo file.

## 9. Making a new shop from this template

1. Copy the folder. Edit **`config/shop.json`**: name, operator, contact email, colors and the delivery towns with their coordinates.
2. Replace the logo images `public/brand/emblem.png` and `public/brand/wide.png` (used by `routes/public.js`). Replace the payment images `public/gcash-qr.svg` and `public/cod.svg` (used by `public/js/10.js` and `public/js/20.js`) with the shop's own. `public/emblem.png`, `public/wide.png` and `lumix-logo.svg` are unused, so they can be removed.
3. Change the payment methods and order statuses in `lib/config.js` (`PAY`, `ST`) if they differ.
4. Run `npm run check`. It must print OK.
5. Set the environment variables in section 2, create the database, and deploy.
6. Run `npm run smoke` against a test database, then open `/api/version` on the live site and sign in with an email in `ADMIN_EMAILS`.
7. A new database starts empty. Add products and set the announcement and the sale in Shop settings.

Files that still need a human decision for each shop: the legal pages (the terms and privacy text in `public/js/19.js` are a starting draft, not legal advice), the payment instructions, and the Google sign-in client.

## 10. Recent changes (build 8)

- **Location and delivery:** typed location box, GPS button under the map (always visible), map pin required inside Oriental Mindoro, specific directions required, no street field, Done button in the page layout.
- **Pickup:** main pickup place with time slots, plus church and event pickup places (name, address, date and time, note) managed in Shop settings → Delivery. Orders store the chosen place.
- **Announcement:** its own settings key (`announce`), separate from the homepage picture (`banner`). Card or thin bar, positioned top, between the tiles and the sale, or fixed at the bottom. Dismiss returns after a reload.
- **Saving:** settings save to the database on a short delay and on page leave. Errors are shown on screen.
- **Live updates:** open shop tabs refresh their data every 20 seconds when something changed (`public/js/21.js`).
- **Sale:** countdown shows days, the sale bar has its own message, badge, color, countdown label and optional start time.
- **Admin:** plain labels (Shop settings, Look & banner, Delivery, Sales, Backup & restore). Grey helper text hidden. Lumix holds the complaints inbox.
- **Support:** the customer support page opens on Lumix. Its greeting is short.
- **Receipts:** private to the customer and the shop, with a QR check page that shows no personal details.
- **Fonts:** the local font rules were removed, so the Google Fonts load.
- **Build number:** `/api/version` reports build 8.
