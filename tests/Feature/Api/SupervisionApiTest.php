<?php

namespace Tests\Feature\Api;

use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupervisionApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_only_read_own_supervisions(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $other = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        Supervision::factory()->create(['student_id' => $student->id, 'lecturer_id' => $lecturer->id]);
        Supervision::factory()->create(['student_id' => $other->id, 'lecturer_id' => $lecturer->id]);

        $token = $student->createToken('student')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/student/supervisions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', fn (string $id): bool => str_contains($id, '-'));
    }

    public function test_student_cannot_use_lecturer_endpoint(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $token = $student->createToken('student')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/lecturer/supervisions')
            ->assertForbidden()
            ->assertJsonPath('data.error_code', 'PORTAL_ROLE_FORBIDDEN');
    }
}
