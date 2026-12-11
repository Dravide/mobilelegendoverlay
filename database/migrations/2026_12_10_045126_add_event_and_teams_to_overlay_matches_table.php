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
        Schema::table('overlay_matches', function (Blueprint $table) {
            $table->foreignId('tournament_event_id')->nullable()->after('id')->constrained('events')->nullOnDelete();
            $table->string('label')->default('Live Match')->after('tournament_name');
            $table->string('status', 20)->default('live')->after('game_number');
            $table->foreignId('blue_team_id')->nullable()->after('blue_team_name')->constrained('teams')->nullOnDelete();
            $table->foreignId('red_team_id')->nullable()->after('red_team_name')->constrained('teams')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('overlay_matches', function (Blueprint $table) {
            $table->dropConstrainedForeignId('red_team_id');
            $table->dropConstrainedForeignId('blue_team_id');
            $table->dropConstrainedForeignId('tournament_event_id');
            $table->dropColumn(['label', 'status']);
        });
    }
};
