<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('portal');
});

Route::get('/api/health', function () {
    try {
        DB::connection('pgsql')->select('select 1');

        return response()->json([
            'ok' => true,
            'database' => 'pgsql',
        ]);
    } catch (Throwable $exception) {
        logger()->warning('PostgreSQL health check failed', [
            'exception' => $exception::class,
        ]);

        return response()->json([
            'ok' => false,
            'database' => 'pgsql',
        ], 503);
    }
});

Route::get('/__upload-config', function () {
    return response()->json([
        'upload_max_filesize' => ini_get('upload_max_filesize'),
        'post_max_size' => ini_get('post_max_size'),
        'php_cli_server_workers' => getenv('PHP_CLI_SERVER_WORKERS') ?: null,
    ]);
});
