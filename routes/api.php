<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\SupervisionController;
use App\Http\Middleware\EnsureActiveAccount;
use App\Http\Middleware\EnsurePortalRole;
use App\Http\Middleware\SetPostgresRlsContext;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::post('auth/mobile/login', [AuthController::class, 'mobileLogin'])
        ->middleware('throttle:60,1');
    Route::post('auth/spa/login', [AuthController::class, 'spaLogin'])
        ->middleware('throttle:60,1');

    Route::middleware(['auth:sanctum', EnsureActiveAccount::class, SetPostgresRlsContext::class])->group(function (): void {
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::middleware(EnsurePortalRole::class.':mahasiswa')->get('student/supervisions', [SupervisionController::class, 'studentIndex']);
        Route::middleware(EnsurePortalRole::class.':dosen')->get('lecturer/supervisions', [SupervisionController::class, 'lecturerIndex']);
    });
});
