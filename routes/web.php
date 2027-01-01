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
        Route::get('lecturer/verification', [LecturerPortalController::class, 'verificationIndex'])
            ->name('lecturer.verification.index');
        Route::get('lecturer/verification/{noteId}', [LecturerPortalController::class, 'verification'])
            ->whereUuid('noteId')
            ->name('lecturer.verification');
        Route::get('student/schedule', [StudentPortalController::class, 'schedule'])->name('student.schedule');
        Route::get('student/schedule/{sessionId}', [StudentPortalController::class, 'session'])
            ->whereUuid('sessionId')
            ->name('student.session');
        Route::get('student/logbook', [StudentPortalController::class, 'logbook'])->name('student.logbook');
    });

Route::middleware(['auth'])->group(function () {
    Route::post('invitations/{invitation}/accept', [TeamInvitationController::class, 'accept'])->name('invitations.accept');
    Route::delete('invitations/{invitation}', [TeamInvitationController::class, 'decline'])->name('invitations.decline');
});

require __DIR__.'/settings.php';
