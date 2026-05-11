<?php

namespace App\Providers;

use App\Models\PasswordEntry;
use App\Models\Vault;
use App\Policies\PasswordEntryPolicy;
use App\Policies\VaultPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(PasswordEntry::class, PasswordEntryPolicy::class);
        Gate::policy(Vault::class, VaultPolicy::class);
    }
}