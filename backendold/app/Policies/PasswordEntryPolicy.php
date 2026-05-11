<?php

namespace App\Policies;

use App\Models\PasswordEntry;
use App\Models\User;

class PasswordEntryPolicy
{
    public function view(User $user, PasswordEntry $entry): bool
    {
        return $user->id === $entry->user_id;
    }

    public function update(User $user, PasswordEntry $entry): bool
    {
        return $user->id === $entry->user_id;
    }

    public function delete(User $user, PasswordEntry $entry): bool
    {
        return $user->id === $entry->user_id;
    }
}
