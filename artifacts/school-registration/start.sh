#!/bin/sh
# Production start (run by Publish). Upload limits and workers come from serve.sh.
set -eu
cd "$(dirname "$0")"

: "${APP_KEY:?APP_KEY secret is missing}"
export APP_ENV=production APP_DEBUG=false LOG_CHANNEL=stderr
domain="${REPLIT_DOMAINS:-}"
if [ -n "$domain" ]; then
    export APP_URL="https://${domain%%,*}"
fi

mkdir -p storage/app/private storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache
php artisan migrate --force
# DatabaseSeeder does nothing unless the schools table is empty.
php artisan db:seed --force

exec sh serve.sh
