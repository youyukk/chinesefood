#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
npm run build
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p release
tar -czf "release/chinesefood-${STAMP}.tar.gz" -C dist .
echo "Created release/chinesefood-${STAMP}.tar.gz"
