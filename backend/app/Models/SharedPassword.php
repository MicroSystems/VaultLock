<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class SharedPassword extends Model
{
    protected $fillable = [
        'password_entry_id',
        'shared_by',
        'shared_with',
        'token',
        'is_public_link',
        'expires_at',
        'max_views',
        'view_count',
        'can_copy',
    ];

    protected $casts = [
        'is_public_link' => 'boolean',
        'can_copy' => 'boolean',
        'expires_at' => 'datetime',
    ];

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function ($model) {
            $model->token = Str::random(64);
        });
    }

    public function passwordEntry(): BelongsTo
    {
        return $this->belongsTo(PasswordEntry::class);
    }

    public function sharedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'shared_by');
    }

    public function sharedWith(): BelongsTo
    {
        return $this->belongsTo(User::class, 'shared_with');
    }

    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    public function isExhausted(): bool
    {
        return $this->max_views && $this->view_count >= $this->max_views;
    }

    public function isValid(): bool
    {
        return !$this->isExpired() && !$this->isExhausted();
    }
}
