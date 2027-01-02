<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class NotificationsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_list_and_mark_only_their_own_notifications_as_read(): void
    {
        $user = User::factory()->mahasiswa()->create();
        $otherUser = User::factory()->mahasiswa()->create();
        $notificationId = $this->insertNotification($user, ['event' => 'guidance_note_verified', 'title' => 'Catatan diverifikasi']);
        $secondNotificationId = $this->insertNotification($user, ['event' => 'guidance_session_booked', 'title' => 'Sesi baru']);
        $otherNotificationId = $this->insertNotification($otherUser, ['event' => 'private', 'title' => 'Private']);
        $token = $user->createToken('notifications-test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/notifications?per_page=10')
            ->assertOk()
            ->assertJsonCount(2, 'data.notifications')
            ->assertJsonFragment([
                'id' => $notificationId,
                'event' => 'guidance_note_verified',
                'title' => 'Catatan diverifikasi',
            ]);

        $this->withToken($token)
            ->patchJson('/api/v1/notifications/'.$otherNotificationId.'/read')
            ->assertNotFound();
        $this->withToken($token)
            ->patchJson('/api/v1/notifications/'.$notificationId.'/read')
            ->assertOk();
        $this->withToken($token)
            ->patchJson('/api/v1/notifications/read-all')
            ->assertOk();

        $this->assertDatabaseMissing('notifications', [
            'id' => $notificationId,
            'read_at' => null,
        ]);
        $this->assertDatabaseMissing('notifications', [
            'id' => $secondNotificationId,
            'read_at' => null,
        ]);
        $this->assertDatabaseHas('notifications', [
            'id' => $otherNotificationId,
            'notifiable_id' => $otherUser->getKey(),
            'read_at' => null,
        ]);
    }

    /** @param array<string, string> $data */
    private function insertNotification(User $user, array $data): string
    {
        $id = (string) Str::uuid();
        DB::table('notifications')->insert([
            'id' => $id,
            'type' => 'portal_event',
            'notifiable_type' => User::class,
            'notifiable_id' => $user->getKey(),
            'data' => json_encode($data, JSON_THROW_ON_ERROR),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $id;
    }
}
