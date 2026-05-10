<?php

namespace App\Http\Requests\PasswordEntry;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePasswordEntryRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => 'sometimes|required|string|max:255',
            'username' => 'nullable|string|max:255',
            'password' => 'nullable|string|max:1000',
            'url' => 'nullable|url|max:500',
            'notes' => 'nullable|string|max:5000',
            'category' => 'nullable|string|in:login,card,identity,secure_note,ssh_key,api_key,other',
            'vault_id' => 'nullable|integer|exists:vaults,id',
            'is_favorite' => 'boolean',
            'expires_at' => 'nullable|date',
            'tags' => 'nullable|array',
            'tags.*' => 'string|max:50',
            'custom_fields' => 'nullable|array',
        ];
    }
}
