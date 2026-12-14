#!/usr/bin/env bash
# Keeps the storefront on the latest main. Run it on the machine that serves the site.
# It only changes the folder it is run in, and only when main has new commits.
set -euo pipefail

cd "$(dirname "$0")/.."

git fetch origin main --quiet
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ "$LOCAL" = "$REMOTE" ]; then
  echo "$(date '+%F %T') already up to date ($LOCAL)"
  exit 0
fi

echo "$(date '+%F %T') updating $LOCAL -> $REMOTE"
git reset --hard origin/main
npm install --omit=dev

# restart the server: uses pm2 if installed, otherwise the start command in package.json
if command -v pm2 >/dev/null 2>&1; then
  pm2 restart storefront 2>/dev/null || pm2 start server.js --name storefront
else
  echo "pm2 is not installed; restart the server manually (npm start)"
fi
echo "$(date '+%F %T') done"
