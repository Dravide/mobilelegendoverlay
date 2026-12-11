<?php

namespace Database\Factories;

use App\Models\Team;
use App\Models\TournamentEvent;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Team>
 */
class TeamFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'Team '.fake()->unique()->word();

        return [
            'tournament_event_id' => TournamentEvent::factory(),
            'name' => $name,
            'tag' => Str::upper(Str::substr(preg_replace('/[^A-Za-z]/', '', $name) ?: 'TM', 0, 3)),
            'coach_name' => 'Coach '.fake()->firstName(),
            'logo_path' => null,
            'players' => [
                fake()->firstName(),
                fake()->firstName(),
                fake()->firstName(),
                fake()->firstName(),
                fake()->firstName(),
            ],
        ];
    }
}
