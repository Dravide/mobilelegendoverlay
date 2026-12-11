<?php

use App\Models\Hero;
use App\Models\MatchGame;
use App\Models\OverlayMatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

test('operator can save mlbb matchId per game and switch victory overlay between game 1, 2, 3', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $aamon = Hero::factory()->create(['external_id' => 109, 'name' => 'Aamon']);
    $hylos = Hero::factory()->create(['external_id' => 49, 'name' => 'Hylos']);

    Http::fake([
        'https://sg-api.mobilelegends.com/matchTools/v1/getMatchUrl*' => Http::response([
            'code' => 0,
            'message' => 'OK',
            'data' => [
                'name' => 'MLBB Game 20261211',
                'status' => 'result',
                'battleData' => [
                    'win_camp' => 2,
                    'blue_camp_kill' => 1,
                    'red_camp_kill' => 0,
                    'battleidStr' => '637795902154344995',
                    'end_time' => '2026-12-11 06:37:51',
                    'game_time' => 90,
                    'player_list' => [
                        [
                            'name' => 'iNoobiee',
                            'camp' => 1,
                            'heroid' => 109,
                            'battle_skill_id' => 20020,
                            'kill_num' => 0,
                            'dead_num' => 1,
                            'assist_num' => 0,
                            'gold_total' => 547,
                            'max_level' => 2,
                            'score' => 6,
                            'grade' => 3,
                            'is_mvp' => false,
                            'hero_hurt' => 74,
                            'hero_hurt_rate' => 100,
                            'hurted' => 2750,
                            'hurted_rate' => 100,
                            'tower_hurt' => 0,
                            'tower_hurt_rate' => 0,
                            'destroy_Tower_num' => 0,
                            'fight_rate' => 0,
                            'equip_list' => [0, 0, 0, 0, 0, 0],
                        ],
                        [
                            'name' => 'MaxGaming',
                            'camp' => 2,
                            'heroid' => 49,
                            'battle_skill_id' => 20050,
                            'kill_num' => 1,
                            'dead_num' => 0,
                            'assist_num' => 0,
                            'gold_total' => 954,
                            'max_level' => 3,
                            'score' => 9,
                            'grade' => 1,
                            'is_mvp' => true,
                            'hero_hurt' => 2394,
                            'hero_hurt_rate' => 100,
                            'hurted' => 115,
                            'hurted_rate' => 100,
                            'tower_hurt' => 0,
                            'tower_hurt_rate' => 0,
                            'destroy_Tower_num' => 0,
                            'fight_rate' => 100,
                            'equip_list' => [3562, 0, 0, 0, 0, 0],
                        ],
                        [
                            'name' => '',
                            'camp' => 0,
                            'heroid' => 0,
                        ],
                    ],
                ],
            ],
        ], 200),
    ]);

    // Paste full URL for Game 1 and raw matchId for Game 2.
    $res1 = $this->postJson(route('matches.games.mlbb_result', $match), [
        'game_number' => 1,
        'match_id' => 'https://sg-api.mobilelegends.com/matchTools/v1/getMatchUrl?matchId=6b1c08e8292f5c4430fe5749&_t=1796999807796',
    ])->assertOk();

    $res1
        ->assertJsonPath('mlbb_match_id', '6b1c08e8292f5c4430fe5749')
        ->assertJsonPath('match.series_games.0.game_number', 1)
        ->assertJsonPath('match.series_games.0.mlbb_match_id', '6b1c08e8292f5c4430fe5749')
        ->assertJsonPath('match.series_games.0.post_match_data.winner_side', 'red')
        ->assertJsonPath('match.series_games.0.post_match_data.blue_players.0.local_hero_id', $aamon->id)
        ->assertJsonPath('match.series_games.0.post_match_data.red_players.0.local_hero_id', $hylos->id)
        ->assertJsonPath('match.series_games.0.post_match_data.red_players.0.is_mvp', true);

    $this->postJson(route('matches.games.mlbb_result', $match), [
        'game_number' => 2,
        'match_id' => '7c2d19f9303e6d5541af6850',
    ])->assertOk();

    expect(MatchGame::query()->where('series_key', $match->fresh()->series_key)->count())->toBe(2);

    // Switch victory overlay to display Game 1, then Game 2, then back to main Victory screen.
    $this->postJson(route('matches.game.update', $match), [
        'action' => 'set_victory_game',
        'game_number' => 1,
    ])->assertOk()
        ->assertJsonPath('match.active_scene', 'victory')
        ->assertJsonPath('match.victory_game_number', 1);

    $this->postJson(route('matches.game.update', $match), [
        'action' => 'set_victory_game',
        'game_number' => 2,
    ])->assertOk()
        ->assertJsonPath('match.victory_game_number', 2);

    $this->postJson(route('matches.game.update', $match), [
        'action' => 'set_victory_game',
        'game_number' => null,
    ])->assertOk()
        ->assertJsonPath('match.victory_game_number', null);
});

test('invalid mlbb matchId returns validation error', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();

    $this->postJson(route('matches.games.mlbb_result', $match), [
        'game_number' => 1,
        'match_id' => 'bad',
    ])->assertStatus(422);
});
