#!/bin/sh
# Production build (run by Publish).
set -eu
cd "$(dirname "$0")"
composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist
pnpm run build
