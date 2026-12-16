<?php

namespace Tests\Feature\Services;

use App\Enums\PortalRole;
use App\Http\Middleware\EnsureActiveAccount;
use App\Http\Middleware\EnsurePortalRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Pipeline\Pipeline;
use Tests\TestCase;

class PortalMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    public function test_inactive_account_is_rejected_by_active_middleware(): void
    {
        $user = User::factory()->mahasiswa()->create(['is_active' => false]);
        $request = Request::create('/api/v1/test', 'GET');
        $request->setUserResolver(fn () => $user);

        $response = app(Pipeline::class)
            ->send($request)
            ->through([EnsureActiveAccount::class])
            ->thenReturn();

        $this->assertSame(403, $response->getStatusCode());
    }

    public function test_wrong_portal_role_is_rejected(): void
    {
        $user = User::factory()->mahasiswa()->create();
        $request = Request::create('/api/v1/test', 'GET');
        $request->setUserResolver(fn () => $user);

        $response = app(Pipeline::class)
            ->send($request)
            ->through([EnsurePortalRole::class.':'.PortalRole::Dosen->value])
            ->thenReturn();

        $this->assertSame(403, $response->getStatusCode());
    }
}
