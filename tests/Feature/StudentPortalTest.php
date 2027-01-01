<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StudentPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $response = $this->get(route('student.schedule', ['current_team' => 'missing']));

        $response->assertRedirect(route('login'));
    }

    public function test_lecturers_are_forbidden_from_student_pages(): void
    {
        $lecturer = User::factory()->dosen()->create();
        $team = $lecturer->currentTeam;

        $this->actingAs($lecturer)
            ->get(route('student.schedule', ['current_team' => $team->slug]))
            ->assertForbidden();

        $this->actingAs($lecturer)
            ->get(route('student.logbook', ['current_team' => $team->slug]))
            ->assertForbidden();

        $this->actingAs($lecturer)
            ->get(route('student.session', [
                'current_team' => $team->slug,
                'sessionId' => (string) Str::uuid(),
            ]))
            ->assertForbidden();
    }

    public function test_student_can_view_schedule_page(): void
    {
        $student = User::factory()->mahasiswa()->create([
            'name' => 'Andi Wijaya',
        ]);
        $team = $student->currentTeam;

        $response = $this->actingAs($student)
            ->get(route('student.schedule', ['current_team' => $team->slug]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('student/schedule')
            ->where('userName', 'Andi Wijaya')
            ->where('teamSlug', $team->slug),
        );
    }

    public function test_student_can_view_logbook_page(): void
    {
        $student = User::factory()->mahasiswa()->create([
            'name' => 'Andi Wijaya',
        ]);
        $team = $student->currentTeam;

        $response = $this->actingAs($student)
            ->get(route('student.logbook', ['current_team' => $team->slug]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('student/logbook')
            ->where('userName', 'Andi Wijaya')
            ->where('teamSlug', $team->slug),
        );
    }

    public function test_student_can_view_session_page(): void
    {
        $student = User::factory()->mahasiswa()->create([
            'name' => 'Andi Wijaya',
        ]);
        $team = $student->currentTeam;
        $sessionId = (string) Str::uuid();

        $response = $this->actingAs($student)
            ->get(route('student.session', [
                'current_team' => $team->slug,
                'sessionId' => $sessionId,
            ]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('student/session')
            ->where('userName', 'Andi Wijaya')
            ->where('teamSlug', $team->slug)
            ->where('sessionId', $sessionId),
        );
    }

    public function test_session_page_rejects_invalid_session_id(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $team = $student->currentTeam;

        $this->actingAs($student)
            ->get(route('student.session', [
                'current_team' => $team->slug,
                'sessionId' => 'not-a-uuid',
            ]))
            ->assertNotFound();
    }
}
