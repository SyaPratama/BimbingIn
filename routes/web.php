<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LecturerPortalController;
use App\Http\Controllers\StudentPortalController;
use App\Http\Controllers\Teams\TeamInvitationController;
use App\Http\Middleware\EnsureTeamMembership;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');

Route::prefix('{current_team}')
    ->middleware(['auth', 'verified', EnsureTeamMembership::class])
    ->group(function () {
        Route::get('dashboard', DashboardController::class)->name('dashboard');
        Route::get('lecturer/students', [LecturerPortalController::class, 'students'])->name('lecturer.students');
        Route::get('lecturer/schedule', [LecturerPortalController::class, 'schedule'])->name('lecturer.schedule');
        Route::get('lecturer/applications', [LecturerPortalController::class, 'applications'])
            ->name('lecturer.applications');
        Route::get('lecturer/logbook', [LecturerPortalController::class, 'logbook'])
            ->name('lecturer.logbook');
        Route::get('lecturer/documents', [LecturerPortalController::class, 'documents'])
            ->name('lecturer.documents');
        Route::get('lecturer/profile', [LecturerPortalController::class, 'profile'])
            ->name('lecturer.profile');
        Route::get('lecturer/session-notes/{sessionId}', [LecturerPortalController::class, 'sessionNote'])
            ->whereUuid('sessionId')
            ->name('lecturer.session-note');
        Route::get('lecturer/verification', [LecturerPortalController::class, 'verificationIndex'])
            ->name('lecturer.verification.index');
        Route::get('lecturer/verification/{noteId}', [LecturerPortalController::class, 'verification'])
            ->whereUuid('noteId')
            ->name('lecturer.verification');
        Route::get('student/supervisor', [StudentPortalController::class, 'supervisor'])->name('student.supervisor');
        Route::get('student/supervisors', [StudentPortalController::class, 'supervisors'])->name('student.supervisors.index');
        Route::get('student/supervisors/{lecturerId}', [StudentPortalController::class, 'supervisorDetail'])
            ->whereUuid('lecturerId')
            ->name('student.supervisors.show');
        Route::get('student/supervisors/{lecturerId}/apply', [StudentPortalController::class, 'supervisorApply'])
            ->whereUuid('lecturerId')
            ->name('student.supervisors.apply');
        Route::get('student/supervision-applications', [StudentPortalController::class, 'supervisionApplications'])
            ->name('student.supervision-applications.index');
        Route::get('student/schedule', [StudentPortalController::class, 'schedule'])->name('student.schedule');
        Route::get('student/schedule/new', [StudentPortalController::class, 'scheduleCreate'])->name('student.schedule.create');
        Route::get('student/schedule/{sessionId}', [StudentPortalController::class, 'session'])
            ->whereUuid('sessionId')
            ->name('student.session');
        Route::get('student/schedule/{sessionId}/note', [StudentPortalController::class, 'sessionNote'])
            ->whereUuid('sessionId')
            ->name('student.session.note');
        Route::get('student/logbook', [StudentPortalController::class, 'logbook'])->name('student.logbook');
        Route::get('student/logbook/export', [StudentPortalController::class, 'logbookExport'])->name('student.logbook.export');
        Route::get('student/logbook/{sessionId}', [StudentPortalController::class, 'logbookDetail'])
            ->whereUuid('sessionId')
            ->name('student.logbook.show');
        Route::get('student/documents', [StudentPortalController::class, 'documents'])->name('student.documents');
        Route::get('student/documents/upload', [StudentPortalController::class, 'documentUpload'])
            ->name('student.documents.upload');
        Route::get('student/documents/{documentId}', [StudentPortalController::class, 'document'])
            ->whereUuid('documentId')
            ->name('student.documents.show');
        Route::get('student/profile', [StudentPortalController::class, 'profile'])->name('student.profile');
        Route::get('student/notifications', [StudentPortalController::class, 'notifications'])->name('student.notifications');
        Route::get('student/help', [StudentPortalController::class, 'help'])->name('student.help');
    });

Route::middleware(['auth'])->group(function () {
    Route::post('invitations/{invitation}/accept', [TeamInvitationController::class, 'accept'])->name('invitations.accept');
    Route::delete('invitations/{invitation}', [TeamInvitationController::class, 'decline'])->name('invitations.decline');
});

require __DIR__.'/settings.php';
