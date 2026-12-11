<?php

namespace Database\Factories;

use App\Models\OverlayMatch;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<OverlayMatch>
 */
class OverlayMatchFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'slug' => 'match-'.$this->faker->unique()->slug(2),
            'series_key' => (string) Str::uuid(),
            'tournament_name' => '[NAMA TURNAMEN]',
            'series_format' => 'BO3',
            'game_number' => 1,
            'active_scene' => 'draft',
            'blue_team_name' => '[TEAM A]',
            'red_team_name' => '[TEAM B]',
            'blue_series_score' => 0,
            'red_series_score' => 0,
            'blue_players' => OverlayMatch::defaultPlayers(),
            'red_players' => OverlayMatch::defaultPlayers(),
            'draft_state' => OverlayMatch::defaultDraftState(),
            'ingame_state' => OverlayMatch::defaultInGameState(),
            'last_action' => null,
            'state_version' => 1,
        ];
    }
}
