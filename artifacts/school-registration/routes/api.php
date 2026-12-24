<?php

use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\SchoolController;
use App\Http\Controllers\StudentController;
use Illuminate\Support\Facades\Route;

// GET /api/health is public and lives in web.php.
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/schools', [SchoolController::class, 'index']);
    Route::post('/schools/suggestions', [SchoolController::class, 'suggestions']);
    Route::get('/students', [StudentController::class, 'index']);
    Route::get('/applications', [ApplicationController::class, 'index']);
    Route::post('/applications', [ApplicationController::class, 'store']);
    Route::get('/applications/{id}', [ApplicationController::class, 'show'])->whereNumber('id');
    Route::post('/applications/{id}/{action}', [ApplicationController::class, 'action'])
        ->whereNumber('id')
        ->whereIn('action', ['accept', 'accept-conditionally', 'reject', 'no-objection', 'send-file']);
    Route::get('/documents/{id}', [DocumentController::class, 'show'])->whereNumber('id');
});
