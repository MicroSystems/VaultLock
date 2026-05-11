<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\PasswordEntry;
use App\Models\PasswordHistory;
use App\Models\User;
use App\Models\Vault;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class PasswordVaultService
{
    public function __construct(
        private PasswordGeneratorService $generator
    ) {}

    /**
     * Create a new password entry with encryption.
     */
    public function createEntry(User $user, Vault $vault, array $data): PasswordEntry
    {
        return DB::transaction(function () use ($user, $vault, $data) {
            $entry = new PasswordEntry();
            $entry->user_id = $user->id;
            $entry->vault_id = $vault->id;
            $entry->title = $data['title'];
            $entry->username = $data['username'] ?? null;
            $entry->url = $data['url'] ?? null;
            $entry->category = $data['category'] ?? 'login';
            $entry->is_favorite = $data['is_favorite'] ?? false;
            $entry->expires_at = $data['expires_at'] ?? null;
            $entry->custom_fields = $data['custom_fields'] ?? null;

            // Only set password if provided (not for API keys, cards, etc.)
            if (!empty($data['password'])) {
                $entry->password_strength = $this->generator->calculateStrength($data['password']);
                $entry->password_changed_at = now();
                $entry->setPassword($data['password']);
            }

            $entry->setNotes($data['notes'] ?? null);
            $entry->save();

            // Attach tags
            if (!empty($data['tags'])) {
                $tagIds = $this->resolveTagIds($user, $data['tags']);
                $entry->tags()->sync($tagIds);
            }

            AuditLog::record(
                'password_created',
                $user->id,
                PasswordEntry::class,
                $entry->id,
                ['title' => $entry->title]
            );

            return $entry->load('tags', 'vault');
        });
    }

    /**
     * Update a password entry with history tracking.
     */
    public function updateEntry(User $user, PasswordEntry $entry, array $data): PasswordEntry
    {
        return DB::transaction(function () use ($user, $entry, $data) {
            // Track password history if password changed
            if (isset($data['password']) && !empty($data['password'])) {
                PasswordHistory::create([
                    'password_entry_id' => $entry->id,
                    'user_id' => $user->id,
                    'encrypted_password' => $entry->encrypted_password,
                    'password_strength' => $entry->password_strength,
                    'changed_at' => $entry->password_changed_at ?? $entry->updated_at,
                ]);

                $entry->setPassword($data['password']);
                $entry->password_strength = $this->generator->calculateStrength($data['password']);
                $entry->password_changed_at = now();
            }

            $entry->title = $data['title'] ?? $entry->title;
            $entry->username = $data['username'] ?? $entry->username;
            $entry->url = $data['url'] ?? $entry->url;
            $entry->category = $data['category'] ?? $entry->category;

            // Handle vault_id assignment
            if (array_key_exists('vault_id', $data)) {
                $entry->vault_id = $data['vault_id'];
            }

            $entry->is_favorite = $data['is_favorite'] ?? $entry->is_favorite;
            $entry->expires_at = array_key_exists('expires_at', $data) ? $data['expires_at'] : $entry->expires_at;
            $entry->custom_fields = $data['custom_fields'] ?? $entry->custom_fields;

            if (array_key_exists('notes', $data)) {
                $entry->setNotes($data['notes']);
            }

            $entry->save();

            if (array_key_exists('tags', $data)) {
                $tagIds = $this->resolveTagIds($user, $data['tags'] ?? []);
                $entry->tags()->sync($tagIds);
            }

            AuditLog::record(
                'password_updated',
                $user->id,
                PasswordEntry::class,
                $entry->id,
                ['title' => $entry->title]
            );

            return $entry->fresh(['tags', 'vault']);
        });
    }

    /**
     * Decrypt and return the password (logged action).
     */
    public function revealPassword(User $user, PasswordEntry $entry): string
    {
        AuditLog::record(
            'password_revealed',
            $user->id,
            PasswordEntry::class,
            $entry->id,
            ['title' => $entry->title],
            'medium'
        );

        return $entry->getDecryptedPassword();
    }

    /**
     * List entries with filtering, search, and pagination.
     */
    public function listEntries(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = PasswordEntry::where('user_id', $user->id)
            ->with(['tags', 'vault']);

        if (!empty($filters['search'])) {
            $query->search($filters['search']);
        }

        if (!empty($filters['vault_id'])) {
            $query->where('vault_id', $filters['vault_id']);
        }

        if (!empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }

        if (!empty($filters['tag_id'])) {
            $query->whereHas('tags', fn ($q) => $q->where('tags.id', $filters['tag_id']));
        }

        if (isset($filters['favorites']) && $filters['favorites']) {
            $query->favorites();
        }

        $sortBy = $filters['sort_by'] ?? 'updated_at';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $allowedSorts = ['title', 'created_at', 'updated_at', 'password_strength', 'url'];

        if (in_array($sortBy, $allowedSorts)) {
            $query->orderBy($sortBy, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        return $query->paginate($filters['per_page'] ?? 20);
    }

    private function resolveTagIds(User $user, array $tags): array
    {
        $tagIds = [];
        foreach ($tags as $tag) {
            if (is_numeric($tag)) {
                $tagIds[] = (int) $tag;
            } else {
                // Create tag if it doesn't exist
                $tagModel = $user->tags()->firstOrCreate(
                    ['name' => $tag],
                    ['color' => '#' . substr(md5($tag), 0, 6)]
                );
                $tagIds[] = $tagModel->id;
            }
        }
        return $tagIds;
    }

    /**
     * Import passwords from CSV.
     */
    public function importFromCsv(User $user, Vault $vault, array $rows): array
    {
        $imported = 0;
        $errors = [];
        $skipped = [];

        \Illuminate\Support\Facades\Log::error('CSV IMPORT START', ['row_count' => count($rows)]);

        $fieldMap = [
            'name' => 'title',
            'login_password' => 'password',
            'login_username' => 'username',
            'login_uri' => 'url',
            'notes' => 'notes',
        ];

        foreach ($rows as $index => $row) {
            try {
                // Normalize keys to lowercase and map CSV fields to DB fields
                $mappedRow = [];
                foreach ($row as $key => $value) {
                    $normalizedKey = strtolower(trim($key));
                    $mappedKey = $fieldMap[$normalizedKey] ?? $normalizedKey;
                    $mappedRow[$mappedKey] = $value;
                }

                \Illuminate\Support\Facades\Log::error('Processing row ' . $index, ['title' => $mappedRow['title'] ?? 'NONE', 'has_password' => !empty($mappedRow['password'])]);

                if (empty($mappedRow['title']) || empty($mappedRow['password'])) {
                    $skipped[] = "Row {$index}: title='{$mappedRow['title']}' password=" . (empty($mappedRow['password']) ? 'EMPTY' : 'present');
                    $errors[] = "Row {$index}: title and password are required";
                    continue;
                }

                $this->createEntry($user, $vault, [
                    'title' => $mappedRow['title'],
                    'username' => $mappedRow['username'] ?? $mappedRow['email'] ?? null,
                    'password' => $mappedRow['password'],
                    'url' => $mappedRow['url'] ?? $mappedRow['website'] ?? null,
                    'notes' => $mappedRow['notes'] ?? null,
                    'category' => 'login',
                ]);

                $imported++;
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('CSV IMPORT ERROR row ' . $index, ['error' => $e->getMessage()]);
                $errors[] = "Row {$index}: " . $e->getMessage();
            }
        }

        \Illuminate\Support\Facades\Log::error('CSV IMPORT END', [
            'total_rows' => count($rows),
            'imported' => $imported,
            'errors' => $errors,
            'skipped' => $skipped,
        ]);

        return ['imported' => $imported, 'errors' => $errors, 'skipped' => $skipped, 'total' => count($rows)];
    }
}
