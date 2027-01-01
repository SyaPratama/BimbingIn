<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LecturerPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $response = $this->get(route('lecturer.students', ['current_team' => 'missing']));

        $response->assertRedirect(route('login'));
    }

    public function test_students_are_forbidden_from_lecturer_pages(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $team = $student->currentTeam;

        $this->actingAs($student)
            ->get(route('lecturer.students', ['current_team' => $team->slug]))
            ->assertForbidden();

        $this->actingAs($student)
            ->get(route('lecturer.verification.index', ['current_team' => $team->slug]))
            ->assertForbidden();

        $this->actingAs($student)
            ->get(route('lecturer.verification', [
                'current_team' => $team->slug,
                'noteId' => (string) Str::uuid(),
            ]))
            ->assertForbidden();
    }

    public function test_lecturer_can_view_students_page(): void
    {
        $lecturer = User::factory()->dosen()->create([
            'name' => 'Dr. Ayu Lestari',
            'department' => 'Teknik Informatika',
        ]);
        $team = $lecturer->currentTeam;

        $response = $this->actingAs($lecturer)
            ->get(route('lecturer.students', ['current_team' => $team->slug]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('lecturer/students')
            ->where('userName', 'Dr. Ayu Lestari')
            ->where('department', 'Teknik Informatika')
            ->where('teamSlug', $team->slug)
            ->where('initialTab', 'semua'),
        );
    }

    public function test_lecturer_can_view_students_page_with_focus_tab(): void
    {
        $lecturer = User::factory()->dosen()->create();
        $team = $lecturer->currentTeam;

        $response = $this->actingAs($lecturer)
            ->get(route('lecturer.students', [
                'current_team' => $team->slug,
                'tab' => 'perlu-perhatian',
            ]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('lecturer/students')
            ->where('initialTab', 'perlu-perhatian'),
        );
    }

    public function test_lecturer_can_view_verification_queue_page(): void
    {
        $lecturer = User::factory()->dosen()->create([
            'name' => 'Dr. Ayu Lestari',
            'department' => 'Teknik Informatika',
        ]);
        $team = $lecturer->currentTeam;

        $response = $this->actingAs($lecturer)
            ->get(route('lecturer.verification.index', ['current_team' => $team->slug]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('lecturer/verification-index')
            ->where('userName', 'Dr. Ayu Lestari')
            ->where('department', 'Teknik Informatika')
            ->where('teamSlug', $team->slug),
        );
    }

    public function test_lecturer_can_view_verification_page(): void
    {
        $lecturer = User::factory()->dosen()->create([
            'name' => 'Dr. Ayu Lestari',
            'department' => 'Teknik Informatika',
        ]);
        $team = $lecturer->currentTeam;
        $noteId = (string) Str::uuid();

        $response = $this->actingAs($lecturer)
            ->get(route('lecturer.verification', [
                'current_team' => $team->slug,
                'noteId' => $noteId,
            ]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('lecturer/verification')
            ->where('noteId', $noteId)
            ->where('userName', 'Dr. Ayu Lestari')
            ->where('department', 'Teknik Informatika')
            ->where('teamSlug', $team->slug),
        );
    }

    public function test_verification_page_rejects_invalid_note_id(): void
    {
        $lecturer = User::factory()->dosen()->create();
        $team = $lecturer->currentTeam;

        $this->actingAs($lecturer)
            ->get(route('lecturer.verification', [
                'current_team' => $team->slug,
                'noteId' => 'not-a-uuid',
            ]))
            ->assertNotFound();
    }
}
