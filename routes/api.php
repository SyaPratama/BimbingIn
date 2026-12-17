<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\DocumentsController;
use App\Http\Controllers\Api\V1\LecturerSchedulingController;
use App\Http\Controllers\Api\V1\NotesController;
use App\Http\Controllers\Api\V1\StudentSchedulingController;
use App\Http\Controllers\Api\V1\SupervisionController;
use App\Http\Middleware\EnsureActiveAccount;
use App\Http\Middleware\EnsureArchiveReadOnly;
use App\Http\Middleware\EnsurePortalRole;
use App\Http\Middleware\SetPostgresRlsContext;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::post('auth/mobile/login', [AuthController::class, 'mobileLogin'])
        ->middleware('throttle:60,1');
    Route::post('auth/spa/login', [AuthController::class, 'spaLogin'])
        ->middleware('throttle:60,1');

    Route::middleware(['auth:sanctum', EnsureActiveAccount::class, EnsureArchiveReadOnly::class, SetPostgresRlsContext::class])->group(function (): void {
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::middleware(EnsurePortalRole::class.':mahasiswa')->group(function (): void {
            Route::get('student/supervisions', [SupervisionController::class, 'studentIndex']);
            Route::get('student/availabilities', [StudentSchedulingController::class, 'availabilityIndex']);
            Route::get('student/sessions', [StudentSchedulingController::class, 'sessionIndex']);
            Route::post('student/sessions', [StudentSchedulingController::class, 'sessionStore']);
            Route::get('student/sessions/{sessionId}', [StudentSchedulingController::class, 'sessionShow']);
            Route::patch('student/sessions/{sessionId}/cancel', [StudentSchedulingController::class, 'sessionCancel']);
            Route::post('student/sessions/{sessionId}/notes', [NotesController::class, 'studentSave']);
            Route::get('student/logbook', [NotesController::class, 'studentLogbook']);
            Route::get('student/dashboard', [DashboardController::class, 'student']);
            Route::get('student/documents', [DocumentsController::class, 'studentIndex']);
            Route::post('student/documents', [DocumentsController::class, 'studentStore']);
        });

        Route::middleware(EnsurePortalRole::class.':dosen')->group(function (): void {
            Route::get('lecturer/supervisions', [SupervisionController::class, 'lecturerIndex']);
            Route::put('lecturer/availabilities', [LecturerSchedulingController::class, 'availabilityUpdate']);
            Route::patch('lecturer/sessions/{sessionId}/decide', [LecturerSchedulingController::class, 'sessionDecide']);
            Route::patch('lecturer/notes/{noteId}/verify', [NotesController::class, 'lecturerVerify']);
            Route::get('lecturer/logbook', [NotesController::class, 'lecturerLogbook']);
            Route::post('lecturer/logbook/batch-verify', [NotesController::class, 'lecturerBatchVerify']);
            Route::get('lecturer/logbook/export', [NotesController::class, 'lecturerLogbookExport']);
            Route::get('lecturer/dashboard', [DashboardController::class, 'lecturer']);
            Route::get('lecturer/students', [DashboardController::class, 'lecturerStudents']);
            Route::get('lecturer/documents', [DocumentsController::class, 'lecturerIndex']);
            Route::post('lecturer/documents/{documentId}/review', [DocumentsController::class, 'lecturerReview']);
        });

        Route::get('documents/{documentId}', [DocumentsController::class, 'show']);
        Route::get('documents/versions/{versionId}/download', [DocumentsController::class, 'downloadVersion']);
        Route::get('documents/versions/{versionId}/url', [DocumentsController::class, 'downloadUrl']);
    });
});
