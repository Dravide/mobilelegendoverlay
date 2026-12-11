<?php

use App\Models\Hero;
use App\Models\OverlayMatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

it('updates analysis state, increments state_version, and switches active scene to analysis', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $defaults = OverlayMatch::defaultAnalysisState();

    $defaults['blue']['counter_index'] = 1.4;
    $defaults['blue']['lineup_rating'] = 8.2;
    $defaults['blue']['draft_identity'] = 'EARLY SNOWBALL';
    $defaults['blue']['total_used'] = '15X';
    $defaults['blue']['winrate'] = '66.7%';
    $defaults['blue']['spells'][0] = 'vengeance';
    $defaults['blue']['lanes'][0] = 'EXP';
    $defaults['blue']['metrics']['early_mid'] = 9.1;

    $defaults['red']['counter_index'] = -1.4;
    $defaults['red']['lineup_rating'] = 6.5;
    $defaults['red']['metrics']['control'] = 8.6;

    $response = $this->postJson(route('matches.analysis.update', $match), [
        'action' => 'update',
        'blue' => $defaults['blue'],
        'red' => $defaults['red'],
    ]);

    $response->assertOk()
        ->assertJsonPath('state_version', 2)
        ->assertJsonPath('match.active_scene', 'analysis')
        ->assertJsonPath('match.last_action.kind', 'analysis_update')
        ->assertJsonPath('match.analysis_state.blue.counter_index', 1.4)
        ->assertJsonPath('match.analysis_state.blue.draft_identity', 'EARLY SNOWBALL')
        ->assertJsonPath('match.analysis_state.blue.spells.0', 'vengeance')
        ->assertJsonPath('match.analysis_state.blue.metrics.early_mid', 9.1)
        ->assertJsonPath('match.analysis_state.red.metrics.control', 8.6);
});

it('auto calculates analysis ratings and resets back to defaults', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();

    $fighter = Hero::factory()->create(['role' => 'Fighter', 'lane' => 'EXP Lane', 'specialty' => 'Regen']);
    $assassin = Hero::factory()->create(['role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Burst']);
    $mage = Hero::factory()->create(['role' => 'Mage', 'lane' => 'Mid Lane', 'specialty' => 'Crowd Control']);
    $tank = Hero::factory()->create(['role' => 'Tank', 'lane' => 'Roam', 'specialty' => 'Initiator']);
    $marksman = Hero::factory()->create(['role' => 'Marksman', 'lane' => 'Gold Lane', 'specialty' => 'Push']);

    $draft = $match->draft_state;
    $draft['blue_picks'] = [$fighter->id, $assassin->id, $mage->id, $tank->id, $marksman->id];
    $draft['red_picks'] = [$tank->id, $tank->id, $mage->id, $tank->id, $fighter->id];
    $match->draft_state = $draft;
    $match->save();

    $calcResponse = $this->postJson(route('matches.analysis.update', $match), [
        'action' => 'auto_calculate',
    ]);

    $calcResponse->assertOk()
        ->assertJsonPath('match.active_scene', 'analysis')
        ->assertJsonPath('match.analysis_state.blue.lanes.0', 'EXP')
        ->assertJsonPath('match.analysis_state.blue.lanes.1', 'JGL')
        ->assertJsonPath('match.analysis_state.blue.spells.1', 'retribution');

    $resetResponse = $this->postJson(route('matches.analysis.update', $match), [
        'action' => 'reset',
    ]);

    $defaultBlue = OverlayMatch::defaultAnalysisState()['blue'];

    $resetResponse->assertOk()
        ->assertJsonPath('match.analysis_state.blue.lineup_rating', $defaultBlue['lineup_rating'])
        ->assertJsonPath('match.analysis_state.blue.draft_identity', $defaultBlue['draft_identity']);
});

it('rejects invalid battle spells and out-of-range metrics', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $defaults = OverlayMatch::defaultAnalysisState();

    $defaults['blue']['spells'][0] = 'invalid_spell';
    $defaults['blue']['metrics']['damage'] = 15;

    $this->postJson(route('matches.analysis.update', $match), [
        'action' => 'update',
        'blue' => $defaults['blue'],
        'red' => $defaults['red'],
    ])
        ->assertStatus(422)
        ->assertJsonValidationErrors([
            'blue.spells.0',
            'blue.metrics.damage',
        ]);
});
