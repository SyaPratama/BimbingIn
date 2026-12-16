<?php

namespace Tests\Feature\Domain;

use App\Models\Supervision;
use App\Models\User;
use App\Policies\SupervisionPolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupervisionAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_the_supervised_student_or_lecturer_is_authorized(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $other = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->id,
            'lecturer_id' => $lecturer->id,
        ]);
        $policy = app(SupervisionPolicy::class);

        $this->assertTrue($policy->view($student, $supervision));
        $this->assertTrue($policy->view($lecturer, $supervision));
        $this->assertFalse($policy->view($other, $supervision));
    }

    public function test_inactive_and_unprovisioned_accounts_are_rejected(): void
    {
        $user = User::factory()->create(['portal_role' => null, 'is_active' => true]);
        $inactive = User::factory()->admin()->create(['is_active' => false]);
        $policy = app(SupervisionPolicy::class);

        $this->assertFalse($policy->viewAny($user));
        $this->assertFalse($policy->viewAny($inactive));
        $this->assertFalse($policy->viewAny(null));
    }
}
