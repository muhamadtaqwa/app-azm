<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->json('planner_settings')->nullable());
        Schema::create('worship_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            $t->boolean('night')->default(false);
            $t->boolean('duha')->default(false);
            $t->boolean('ratib')->default(false);
            $t->boolean('skip_ratib')->default(false);
            $t->unsignedInteger('pages')->nullable();
            $t->string('status', 16)->default('draft');
            $t->text('note')->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'date']);
        });
        Schema::create('reflections', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('kind', 20);
            $t->unsignedTinyInteger('period');
            $t->json('answers');
            $t->timestamps();
            $t->unique(['user_id', 'kind', 'period']);
        });
        Schema::create('ledger_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->date('date');
            $t->string('kind', 24);
            $t->string('category', 32);
            $t->unsignedBigInteger('amount');
            $t->string('detail', 180)->nullable();
            $t->text('note')->nullable();
            $t->timestamps();
            $t->index(['user_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_entries');
        Schema::dropIfExists('reflections');
        Schema::dropIfExists('worship_entries');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('planner_settings'));
    }
};
