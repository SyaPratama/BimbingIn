<?php

namespace Tests\Feature\Services;

use App\Models\User;
use App\Services\PortalAuthenticationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class PortalAuthenticationServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_login_issues_a_token_and_registers_a_device(): void
    {
        $user = User::factory()->mahasiswa()->create([
            'identity_number' => '2201020045',
            'password' => Hash::make('secret'),
        ]);

        $result = app(PortalAuthenticationService::class)->mobileLogin(
            $user->email,
            'secret',
            'test-device',
            'fcm-token',
        );

        $this->assertSame($user->id, $result['user']->id);
        $this->assertNotSame('', $result['access_token']);
        $this->assertDatabaseHas('user_devices', [
            'user_id' => $user->id,
            'token' => 'fcm-token',
            'revoked_at' => null,
        ]);
    }

    public function test_inactive_and_unprovisioned_users_cannot_login(): void
    {
        $user = User::factory()->create([
            'identity_number' => '2201020046',
            'password' => Hash::make('secret'),
            'portal_role' => null,
            'is_active' => true,
        ]);

        $this->expectException(ValidationException::class);

        app(PortalAuthenticationService::class)->mobileLogin($user->email, 'secret', 'test-device');
    }

    public function test_logout_revokes_current_token_and_device(): void
    {
        $user = User::factory()->mahasiswa()->create();
        $token = $user->createToken('test-device');
        $device = $user->devices()->create([
            'token' => 'fcm-token',
            'device_name' => 'test-device',
        ]);
        $user->withAccessToken($token->accessToken);

        $revokedDeviceCount = app(PortalAuthenticationService::class)->logout($user, $device->token);

        $this->assertSame(1, $revokedDeviceCount);
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $token->accessToken->id]);
        $this->assertNotNull($device->fresh()->revoked_at);
    }
}
