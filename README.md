# Storefront template

A small online shop: Node.js and Express on the server, plain browser scripts, and PostgreSQL.

Start with **[AGENTS.md](AGENTS.md)**. It explains the structure, the rules and how to add a feature.

Quick start:

1. Edit `config/shop.json` (name, contact, colors, delivery towns).
2. `npm install`
3. `npm run check`: must print OK.
4. Set `DATABASE_URL` (and the other variables listed in AGENTS.md), then `npm start`.
5. `DATABASE_URL=<test db> npm run smoke`: checks the main routes.
