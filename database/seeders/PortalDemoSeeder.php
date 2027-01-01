<?php

namespace Database\Seeders;

use App\Enums\GuidanceMode;
use App\Enums\PortalRole;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\LecturerAvailability;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Demo data for the API collection environments.
 *
 * Credentials are intentionally fixed for local/demo use only:
 * identity numbers are the account emails and every password is "password".
 */
class PortalDemoSeeder extends Seeder
{
    public function run(): void
    {
        $lecturer = $this->user('Dosen Demo', 'dosen.demo@example.test', '1199001', PortalRole::Dosen, 'Ilmu Komputer');
        $student = $this->user('Mahasiswa Demo', 'mahasiswa.demo@example.test', '2299001', PortalRole::Mahasiswa, 'Ilmu Komputer');
        $otherLecturer = $this->user('Dosen Lain', 'dosen.lain@example.test', '1199002', PortalRole::Dosen, 'Sistem Informasi');

        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'thesis_title' => 'Analisis Sistem Bimbingan Akademik',
        ]);

        Supervision::factory()->secondSupervisor()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $otherLecturer->getKey(),
        ]);

        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'topic' => 'Konsultasi bab 1',
            'agenda_notes' => 'Pembahasan latar belakang dan rumusan masalah.',
            'scheduled_at' => now()->subDay(),
            'mode' => GuidanceMode::Offline,
            'location_or_url' => 'Ruang 101',
            'decided_by' => $lecturer->getKey(),
            'decided_at' => now()->subDays(2),
        ]);

        GuidanceNote::factory()->submitted()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $supervision->getKey(),
            'discussion_summary' => 'Membahas latar belakang, rumusan masalah, dan tujuan penelitian.',
            'next_action_plan' => 'Merevisi rumusan masalah dan menyusun kerangka bab dua.',
            'submitted_at' => now()->subHours(2),
        ]);

        foreach (range(1, 5) as $weekday) {
            LecturerAvailability::factory()->create([
                'lecturer_id' => $lecturer->getKey(),
                'day_of_week' => $weekday,
                'start_time' => '09:00:00',
                'end_time' => '12:00:00',
                'max_quota' => 3,
                'default_mode' => GuidanceMode::Offline,
                'default_location' => 'Ruang 101',
            ]);
        }

        $this->command?->info('Portal demo seeded.');
        $this->command?->info("Student supervision: {$supervision->getKey()}");
    }

    private function user(string $name, string $email, string $identity, PortalRole $role, string $department): User
    {
        return User::factory()->create([
            'name' => $name,
            'email' => $email,
            'identity_number' => $identity,
            'portal_role' => $role,
            'department' => $department,
            'is_active' => true,
            'password' => Hash::make('password'),
        ]);
    }
}
