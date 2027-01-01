<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LecturerPortalController;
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
    });

Route::middleware(['auth'])->group(function () {
    Route::post('invitations/{invitation}/accept', [TeamInvitationController::class, 'accept'])->name('invitations.accept');
    Route::delete('invitations/{invitation}', [TeamInvitationController::class, 'decline'])->name('invitations.decline');
});

require __DIR__.'/settings.php';
