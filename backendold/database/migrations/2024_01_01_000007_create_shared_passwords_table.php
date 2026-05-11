<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shared_passwords', function (Blueprint $table) {
            $table->id();
            $table->foreignId('password_entry_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shared_by')->constrained('users')->cascadeOnDelete();
            $table->foreignId('shared_with')->nullable()->constrained('users')->nullOnDelete();
            $table->string('token', 64)->unique(); // unique share token
            $table->boolean('is_public_link')->default(false);
            $table->timestamp('expires_at')->nullable();
            $table->integer('max_views')->nullable();
            $table->integer('view_count')->default(0);
            $table->boolean('can_copy')->default(true);
            $table->timestamps();

            $table->index('token');
            $table->index('shared_by');
            $table->index('shared_with');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shared_passwords');
    }
};
