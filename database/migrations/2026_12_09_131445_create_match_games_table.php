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
        Schema::create('match_games', function (Blueprint $table) {
            $table->id();
            $table->foreignId('overlay_match_id')->constrained('overlay_matches')->cascadeOnDelete();
            $table->string('series_key', 36);
            $table->string('event_slug', 160)->index();
            $table->string('event_name');
            $table->unsignedTinyInteger('game_number');
            $table->string('blue_team_name');
            $table->string('red_team_name');
            $table->json('blue_players');
            $table->json('red_players');
            $table->json('blue_bans');
            $table->json('red_bans');
            $table->json('blue_picks');
            $table->json('red_picks');
            $table->string('winner', 10)->nullable();
            $table->timestamp('locked_at')->nullable();
            $table->timestamps();

            $table->unique(['series_key', 'game_number']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('match_games');
    }
};
