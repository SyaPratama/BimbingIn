<?php

namespace Tests\Feature\Services;

use App\Enums\GuidanceSessionStatus;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use App\Notifications\PortalEventNotification;
use App\Services\GuidanceSessionReminderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class GuidanceSessionReminderServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_it_sends_one_day_reminder_once_to_both_participants(): void
    {
        Carbon::setTestNow(Carbon::parse('2027-01-01 10:00:00'));
        Notification::fake();

        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => now()->addHours(24)->addMinutes(5),
            'status' => GuidanceSessionStatus::Approved,
        ]);

        $reminders = app(GuidanceSessionReminderService::class);
        $this->assertSame(1, $reminders->sendDue());
        $this->assertSame(0, $reminders->sendDue());

        Notification::assertSentTo($student, PortalEventNotification::class);
        Notification::assertSentTo($lecturer, PortalEventNotification::class);
        $this->assertNotNull($session->fresh()->reminder_24h_sent_at);
    }
}
