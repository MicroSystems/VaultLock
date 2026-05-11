<?php

namespace Tests\Feature;

use App\Models\PasswordEntry;
use App\Models\User;
use App\Models\Vault;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PasswordEntryTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Vault $vault;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->vault = Vault::factory()->create(['user_id' => $this->user->id]);
    }

    public function test_can_create_login_entry_with_password(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/passwords', [
                'title' => 'Test Login',
                'username' => 'test@example.com',
                'password' => 'securepassword123',
                'url' => 'https://example.com',
                'category' => 'login',
                'vault_id' => $this->vault->id,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.title', 'Test Login')
            ->assertJsonPath('data.username', 'test@example.com');

        $this->assertDatabaseHas('password_entries', [
            'title' => 'Test Login',
            'user_id' => $this->user->id,
        ]);
    }

    public function test_can_create_api_key_entry_without_password(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/passwords', [
                'title' => 'OpenAI API Key',
                'category' => 'api_key',
                'vault_id' => $this->vault->id,
                'custom_fields' => [
                    'api_key_value' => 'sk-abc123xyz',
                    'api_key_prefix' => 'Bearer',
                ],
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.title', 'OpenAI API Key')
            ->assertJsonPath('data.category', 'api_key');

        $this->assertDatabaseHas('password_entries', [
            'title' => 'OpenAI API Key',
            'category' => 'api_key',
            'user_id' => $this->user->id,
        ]);
    }

    public function test_can_create_credit_card_entry_without_password(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/passwords', [
                'title' => 'Visa Card',
                'category' => 'card',
                'vault_id' => $this->vault->id,
                'custom_fields' => [
                    'card_number' => '4242424242424242',
                    'card_holder' => 'John Doe',
                    'expiry' => '12/25',
                    'cvv' => '123',
                ],
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.title', 'Visa Card')
            ->assertJsonPath('data.category', 'card');

        $this->assertDatabaseHas('password_entries', [
            'title' => 'Visa Card',
            'category' => 'card',
            'user_id' => $this->user->id,
        ]);
    }

    public function test_login_entry_requires_password(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/passwords', [
                'title' => 'Login Without Password',
                'category' => 'login',
                'vault_id' => $this->vault->id,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['password']);
    }

    public function test_requires_authentication(): void
    {
        $response = $this->postJson('/api/passwords', [
            'title' => 'Test Entry',
            'category' => 'login',
            'password' => 'password123',
        ]);

        $response->assertStatus(401);
    }

    public function test_can_list_password_entries(): void
    {
        PasswordEntry::factory()->count(3)->create([
            'user_id' => $this->user->id,
            'vault_id' => $this->vault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/passwords');

        $response->assertStatus(200)
            ->assertJsonCount(3, 'data');
    }

    public function test_returns_only_own_entries(): void
    {
        PasswordEntry::factory()->count(2)->create([
            'user_id' => $this->user->id,
            'vault_id' => $this->vault->id,
        ]);

        $otherUser = User::factory()->create();
        $otherVault = Vault::factory()->create(['user_id' => $otherUser->id]);
        PasswordEntry::factory()->count(3)->create([
            'user_id' => $otherUser->id,
            'vault_id' => $otherVault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/passwords');

        $response->assertStatus(200)
            ->assertJsonCount(2, 'data');
    }

    public function test_can_show_own_entry(): void
    {
        $entry = PasswordEntry::factory()->create([
            'user_id' => $this->user->id,
            'vault_id' => $this->vault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/passwords/{$entry->id}");

        $response->assertStatus(200)
            ->assertJsonPath('data.id', $entry->id);
    }

    public function test_cannot_show_other_users_entry(): void
    {
        $otherUser = User::factory()->create();
        $otherVault = Vault::factory()->create(['user_id' => $otherUser->id]);
        $entry = PasswordEntry::factory()->create([
            'user_id' => $otherUser->id,
            'vault_id' => $otherVault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson("/api/passwords/{$entry->id}");

        $response->assertStatus(403);
    }

    public function test_can_update_own_entry(): void
    {
        $entry = PasswordEntry::factory()->create([
            'user_id' => $this->user->id,
            'vault_id' => $this->vault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/passwords/{$entry->id}", [
                'title' => 'Updated Title',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.title', 'Updated Title');

        $this->assertDatabaseHas('password_entries', [
            'id' => $entry->id,
            'title' => 'Updated Title',
        ]);
    }

    public function test_cannot_update_other_users_entry(): void
    {
        $otherUser = User::factory()->create();
        $otherVault = Vault::factory()->create(['user_id' => $otherUser->id]);
        $entry = PasswordEntry::factory()->create([
            'user_id' => $otherUser->id,
            'vault_id' => $otherVault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/passwords/{$entry->id}", [
                'title' => 'Hacked Title',
            ]);

        $response->assertStatus(403);
    }

    public function test_can_delete_own_entry(): void
    {
        $entry = PasswordEntry::factory()->create([
            'user_id' => $this->user->id,
            'vault_id' => $this->vault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->deleteJson("/api/passwords/{$entry->id}");

        $response->assertStatus(200);

        $this->assertSoftDeleted('password_entries', [
            'id' => $entry->id,
        ]);
    }

    public function test_cannot_delete_other_users_entry(): void
    {
        $otherUser = User::factory()->create();
        $otherVault = Vault::factory()->create(['user_id' => $otherUser->id]);
        $entry = PasswordEntry::factory()->create([
            'user_id' => $otherUser->id,
            'vault_id' => $otherVault->id,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->deleteJson("/api/passwords/{$entry->id}");

        $response->assertStatus(403);
    }

    public function test_can_toggle_favorite(): void
    {
        $entry = PasswordEntry::factory()->create([
            'user_id' => $this->user->id,
            'vault_id' => $this->vault->id,
            'is_favorite' => false,
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson("/api/passwords/{$entry->id}/favorite");

        $response->assertStatus(200)
            ->assertJsonPath('is_favorite', true);

        $entry->refresh();
        $this->assertTrue($entry->is_favorite);
    }
}