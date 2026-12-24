<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// React Router handles every other path.
Route::view('/{path?}', 'portal')->where('path', '^(?!(api|build|up|storage)(/|$)).*');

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

