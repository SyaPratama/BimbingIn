<?php

use App\Models\TeamInvitation;
use App\Services\GuidanceSessionBookingService;
use Illuminate\Support\Facades\Schedule;

Schedule::call(function () {
    TeamInvitation::query()
        ->whereNotNull('expires_at')
        ->where('expires_at', '<', now())
        ->delete();
})->daily()->description('Delete expired team invitations');

Schedule::call(function (): void {
    app(GuidanceSessionBookingService::class)->expirePending();
})->everyFifteenMinutes()->description('Expire pending guidance sessions');
