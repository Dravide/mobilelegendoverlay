<?php

namespace Database\Factories;

use App\Models\MatchGame;
use App\Models\OverlayMatch;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<MatchGame>
 */
class MatchGameFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $eventName = '[NAMA TURNAMEN]';

        return [
            'overlay_match_id' => OverlayMatch::factory(),
            'series_key' => (string) Str::uuid(),
            'event_slug' => Str::slug($eventName),
            'event_name' => $eventName,
            'game_number' => 1,
            'blue_team_name' => '[TEAM A]',
            'red_team_name' => '[TEAM B]',
            'blue_players' => OverlayMatch::defaultPlayers(),
            'red_players' => OverlayMatch::defaultPlayers(),
            'blue_bans' => [null, null, null, null, null],
            'red_bans' => [null, null, null, null, null],
            'blue_picks' => [null, null, null, null, null],
            'red_picks' => [null, null, null, null, null],
            'winner' => null,
            'locked_at' => now(),
        ];
    }
}
