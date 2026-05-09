<?php

use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PasswordEntryController;
use App\Http\Controllers\Api\PasswordGeneratorController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\Api\VaultController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public routes
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:30,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:30,1');

// Email verification (signed URL, no auth required)
Route::get('/email/verify/{id}/{hash}', function (\Illuminate\Http\Request $request) {
    $user = \App\Models\User::findOrFail($request->id);

    if (! hash_equals((string) $request->hash, sha1($user->getEmailForVerification()))) {
        abort(403);
    }

    if ($user->hasVerifiedEmail()) {
        return response()->json(['message' => 'Email already verified.']);
    }

    $user->markEmailAsVerified();

    return response()->json(['message' => 'Email verified successfully.']);
})->middleware(['signed'])->name('verification.verify');

// Password strength check (public for registration UX)
Route::post('/passwords/check-strength', [PasswordGeneratorController::class, 'checkStrength'])
    ->middleware('throttle:60,1');

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/logout-all', [AuthController::class, 'logoutAll']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/sessions', [AuthController::class, 'sessions']);
    Route::delete('/sessions/{tokenId}', [AuthController::class, 'revokeSession']);

    // Password Generator
    Route::post('/passwords/generate', [PasswordGeneratorController::class, 'generate'])
        ->middleware('throttle:60,1');

    // Password Entries
    Route::get('/passwords', [PasswordEntryController::class, 'index']);
    Route::post('/passwords', [PasswordEntryController::class, 'store']);
    Route::get('/passwords/trash', [PasswordEntryController::class, 'trash']);
    Route::post('/passwords/import', [PasswordEntryController::class, 'importCsv']);
    Route::get('/passwords/export', [PasswordEntryController::class, 'exportCsv']);
    Route::get('/passwords/{passwordEntry}', [PasswordEntryController::class, 'show']);
    Route::put('/passwords/{passwordEntry}', [PasswordEntryController::class, 'update']);
    Route::delete('/passwords/{passwordEntry}', [PasswordEntryController::class, 'destroy']);
    Route::post('/passwords/{id}/restore', [PasswordEntryController::class, 'restore']);
    Route::get('/passwords/{passwordEntry}/reveal', [PasswordEntryController::class, 'reveal'])
        ->middleware('throttle:30,1');
    Route::get('/passwords/{passwordEntry}/history', [PasswordEntryController::class, 'history']);
    Route::post('/passwords/{passwordEntry}/favorite', [PasswordEntryController::class, 'toggleFavorite']);

    // Vaults
    Route::get('/vaults', [VaultController::class, 'index']);
    Route::post('/vaults', [VaultController::class, 'store']);
    Route::put('/vaults/{vault}', [VaultController::class, 'update']);
    Route::delete('/vaults/{vault}', [VaultController::class, 'destroy']);

    // Tags
    Route::get('/tags', [TagController::class, 'index']);
    Route::post('/tags', [TagController::class, 'store']);
    Route::put('/tags/{tag}', [TagController::class, 'update']);
    Route::delete('/tags/{tag}', [TagController::class, 'destroy']);

    // Audit Logs
    Route::get('/audit-logs', [AuditLogController::class, 'index']);
    Route::get('/audit-logs/stats', [AuditLogController::class, 'stats']);
});
