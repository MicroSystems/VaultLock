<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified' => $this->hasVerifiedEmail(),
            'role' => $this->role ?? 'user',
            'two_factor_enabled' => $this->two_factor_enabled ?? false,
            'last_login_at' => $this->last_login_at?->toISOString(),
            'timezone' => $this->timezone ?? 'UTC',
            'created_at' => $this->created_at->toISOString(),
        ];
    }
}