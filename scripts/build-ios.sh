#!/usr/bin/env bash
# Builds the iPhone app's pages and copies them into the Xcode project.
#
# Like the GitHub Pages preview, the pages are a static export with the
# server-only parts (middleware, API routes, the sign-out route) set aside.
# Unlike it, sign-in stays on: the Supabase keys are kept, and the app sends
# sync, price and account requests to the hosted server at API_BASE.
#
# Usage: API_BASE=https://your-app.vercel.app scripts/build-ios.sh
# Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
# NEXT_PUBLIC_DATA_BACKEND from the environment or .env.local, as usual.
# Set SKIP_CAP_SYNC=1 to only build out/ (CI does, since it has no Xcode).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${API_BASE:-}" ]; then
  echo "Set API_BASE to the hosted server, e.g. API_BASE=https://your-app.vercel.app" >&2
  exit 1
fi

SERVER_ONLY=(src/middleware.ts src/app/api src/app/auth)
STASH=".ios-stash"

restore() {
  for p in "${SERVER_ONLY[@]}"; do
    if [ -e "$STASH/$p" ]; then
      mkdir -p "$(dirname "$p")"
      mv "$STASH/$p" "$p"
    fi
  done
  rm -rf "$STASH"
}
trap restore EXIT

for p in "${SERVER_ONLY[@]}"; do
  if [ -e "$p" ]; then
    mkdir -p "$STASH/$(dirname "$p")"
    mv "$p" "$STASH/$p"
  fi
done

# Server secrets never go into the app.
env -u DYNAMODB_TABLE -u AWS_ACCESS_KEY_ID -u AWS_SECRET_ACCESS_KEY \
  -u SUPABASE_SERVICE_ROLE_KEY -u POKEMONTCG_API_KEY \
  NEXT_PUBLIC_NATIVE_APP=true \
  NEXT_PUBLIC_API_BASE="$API_BASE" \
  npx next build

if [ -z "${SKIP_CAP_SYNC:-}" ]; then
  npx cap sync ios
fi
