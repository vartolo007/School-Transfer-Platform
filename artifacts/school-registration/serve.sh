#!/bin/sh
set -eu

default_scan_dir="$(php --ini | sed -n 's/^Scan for additional .ini files in: //p')"
app_scan_dir="$(pwd)/php/conf.d"

if [ -n "$default_scan_dir" ] && [ "$default_scan_dir" != "(none)" ]; then
    export PHP_INI_SCAN_DIR="${default_scan_dir}:${app_scan_dir}"
else
    export PHP_INI_SCAN_DIR="$app_scan_dir"
fi

export PHP_CLI_SERVER_WORKERS=4

exec php artisan serve --no-reload --host=0.0.0.0 --port="${PORT:-5000}"
