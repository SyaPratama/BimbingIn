<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_login_returns_common_success_envelope_and_bearer_token(): void
    {
        $user = User::factory()->mahasiswa()->create([
            'identity_number' => '2201020045',
            'password' => Hash::make('secret'),
        ]);

        $response = $this->postJson('/api/v1/auth/mobile/login', [
            'identity_number' => $user->identity_number,
            'password' => 'secret',
            'device_name' => 'test-device',
            'fcm_token' => 'fcm-token',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.auth_mode', 'mobile_bearer')
            ->assertJsonPath('data.access_token', fn (string $token): bool => $token !== '')
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.id', $user->public_uuid)
            ->assertJsonPath('data.user.identity_number', '2201020045')
            ->assertJsonPath('data.user.role', 'mahasiswa');
    }

    public function test_invalid_credentials_return_common_error_envelope(): void
    {
        $response = $this->postJson('/api/v1/auth/mobile/login', [
            'identity_number' => 'unknown@example.com',
            'password' => 'wrong',
            'device_name' => 'test-device',
        ]);

        $response->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('data.error_code', 'UNAUTHENTICATED');
    }

    public function test_logout_revokes_the_current_bearer_token(): void
    {
        $user = User::factory()->mahasiswa()->create(['identity_number' => '2201020046']);
        $token = $user->createToken('test-device')->plainTextToken;
        $user->devices()->create([
            'token' => 'fcm-token',
            'device_name' => 'test-device',
        ]);

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.revoked_device_count', 1);

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertNotNull($user->devices()->firstOrFail()->fresh()->revoked_at);
    }

    public function test_spa_login_uses_cookie_session_for_follow_up_api_request(): void
    {
        $user = User::factory()->mahasiswa()->create([
            'identity_number' => '2201020047',
            'password' => Hash::make('secret'),
        ]);

        $login = $this->withHeader('Origin', 'http://localhost')
            ->postJson('/api/v1/auth/spa/login', [
                'identity_number' => $user->identity_number,
                'password' => 'secret',
                'remember' => true,
            ]);

        $login->assertOk()
            ->assertCookie(config('session.cookie'))
            ->assertJsonPath('data.auth_mode', 'spa_cookie')
            ->assertJsonPath('data.access_token', null)
            ->assertJsonPath('data.token_type', null);

        $sessionCookie = collect($login->headers->getCookies())
            ->first(fn ($cookie): bool => $cookie->getName() === config('session.cookie'));

        $this->assertNotNull($sessionCookie);

        $this->withHeader('Origin', 'http://localhost')
            ->withCookie('laravel_session', $sessionCookie->getValue())
            ->getJson('/api/v1/student/supervisions')
            ->assertOk();

        $this->withHeader('Origin', 'http://localhost')
            ->withCookie('laravel_session', $sessionCookie->getValue())
            ->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('data.revoked_device_count', 0);
    }
}
