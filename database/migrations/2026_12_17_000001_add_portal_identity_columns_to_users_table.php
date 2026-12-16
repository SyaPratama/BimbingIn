<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->uuid('public_uuid')->nullable()->after('id');
            $table->string('identity_number', 32)->nullable()->after('name');
            $table->string('portal_role', 32)->nullable()->after('identity_number');
            $table->string('department', 120)->default('Unassigned')->after('portal_role');
            $table->string('avatar_path')->nullable()->after('department');
            $table->boolean('is_active')->default(true)->after('avatar_path');
            $table->timestamp('password_changed_at')->nullable()->after('is_active');
        });

        DB::table('users')
            ->select('id')
            ->orderBy('id')
            ->eachById(function (object $user): void {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['public_uuid' => (string) Str::uuid7()]);
            });

        Schema::table('users', function (Blueprint $table): void {
            $table->uuid('public_uuid')->nullable(false)->change();
            $table->unique('public_uuid');
            $table->unique('identity_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique('users_identity_number_unique');
            $table->dropUnique('users_public_uuid_unique');
            $table->dropColumn([
                'public_uuid',
                'identity_number',
                'portal_role',
                'department',
                'avatar_path',
                'is_active',
                'password_changed_at',
            ]);
        });
    }
};
