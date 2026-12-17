<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('scheduling_idempotencies', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->string('operation', 64);
            $table->string('idempotency_key', 191);
            $table->char('request_hash', 64);
            $table->foreignUuid('guidance_session_id')->nullable()->constrained('guidance_sessions')->nullOnDelete();
            $table->timestamps();

            $table->unique(['actor_id', 'operation', 'idempotency_key']);
            $table->index(['guidance_session_id', 'operation']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('scheduling_idempotencies');
    }
};
