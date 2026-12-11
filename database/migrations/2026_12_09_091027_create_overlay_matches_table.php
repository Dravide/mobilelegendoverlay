<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('overlay_matches', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('tournament_name')->default('[NAMA TURNAMEN]');
            $table->string('series_format', 10)->default('BO3');
            $table->unsignedTinyInteger('game_number')->default(1);
            $table->string('active_scene', 20)->default('draft');
            $table->string('blue_team_name')->default('[TEAM A]');
            $table->string('red_team_name')->default('[TEAM B]');
            $table->unsignedTinyInteger('blue_series_score')->default(0);
            $table->unsignedTinyInteger('red_series_score')->default(0);
            $table->json('blue_players');
            $table->json('red_players');
            $table->json('draft_state');
            $table->json('ingame_state');
            $table->json('last_action')->nullable();
            $table->unsignedInteger('state_version')->default(1);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('overlay_matches');
    }
};
