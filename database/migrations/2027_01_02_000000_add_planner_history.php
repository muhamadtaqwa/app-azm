<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reflections', function (Blueprint $table) {
            $table->unsignedSmallInteger('year')->default(2027);
            $table->dropUnique(['user_id', 'kind', 'period']);
            $table->unique(['user_id', 'kind', 'year', 'period']);
        });

        Schema::create('planner_setting_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('effective_on');
            $table->json('settings');
            $table->unique(['user_id', 'effective_on']);
        });
    }

    public function down(): void
    {
        // The old unique key cannot represent reflections from multiple years.
        if (\Illuminate\Support\Facades\DB::table('reflections')->where('year', '!=', 2027)->exists()) {
            throw new RuntimeException('Restore a pre-migration backup to roll back multi-year reflections.');
        }

        Schema::table('reflections', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'kind', 'year', 'period']);
            $table->dropColumn('year');
            $table->unique(['user_id', 'kind', 'period']);
        });
        Schema::dropIfExists('planner_setting_versions');
    }
};
