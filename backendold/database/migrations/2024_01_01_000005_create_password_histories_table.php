<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('password_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('password_entry_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('encrypted_password'); // historical encrypted password
            $table->integer('password_strength')->default(0);
            $table->timestamp('changed_at');
            $table->timestamps();

            $table->index('password_entry_id');
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('password_histories');
    }
};
