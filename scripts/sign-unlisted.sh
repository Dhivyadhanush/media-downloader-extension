#!/bin/sh
set -eu

if [ -z "${WEB_EXT_API_KEY:-}" ] || [ -z "${WEB_EXT_API_SECRET:-}" ]; then
  printf '%s\n' \
    "Mozilla signing credentials are missing." \
    "Create them at https://addons.mozilla.org/developers/addon/api/key/" \
    "Then export WEB_EXT_API_KEY and WEB_EXT_API_SECRET and retry."
  exit 1
fi

exec npx web-ext sign \
  --source-dir . \
  --artifacts-dir web-ext-artifacts \
  --channel unlisted \
  --ignore-files "tests" "tests/**" "scripts" "scripts/**" "node_modules/**" "dist/**" "web-ext-artifacts/**" "package.json" "package-lock.json" "README.md" "SIGNING.md" ".git/**" ".gitignore"
