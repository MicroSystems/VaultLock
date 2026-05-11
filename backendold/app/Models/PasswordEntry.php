<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Crypt;

class PasswordEntry extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'vault_id',
        'title',
        'username',
        'encrypted_password',
        'url',
        'encrypted_notes',
        'category',
        'is_favorite',
        'password_strength',
        'password_changed_at',
        'expires_at',
        'totp_secret',
        'custom_fields',
    ];

    protected $casts = [
        'is_favorite' => 'boolean',
        'password_changed_at' => 'datetime',
        'expires_at' => 'datetime',
        'custom_fields' => 'array',
    ];

    // Never expose encrypted data in default serialization
    protected $hidden = [
        'encrypted_password',
        'encrypted_notes',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function vault(): BelongsTo
    {
        return $this->belongsTo(Vault::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class, 'password_entry_tag');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(PasswordHistory::class)->orderByDesc('changed_at');
    }

    public function sharedLinks(): HasMany
    {
        return $this->hasMany(SharedPassword::class);
    }

    /**
     * Set and encrypt the password.
     */
    public function setPassword(string $plainPassword): void
    {
        $this->encrypted_password = Crypt::encryptString($plainPassword);
    }

    /**
     * Decrypt and return the password.
     */
    public function getDecryptedPassword(): string
    {
        return Crypt::decryptString($this->encrypted_password);
    }

    /**
     * Set and encrypt notes.
     */
    public function setNotes(?string $plainNotes): void
    {
        $this->encrypted_notes = $plainNotes ? Crypt::encryptString($plainNotes) : null;
    }

    /**
     * Decrypt and return notes.
     */
    public function getDecryptedNotes(): ?string
    {
        return $this->encrypted_notes ? Crypt::decryptString($this->encrypted_notes) : null;
    }

    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    public function scopeFavorites($query)
    {
        return $query->where('is_favorite', true);
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('title', 'like', "%{$term}%")
              ->orWhere('username', 'like', "%{$term}%")
              ->orWhere('url', 'like', "%{$term}%");
        });
    }
}
