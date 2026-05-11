<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Crypt;

class PasswordHistory extends Model
{
    protected $fillable = [
        'password_entry_id',
        'user_id',
        'encrypted_password',
        'password_strength',
        'changed_at',
    ];

    protected $hidden = ['encrypted_password'];

    protected $casts = [
        'changed_at' => 'datetime',
    ];

    public function passwordEntry(): BelongsTo
    {
        return $this->belongsTo(PasswordEntry::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getDecryptedPassword(): string
    {
        return Crypt::decryptString($this->encrypted_password);
    }
}
