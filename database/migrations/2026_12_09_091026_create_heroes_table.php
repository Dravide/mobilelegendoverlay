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
        Schema::create('heroes', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('external_id')->nullable()->unique();
            $table->string('name')->index();
            $table->string('slug')->unique();
            $table->string('role')->index();
            $table->string('secondary_role')->nullable();
            $table->string('lane')->nullable();
            $table->string('specialty')->nullable();
            $table->string('portrait_url')->nullable();
            $table->string('wallpaper_url')->nullable();
            $table->json('raw_payload')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('heroes');
    }
};
