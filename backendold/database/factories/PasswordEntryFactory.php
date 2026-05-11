<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Vault;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\PasswordEntry>
 */
class PasswordEntryFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'vault_id' => Vault::factory(),
            'title' => fake()->title(),
            'username' => fake()->email(),
            'encrypted_password' => encrypt(fake()->password()),
            'url' => fake()->url(),
            'category' => 'login',
            'is_favorite' => fake()->boolean(),
            'password_strength' => fake()->numberBetween(0, 100),
        ];
    }

    public function apiKey(): static
    {
        return $this->state(fn (array $attributes) => [
            'category' => 'api_key',
            'custom_fields' => [
                'api_key_value' => 'sk-' . fake()->regexify('[a-zA-Z0-9]{32}'),
            ],
        ]);
    }

    public function creditCard(): static
    {
        return $this->state(fn (array $attributes) => [
            'category' => 'card',
            'custom_fields' => [
                'card_number' => fake()->creditCardNumber(),
                'card_holder' => fake()->name(),
                'expiry' => fake()->creditCardExpirationDateString(),
                'cvv' => (string) fake()->randomNumber(4),
            ],
        ]);
    }
}
