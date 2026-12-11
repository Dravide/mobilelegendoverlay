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
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('default_format', 10)->default('BO3');
            $table->string('sponsor_name')->nullable();
            $table->string('event_logo_path')->nullable();
            $table->string('sponsor_logo_path')->nullable();
            $table->string('status', 20)->default('active');
            $table->unsignedBigInteger('active_match_id')->nullable()->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
