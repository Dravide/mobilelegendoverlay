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
            $table->string('series_key', 36)->nullable()->after('slug');
            $table->string('event_logo_path')->nullable()->after('tournament_name');
            $table->string('sponsor_logo_path')->nullable()->after('event_logo_path');
            $table->string('blue_logo_path')->nullable()->after('red_team_name');
            $table->string('red_logo_path')->nullable()->after('blue_logo_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('overlay_matches', function (Blueprint $table) {
            $table->dropColumn([
                'series_key',
                'event_logo_path',
                'sponsor_logo_path',
                'blue_logo_path',
                'red_logo_path',
            ]);
        });
    }
};
