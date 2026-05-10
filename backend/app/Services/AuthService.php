<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use App\Models\Vault;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    private const MAX_ATTEMPTS = 5;
    private const DECAY_MINUTES = 15;

    public function register(array $data): array
    {
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'], // hashed by cast
        ]);

        // Create default vault
        Vault::create([
            'user_id' => $user->id,
            'name' => 'All Vaults',
            'description' => 'Default password vault',
            'is_default' => true,
            'color' => '#6366f1',
            'icon' => 'shield',
        ]);

        event(new Registered($user));

        AuditLog::record('user_registered', $user->id);

        $token = $user->createToken('auth-token', ['*'], now()->addDays(30))->plainTextToken;

        return ['user' => $user, 'token' => $token];
    }

    public function login(array $credentials, string $deviceName = 'web', string $ip = ''): array
    {
        $throttleKey = 'login:' . strtolower($credentials['email']) . ':' . $ip;

        // Rate limit check
        $attempts = Cache::get($throttleKey, 0);
        if ($attempts >= self::MAX_ATTEMPTS) {
            $seconds = Cache::getTimeToLive($throttleKey);
            throw ValidationException::withMessages([
                'email' => ["Too many login attempts. Please try again in {$seconds} seconds."],
            ]);
        }

        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            Cache::put($throttleKey, $attempts + 1, now()->addMinutes(self::DECAY_MINUTES));

            AuditLog::record('login_failed', null, null, null, [
                'email' => $credentials['email'],
                'ip' => $ip,
            ], 'medium');

            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (!$user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['Your account has been disabled.'],
            ]);
        }

        if ($user->isLocked()) {
            throw ValidationException::withMessages([
                'email' => ['Your account is temporarily locked. Please try again later.'],
            ]);
        }

        // Clear rate limit on success
        Cache::forget($throttleKey);

        // Update login info
        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $ip,
            'failed_login_attempts' => 0,
        ]);

        // Revoke old tokens (optional: keep last N)
        $user->tokens()->where('name', $deviceName)->delete();

        $token = $user->createToken($deviceName, ['*'], now()->addDays(30))->plainTextToken;

        AuditLog::record('login_success', $user->id, null, null, [
            'device' => $deviceName,
            'ip' => $ip,
        ]);

        return ['user' => $user, 'token' => $token];
    }

    public function logout(User $user): void
    {
        $user->currentAccessToken()->delete();

        AuditLog::record('logout', $user->id);
    }

    public function logoutAllDevices(User $user): void
    {
        $user->tokens()->delete();

        AuditLog::record('logout_all_devices', $user->id, null, null, [], 'medium');
    }
}
