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
            $table->json('analysis_state')->nullable()->after('ingame_state');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('overlay_matches', function (Blueprint $table) {
            $table->dropColumn('analysis_state');
        });
    }
};
