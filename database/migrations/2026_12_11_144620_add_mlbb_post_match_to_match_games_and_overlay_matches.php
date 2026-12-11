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
        Schema::table('match_games', function (Blueprint $table): void {
            $table->string('mlbb_match_id')->nullable()->after('winner');
            $table->json('post_match_data')->nullable()->after('mlbb_match_id');
        });

        Schema::table('overlay_matches', function (Blueprint $table): void {
            $table->unsignedTinyInteger('victory_game_number')->nullable()->after('active_scene');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('match_games', function (Blueprint $table): void {
            $table->dropColumn(['mlbb_match_id', 'post_match_data']);
        });

        Schema::table('overlay_matches', function (Blueprint $table): void {
            $table->dropColumn('victory_game_number');
        });
    }
};
