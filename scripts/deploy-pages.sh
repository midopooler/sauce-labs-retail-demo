#!/usr/bin/env bash
# Build the web app from the branch checked out in ./app and publish it to GitHub Pages
# (gh-pages branch of the fork). Waits until the new build is live.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="midopooler/couchbase-lite-retail-demo"
SITE="https://midopooler.github.io/couchbase-lite-retail-demo/"
OUT="$(mktemp -d)"

cd "$ROOT/app/web"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"; SHA="$(git rev-parse --short HEAD)"
npx vite build --base=/couchbase-lite-retail-demo/ --outDir "$OUT/site" --emptyOutDir >/dev/null
cp "$OUT/site/index.html" "$OUT/site/404.html"; touch "$OUT/site/.nojekyll"
JS="$(grep -o 'index-[A-Za-z0-9_-]*\.js' "$OUT/site/index.html")"

cd "$OUT/site"
git init -q -b gh-pages && git add -A
git commit -q -m "Deploy $BRANCH@$SHA"
git push -q -f "https://github.com/$REPO.git" gh-pages
gh api -X POST "repos/$REPO/pages/builds" >/dev/null

echo "Deploying $BRANCH@$SHA ($JS)..."
for _ in $(seq 1 60); do
  if curl -s "$SITE?nocache=$RANDOM" | grep -q "$JS"; then echo "Live: $SITE"; exit 0; fi
  sleep 5
done
echo "Timed out waiting for Pages" >&2; exit 1
