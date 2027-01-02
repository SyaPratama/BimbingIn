<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\DocumentsController;
use App\Http\Controllers\Api\V1\LecturerProfileController;
use App\Http\Controllers\Api\V1\LecturerSchedulingController;
use App\Http\Controllers\Api\V1\NotesController;
use App\Http\Controllers\Api\V1\NotificationsController;
use App\Http\Controllers\Api\V1\StudentSchedulingController;
use App\Http\Controllers\Api\V1\SupervisionApplicationController;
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
        Route::get('notifications', [NotificationsController::class, 'index']);
        Route::patch('notifications/read-all', [NotificationsController::class, 'markAllAsRead']);
        Route::patch('notifications/{notificationId}/read', [NotificationsController::class, 'markAsRead']);

        Route::middleware(EnsurePortalRole::class.':mahasiswa')->group(function (): void {
            Route::get('student/lecturers', [SupervisionApplicationController::class, 'lecturers']);
            Route::get('student/supervision-applications', [SupervisionApplicationController::class, 'studentIndex']);
            Route::post('student/supervision-applications', [SupervisionApplicationController::class, 'studentStore']);
            Route::patch('student/supervision-applications/{applicationId}/cancel', [SupervisionApplicationController::class, 'studentCancel']);
            Route::patch('student/supervision-applications/{applicationId}/end', [SupervisionApplicationController::class, 'end']);
            Route::get('student/supervisions', [SupervisionController::class, 'studentIndex']);
            Route::get('student/availabilities', [StudentSchedulingController::class, 'availabilityIndex']);
            Route::get('student/sessions', [StudentSchedulingController::class, 'sessionIndex']);
            Route::post('student/sessions', [StudentSchedulingController::class, 'sessionStore']);
            Route::get('student/sessions/{sessionId}', [StudentSchedulingController::class, 'sessionShow']);
            Route::patch('student/sessions/{sessionId}/cancel', [StudentSchedulingController::class, 'sessionCancel']);
            Route::post('student/sessions/{sessionId}/notes', [NotesController::class, 'studentSave']);
            Route::get('student/logbook', [NotesController::class, 'studentLogbook']);
            Route::get('student/logbook/export', [NotesController::class, 'studentLogbookExport']);
            Route::get('student/dashboard', [DashboardController::class, 'student']);
            Route::get('student/documents', [DocumentsController::class, 'studentIndex']);
            Route::post('student/documents', [DocumentsController::class, 'studentStore']);
        });

        Route::middleware(EnsurePortalRole::class.':dosen')->group(function (): void {
            Route::get('lecturer/supervision-applications', [SupervisionApplicationController::class, 'lecturerIndex']);
            Route::patch('lecturer/supervision-applications/{applicationId}/decision', [SupervisionApplicationController::class, 'lecturerDecide']);
            Route::patch('lecturer/supervision-applications/{applicationId}/end', [SupervisionApplicationController::class, 'end']);
            Route::patch('lecturer/profile', [LecturerProfileController::class, 'update']);
            Route::get('lecturer/supervisions', [SupervisionController::class, 'lecturerIndex']);
            Route::patch('lecturer/supervisions/{supervisionId}/minimum-sessions', [SupervisionController::class, 'updateMinimumSessions']);
            Route::put('lecturer/availabilities', [LecturerSchedulingController::class, 'availabilityUpdate']);
            Route::get('lecturer/availability-exceptions', [LecturerSchedulingController::class, 'availabilityExceptionIndex']);
            Route::post('lecturer/availability-exceptions', [LecturerSchedulingController::class, 'availabilityExceptionStore']);
            Route::delete('lecturer/availability-exceptions/{exceptionId}', [LecturerSchedulingController::class, 'availabilityExceptionDestroy']);
            Route::patch('lecturer/sessions/{sessionId}/decide', [LecturerSchedulingController::class, 'sessionDecide']);
            Route::patch('lecturer/sessions/{sessionId}/cancel', [LecturerSchedulingController::class, 'sessionCancel']);
            Route::patch('lecturer/notes/{noteId}/verify', [NotesController::class, 'lecturerVerify']);
            Route::patch('lecturer/notes/{noteId}/unlock', [NotesController::class, 'lecturerUnlock']);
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
