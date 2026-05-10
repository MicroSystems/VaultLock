<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PasswordEntryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'vault_id' => $this->vault_id,
            'title' => $this->title,
            'username' => $this->username,
            'url' => $this->url,
            'category' => $this->category,
            'is_favorite' => $this->is_favorite,
            'password_strength' => $this->password_strength,
            'password_changed_at' => $this->password_changed_at?->toISOString(),
            'expires_at' => $this->expires_at?->toISOString(),
            'is_expired' => $this->isExpired(),
            'custom_fields' => $this->custom_fields,
            'has_notes' => !is_null($this->encrypted_notes),
            'notes' => $this->getDecryptedNotes(),
            'has_totp' => !is_null($this->totp_secret),
            'tags' => $this->whenLoaded('tags', fn () => $this->tags->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'color' => $t->color,
            ])),
            'vault' => $this->whenLoaded('vault', fn () => [
                'id' => $this->vault->id,
                'name' => $this->vault->name,
                'color' => $this->vault->color,
            ]),
            'created_at' => $this->created_at->toISOString(),
            'updated_at' => $this->updated_at->toISOString(),
        ];
    }
}
