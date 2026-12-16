<?php

namespace Tests\Feature\Domain;

use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupervisionScopeTest extends TestCase
{
    use RefreshDatabase;

    public function test_supervision_queries_are_scoped_to_the_authenticated_portal_user(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $other = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();

        Supervision::factory()->create(['student_id' => $student->id, 'lecturer_id' => $lecturer->id]);
        Supervision::factory()->create(['student_id' => $other->id, 'lecturer_id' => $lecturer->id]);

        $this->actingAs($student);

        $this->assertSame(1, Supervision::query()->count());
    }
}
