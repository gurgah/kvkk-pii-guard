#!/bin/bash
set -e
KVKK_PII_JS="$(dirname "$0")/../../js"
cd "$KVKK_PII_JS" && npm run build
cp "$KVKK_PII_JS/dist/browser/index.global.js" "$(dirname "$0")/../vendor/kvkk-pii.iife.js"
echo "vendor/kvkk-pii.iife.js guncellendi"
