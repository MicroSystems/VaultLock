<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('password_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vault_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('username')->nullable();
            $table->text('encrypted_password'); // AES-256 encrypted
            $table->string('url')->nullable();
            $table->text('encrypted_notes')->nullable(); // AES-256 encrypted
            $table->string('category')->default('login'); // login, card, identity, secure_note, etc.
            $table->boolean('is_favorite')->default(false);
            $table->integer('password_strength')->default(0); // 0-100
            $table->timestamp('password_changed_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->string('totp_secret')->nullable(); // For 2FA entries
            $table->json('custom_fields')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('user_id');
            $table->index('vault_id');
            $table->index('category');
            $table->index('is_favorite');
            $table->fullText('title'); // For fast search
        });

        // Pivot table for password_entries <-> tags
        Schema::create('password_entry_tag', function (Blueprint $table) {
            $table->foreignId('password_entry_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['password_entry_id', 'tag_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('password_entry_tag');
        Schema::dropIfExists('password_entries');
    }
};
