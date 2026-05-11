<?php

namespace App\Http\Requests\PasswordEntry;

use Illuminate\Foundation\Http\FormRequest;

class StorePasswordEntryRequest extends FormRequest
{
    public function rules(): array
    {
        $category = $this->input('category');

        // Password is required only for login and other categories, not for api_key, card, etc.
        $passwordRequired = in_array($category, ['api_key', 'card', 'identity', 'secure_note', 'ssh_key', 'other'])
            ? 'nullable'
            : 'required';

        return [
            'vault_id' => 'nullable|integer|exists:vaults,id',
            'title' => 'required|string|max:255',
            'username' => 'nullable|string|max:255',
            'password' => $passwordRequired . '|string|max:1000',
            'url' => 'nullable|url|max:500',
            'notes' => 'nullable|string|max:5000',
            'category' => 'nullable|string|in:login,card,identity,secure_note,ssh_key,api_key,other',
            'is_favorite' => 'boolean',
            'expires_at' => 'nullable|date|after:now',
            'tags' => 'nullable|array',
            'tags.*' => 'string|max:50',
            'custom_fields' => 'nullable|array',
        ];
    }
}
