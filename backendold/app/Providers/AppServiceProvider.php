<?php

namespace App\Providers;

use App\Models\PasswordEntry;
use App\Models\Vault;
use App\Policies\PasswordEntryPolicy;
use App\Policies\VaultPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);

        Gate::policy(PasswordEntry::class, PasswordEntryPolicy::class);
        Gate::policy(Vault::class, VaultPolicy::class);
    }
}
