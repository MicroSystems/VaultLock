<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\PasswordEntry;
use App\Models\PasswordHistory;
use App\Models\User;
use App\Models\Vault;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class PasswordVaultService
{
    public function __construct(
        private PasswordGeneratorService $generator
    ) {}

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

            if (!empty($data['password'])) {
                $entry->password_strength = $this->generator->calculateStrength($data['password']);
                $entry->password_changed_at = now();
                $entry->setPassword($data['password']);
            }

            $entry->setNotes($data['notes'] ?? null);
            $entry->save();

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

    public function updateEntry(User $user, PasswordEntry $entry, array $data): PasswordEntry
    {
        return DB::transaction(function () use ($user, $entry, $data) {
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
                $tagModel = $user->tags()->firstOrCreate(
                    ['name' => $tag],
                    ['color' => '#' . substr(md5($tag), 0, 6)]
                );
                $tagIds[] = $tagModel->id;
            }
        }
        return $tagIds;
    }

    public function importFromCsv(User $user, Vault $vault, array $rows): array
    {
        $imported = 0;
        $errors = [];
        $skipped = [];

        // Map Bitwarden/Various CSV formats
        $fieldMap = [
            'name' => 'title',
            'login_password' => 'password',
            'login_username' => 'username',
            'login_uri' => 'url',
            'uri' => 'url',
            'notes' => 'notes',
            'type' => 'type',
        ];

        foreach ($rows as $index => $row) {
            try {
                $mappedRow = [];
                foreach ($row as $key => $value) {
                    $normalizedKey = strtolower(trim($key));
                    $mappedKey = $fieldMap[$normalizedKey] ?? $normalizedKey;
                    $mappedRow[$mappedKey] = $value;
                }

                // Skip entries without title
                if (empty($mappedRow['title'])) {
                    $skipped[] = "Row {$index}: missing title";
                    $errors[] = "Row {$index}: title is required";
                    continue;
                }

                // Determine category based on type
                $type = $mappedRow['type'] ?? 'login';
                $category = match ($type) {
                    'card' => 'card',
                    'identity' => 'identity',
                    'login' => 'login',
                    default => 'login',
                };

                // If it's a login, require password; otherwise allow without password
                if ($category === 'login' && empty(trim($mappedRow['password'] ?? ''))) {
                    // Convert to secure_note if no password
                    $category = 'secure_note';
                }

                $this->createEntry($user, $vault, [
                    'title' => trim($mappedRow['title']),
                    'username' => isset($mappedRow['username']) ? trim($mappedRow['username']) : null,
                    'password' => isset($mappedRow['password']) ? trim($mappedRow['password']) : null,
                    'url' => isset($mappedRow['url']) ? trim($mappedRow['url']) : null,
                    'notes' => isset($mappedRow['notes']) ? trim($mappedRow['notes']) : null,
                    'category' => $category,
                ]);

                $imported++;
            } catch (\Exception $e) {
                $errors[] = "Row {$index}: " . $e->getMessage();
            }
        }

        return ['imported' => $imported, 'errors' => $errors, 'skipped' => $skipped, 'total' => count($rows)];
    }
}