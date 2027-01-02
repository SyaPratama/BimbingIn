<?php

namespace App\Services;

use App\Enums\GuidanceSessionStatus;
use App\Models\GuidanceSession;
use App\Models\User;
use App\Notifications\PortalEventNotification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

final class GuidanceSessionReminderService
{
    public function sendDue(?Carbon $now = null): int
    {
        $now ??= now();

        return DB::transaction(function () use ($now): int {
            if (DB::connection()->getDriverName() === 'pgsql') {
                DB::selectOne("SELECT set_config('app.current_user_role', 'admin', true)");
            }

            $sent = 0;

            foreach ([24 => 'reminder_24h_sent_at', 1 => 'reminder_1h_sent_at'] as $hours => $column) {
                $sessions = GuidanceSession::query()
                    ->with(['supervision.student', 'supervision.lecturer'])
                    ->whereIn('status', [GuidanceSessionStatus::Approved, GuidanceSessionStatus::Rescheduled])
                    ->whereBetween('scheduled_at', [
                        $now->copy()->addHours($hours),
                        $now->copy()->addHours($hours)->addMinutes(15),
                    ])
                    ->whereNull($column)
                    ->orderBy('scheduled_at')
                    ->lockForUpdate()
                    ->get();

                foreach ($sessions as $session) {
                    $supervision = $session->supervision;
                    $label = $hours === 24 ? 'besok' : 'dalam 1 jam';
                    $message = 'Sesi "'.$session->topic.'" akan dimulai '.$label.' pada '.$session->scheduled_at->format('d-m-Y H:i').'.';
                    $notification = new PortalEventNotification(
                        'guidance_session_reminder',
                        'Pengingat sesi bimbingan',
                        $message,
                        'guidance_session',
                        (string) $session->getKey(),
                    );

                    foreach ([$supervision->student, $supervision->lecturer] as $recipient) {
                        if ($recipient instanceof User) {
                            $recipient->notify($notification);
                        }
                    }

                    $session->forceFill([$column => $now])->save();
                    $sent++;
                }
            }

            return $sent;
        });
    }
}
