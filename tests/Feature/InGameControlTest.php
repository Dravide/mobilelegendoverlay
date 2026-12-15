<?php

use App\Models\OverlayMatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

it('updates ingame stats with turret and non-negative clamping', function () {
    $match = OverlayMatch::firstOrCreateDefault();

    $this->postJson(route('matches.ingame.update', $match), [
        'action' => 'stat_delta',
        'side' => 'blue',
        'stat' => 'kills',
        'delta' => -5,
    ])
        ->assertOk()
        ->assertJsonPath('match.ingame_state.blue.kills', 0);

    $this->postJson(route('matches.ingame.update', $match), [
        'action' => 'stat_delta',
        'side' => 'red',
        'stat' => 'turrets',
        'delta' => 15,
    ])
        ->assertOk()
        ->assertJsonPath('match.ingame_state.red.turrets', 9);

    $this->postJson(route('matches.ingame.update', $match), [
        'action' => 'set_gold',
        'side' => 'blue',
        'gold' => 34200,
    ])
        ->assertOk()
        ->assertJsonPath('match.ingame_state.blue.gold', 34200);
});

it('triggers and clears ingame event banner and roster status', function () {
    $match = OverlayMatch::firstOrCreateDefault();

    $this->postJson(route('matches.ingame.update', $match), [
        'action' => 'event_trigger',
        'team' => 'blue',
        'title' => 'LORD SLAIN',
    ])
        ->assertOk()
        ->assertJsonPath('match.active_scene', 'ingame')
        ->assertJsonPath('match.ingame_state.active_event.title', 'LORD SLAIN')
        ->assertJsonPath('match.ingame_state.active_event.team', 'blue');

    $this->postJson(route('matches.ingame.update', $match), [
        'action' => 'roster_status',
        'side' => 'red',
        'index' => 2,
        'field' => 'ko',
        'value' => true,
    ])
        ->assertOk()
        ->assertJsonPath('match.ingame_state.red_status.2.ko', true);

    $this->postJson(route('matches.ingame.update', $match), [
        'action' => 'event_clear',
    ])
        ->assertOk()
        ->assertJsonPath('match.ingame_state.active_event', null);
});

it('updates match info and swaps team sides', function () {
    $match = OverlayMatch::firstOrCreateDefault();

    $this->patchJson(route('matches.info.update', $match), [
        'tournament_name' => 'MPL ID S15',
        'series_format' => 'BO5',
        'game_number' => 2,
        'blue_team_name' => 'ONIC',
        'red_team_name' => 'RRQ',
        'blue_coach_name' => 'Yeb',
        'red_coach_name' => 'Khezcute',
        'blue_series_score' => 1,
        'red_series_score' => 0,
        'blue_players' => ['Lutpiii', 'Kairi', 'Sanz', 'CW', 'Kiboy'],
        'red_players' => ['Dyrennn', 'Sutsujin', 'Rinz', 'Skylar', 'Idok'],
    ])
        ->assertOk()
        ->assertJsonPath('match.tournament_name', 'MPL ID S15')
        ->assertJsonPath('match.blue_team_name', 'ONIC')
        ->assertJsonPath('match.red_team_name', 'RRQ')
        ->assertJsonPath('match.draft_state.blue_coach_name', 'Yeb')
        ->assertJsonPath('match.draft_state.red_coach_name', 'Khezcute');

    $this->patchJson(route('matches.info.update', $match), [
        'swap_sides' => true,
    ])
        ->assertOk()
        ->assertJsonPath('match.blue_team_name', 'RRQ')
        ->assertJsonPath('match.red_team_name', 'ONIC')
        ->assertJsonPath('match.blue_series_score', 0)
        ->assertJsonPath('match.red_series_score', 1)
        ->assertJsonPath('match.blue_players.0', 'Dyrennn')
        ->assertJsonPath('match.draft_state.blue_coach_name', 'Khezcute')
        ->assertJsonPath('match.draft_state.red_coach_name', 'Yeb');
});

test('switching scene to ingame starts match clock automatically', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();

    $response = $this->postJson(route('matches.draft.action', $match), [
        'action' => 'set_scene',
        'scene' => 'ingame',
    ])->assertOk();

    $response
        ->assertJsonPath('match.active_scene', 'ingame')
        ->assertJsonPath('match.ingame_state.clock_running', true);

    expect($response->json('match.ingame_state.clock_updated_at'))->not->toBeNull();
});
