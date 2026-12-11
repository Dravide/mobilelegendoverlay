<?php

use App\Models\Hero;
use App\Models\MatchGame;
use App\Models\OverlayMatch;
use App\Models\TeamLogo;
use App\Models\TournamentEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

test('complete draft snapshots current game and reset removes unsaved snapshot', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $match->update([
        'tournament_name' => 'MPL ID S15',
        'blue_team_name' => 'ONIC',
        'red_team_name' => 'EVOS',
    ]);

    $heroes = Hero::factory()->count(4)->create()->values();

    $this->postJson(route('matches.draft.assign', $match), [
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
        'hero_id' => $heroes[0]->id,
    ])->assertOk();

    $this->postJson(route('matches.draft.assign', $match), [
        'team' => 'red',
        'slot_type' => 'ban',
        'slot_index' => 0,
        'hero_id' => $heroes[1]->id,
    ])->assertOk();

    $completeResponse = $this->postJson(route('matches.draft.action', $match), [
        'action' => 'complete_draft',
    ])->assertOk();

    $completeResponse
        ->assertJsonPath('match.event_games_count', 1)
        ->assertJsonPath("match.event_stats.{$heroes[0]->id}.picks", 1)
        ->assertJsonPath("match.event_stats.{$heroes[1]->id}.bans", 1);

    $this->assertDatabaseHas('match_games', [
        'series_key' => $match->fresh()->series_key,
        'game_number' => 1,
        'event_slug' => 'mpl-id-s15',
        'blue_team_name' => 'ONIC',
        'red_team_name' => 'EVOS',
    ]);

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'reset',
    ])->assertOk();

    $this->assertDatabaseMissing('match_games', [
        'series_key' => $match->fresh()->series_key,
        'game_number' => 1,
    ]);
});

test('game flow records winner cleanly, swaps sides on next game, and tracks previous picks across side swap', function (): void {
    Storage::fake('logos');

    $match = OverlayMatch::firstOrCreateDefault();
    $match->update([
        'tournament_name' => 'MSC Invitational',
        'blue_team_name' => 'RRQ Hoshi',
        'red_team_name' => 'TLID',
        'blue_logo_path' => 'blue/rrq.png',
        'red_logo_path' => 'red/tlid.png',
        'blue_players' => ['R1', 'R2', 'R3', 'R4', 'R5'],
        'red_players' => ['T1', 'T2', 'T3', 'T4', 'T5'],
    ]);

    $heroes = Hero::factory()->count(6)->create()->values();

    $draftState = OverlayMatch::defaultDraftState();
    $draftState['blue_coach_name'] = 'Coach RRQ';
    $draftState['red_coach_name'] = 'Coach TLID';
    $draftState['blue_picks'] = [$heroes[0]->id, $heroes[1]->id, $heroes[2]->id, null, null];
    $draftState['red_picks'] = [$heroes[3]->id, $heroes[4]->id, null, null, null];
    $draftState['blue_bans'] = [$heroes[5]->id, null, null, null, null];
    $match->update(['draft_state' => $draftState]);

    $this->postJson(route('matches.game.update', $match), [
        'action' => 'winner',
        'side' => 'blue',
    ])->assertOk()
        ->assertJsonPath('match.blue_series_score', 1)
        ->assertJsonPath('match.red_series_score', 0);

    // Changing winner from blue to red adjusts scores cleanly without double counting.
    $this->postJson(route('matches.game.update', $match), [
        'action' => 'winner',
        'side' => 'red',
    ])->assertOk()
        ->assertJsonPath('match.blue_series_score', 0)
        ->assertJsonPath('match.red_series_score', 1);

    // Advance to Game 2 with side swap: TLID moves to Blue Side, RRQ moves to Red Side.
    $nextResponse = $this->postJson(route('matches.game.update', $match), [
        'action' => 'next_game',
        'swap_sides' => true,
    ])->assertOk();

    $nextResponse
        ->assertJsonPath('match.game_number', 2)
        ->assertJsonPath('match.blue_team_name', 'TLID')
        ->assertJsonPath('match.red_team_name', 'RRQ Hoshi')
        ->assertJsonPath('match.blue_series_score', 1)
        ->assertJsonPath('match.red_series_score', 0)
        ->assertJsonPath('match.active_scene', 'draft')
        ->assertJsonPath('match.logos.blue', Storage::disk('logos')->url('red/tlid.png'))
        ->assertJsonPath('match.logos.red', Storage::disk('logos')->url('blue/rrq.png'))
        ->assertJsonPath('match.previous_game.game_number', 1)
        ->assertJsonPath("match.event_stats.{$heroes[3]->id}.wins", 1)
        ->assertJsonPath("match.event_stats.{$heroes[3]->id}.win_rate", 100);

    // In Game 2:
    // - Blue (TLID) re-picks hero[3] (repicked)
    // - Blue (TLID) steals hero[0] from RRQ's Game 1 picks (stolen)
    // - Red (RRQ) bans hero[4] from TLID's Game 1 picks (banned)
    $this->postJson(route('matches.draft.assign', $match), [
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
        'hero_id' => $heroes[3]->id,
    ])->assertOk();

    $this->postJson(route('matches.draft.assign', $match), [
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 1,
        'hero_id' => $heroes[0]->id,
    ])->assertOk();

    $draftResponse = $this->postJson(route('matches.draft.assign', $match), [
        'team' => 'red',
        'slot_type' => 'ban',
        'slot_index' => 0,
        'hero_id' => $heroes[4]->id,
    ])->assertOk();

    $prevBlue = collect($draftResponse->json('match.previous_game.blue'))->keyBy('hero_id');
    $prevRed = collect($draftResponse->json('match.previous_game.red'))->keyBy('hero_id');

    expect($prevBlue->get($heroes[3]->id)['status'])->toBe('repicked');
    expect($prevBlue->get($heroes[4]->id)['status'])->toBe('banned');
    expect($prevRed->get($heroes[0]->id)['status'])->toBe('stolen');
    expect($prevRed->get($heroes[1]->id)['status'])->toBe('available');
});

test('new series starts fresh series key while keeping event wide hero stats', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $match->update([
        'tournament_name' => 'Grand Finals Event',
        'blue_team_name' => 'Team Alpha',
        'red_team_name' => 'Team Beta',
    ]);

    $hero = Hero::factory()->create();
    $draftState = OverlayMatch::defaultDraftState();
    $draftState['blue_picks'] = [$hero->id, null, null, null, null];
    $match->update(['draft_state' => $draftState]);

    $oldSeriesKey = $match->fresh()->series_key;

    $this->postJson(route('matches.game.update', $match), [
        'action' => 'winner',
        'side' => 'blue',
    ])->assertOk();

    $newSeriesResponse = $this->postJson(route('matches.game.update', $match), [
        'action' => 'new_series',
    ])->assertOk();

    $newSeriesResponse
        ->assertJsonPath('match.game_number', 1)
        ->assertJsonPath('match.blue_series_score', 0)
        ->assertJsonPath('match.red_series_score', 0)
        ->assertJsonPath('match.previous_game', null)
        ->assertJsonPath('match.event_games_count', 1);

    expect($match->fresh()->series_key)->not->toBe($oldSeriesKey);
    expect(MatchGame::query()->where('event_slug', 'grand-finals-event')->count())->toBe(1);

    // Event stats persist across series in the Panel and when spotlighted in draft.
    $this->get(route('panel.show', $match))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where("allEventStats.{$hero->id}.picks", 1)
            ->where("allEventStats.{$hero->id}.wins", 1)
        );

    $this->postJson(route('matches.draft.assign', $match), [
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
        'hero_id' => $hero->id,
    ])->assertOk()
        ->assertJsonPath("match.event_stats.{$hero->id}.picks", 1)
        ->assertJsonPath("match.event_stats.{$hero->id}.wins", 1);
});

test('logo upload, auto recall by team name, delete, and file validation work properly', function (): void {
    Storage::fake('logos');

    $match = OverlayMatch::firstOrCreateDefault();
    $match->update([
        'blue_team_name' => 'Alter Ego',
        'red_team_name' => 'Geek Fam',
    ]);

    // Upload blue team logo (PNG).
    $uploadBlue = $this->postJson(route('matches.logos.store', $match), [
        'slot' => 'blue',
        'file' => UploadedFile::fake()->image('alter-ego.png', 200, 200),
    ])->assertOk();

    $bluePath = $match->fresh()->blue_logo_path;
    expect($bluePath)->not->toBeNull();
    Storage::disk('logos')->assertExists($bluePath);
    $uploadBlue->assertJsonPath('match.logos.blue', Storage::disk('logos')->url($bluePath));

    $this->assertDatabaseHas('team_logos', [
        'slug' => 'alter-ego',
        'logo_path' => $bluePath,
    ]);

    // Upload event logo (WebP).
    $this->postJson(route('matches.logos.store', $match), [
        'slot' => 'event',
        'file' => UploadedFile::fake()->image('event.webp', 256, 256),
    ])->assertOk();

    expect($match->fresh()->event_logo_path)->not->toBeNull();

    // Reject SVG and oversized files.
    $this->postJson(route('matches.logos.store', $match), [
        'slot' => 'sponsor',
        'file' => UploadedFile::fake()->create('sponsor.svg', 10, 'image/svg+xml'),
    ])->assertStatus(422);

    $this->postJson(route('matches.logos.store', $match), [
        'slot' => 'sponsor',
        'file' => UploadedFile::fake()->image('huge.png')->size(2500),
    ])->assertStatus(422);

    // Rename blue team to another team, then rename back to Alter Ego to verify TeamLogo auto-recall.
    $this->patchJson(route('matches.info.update', $match), [
        'blue_team_name' => 'Bigetron Alpha',
    ])->assertOk()
        ->assertJsonPath('match.logos.blue', null);

    $this->patchJson(route('matches.info.update', $match), [
        'blue_team_name' => 'Alter Ego',
    ])->assertOk()
        ->assertJsonPath('match.logos.blue', Storage::disk('logos')->url($bluePath));

    // Delete blue logo cleans up match column, TeamLogo row, and file on disk.
    $this->deleteJson(route('matches.logos.destroy', ['match' => $match, 'slot' => 'blue']))
        ->assertOk()
        ->assertJsonPath('match.logos.blue', null);

    expect(TeamLogo::query()->where('slug', 'alter-ego')->exists())->toBeFalse();
    Storage::disk('logos')->assertMissing($bluePath);
});

test('winner with auto_next saves game, switches to victory scene, and resets for next game', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $match->update([
        'tournament_name' => 'Victory Cup',
        'blue_team_name' => 'Alpha',
        'red_team_name' => 'Bravo',
    ]);

    $heroes = Hero::factory()->count(5)->create()->values();
    $draftState = OverlayMatch::defaultDraftState();
    $draftState['blue_picks'] = $heroes->pluck('id')->all();
    $match->update(['draft_state' => $draftState]);

    $response = $this->postJson(route('matches.game.update', $match), [
        'action' => 'winner',
        'side' => 'blue',
        'auto_next' => true,
        'swap_sides' => true,
    ])->assertOk();

    $response
        ->assertJsonPath('match.active_scene', 'victory')
        ->assertJsonPath('match.game_number', 2)
        ->assertJsonPath('match.blue_team_name', 'Bravo')
        ->assertJsonPath('match.red_team_name', 'Alpha')
        ->assertJsonPath('match.blue_series_score', 0)
        ->assertJsonPath('match.red_series_score', 1)
        ->assertJsonPath('match.draft_state.blue_picks.0', null)
        ->assertJsonPath('match.last_action.kind', 'game_victory')
        ->assertJsonPath('match.last_action.winner_side', 'blue')
        ->assertJsonPath('match.last_action.winner_team_name', 'Alpha')
        ->assertJsonPath('match.last_action.game_number', 1)
        ->assertJsonPath('match.last_action.winner_picks.0', $heroes[0]->id);

    $this->assertDatabaseHas('match_games', [
        'series_key' => $match->fresh()->series_key,
        'game_number' => 1,
        'winner' => 'blue',
    ]);
});

test('bo3 series stops advancing after 2-0 victory and marks match finished', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $match->update([
        'series_format' => 'BO3',
        'game_number' => 2,
        'blue_team_name' => 'Alpha',
        'red_team_name' => 'Bravo',
        'blue_series_score' => 1,
        'red_series_score' => 0,
    ]);

    $response = $this->postJson(route('matches.game.update', $match), [
        'action' => 'winner',
        'side' => 'blue',
        'auto_next' => true,
        'swap_sides' => true,
    ])->assertOk();

    $response
        ->assertJsonPath('match.active_scene', 'victory')
        ->assertJsonPath('match.game_number', 2)
        ->assertJsonPath('match.status', 'finished')
        ->assertJsonPath('match.is_series_finished', true)
        ->assertJsonPath('match.blue_series_score', 2)
        ->assertJsonPath('match.red_series_score', 0)
        ->assertJsonPath('match.blue_team_name', 'Alpha')
        ->assertJsonPath('match.last_action.series_finished', true);
});

test('assigning a hero used in a previous match of the same event returns prior event win rate instead of debut', function (): void {
    $event = TournamentEvent::query()->create([
        'name' => 'SCIPSA Cup',
        'slug' => 'scipsa-cup',
        'series_format' => 'BO3',
    ]);

    $hero = Hero::factory()->create();

    $matchOne = OverlayMatch::query()->create([
        'tournament_event_id' => $event->id,
        'slug' => 'scipsa-cup-m1',
        'tournament_name' => 'Nama Turnamen Lama',
        'series_format' => 'BO3',
        'game_number' => 1,
        'status' => 'finished',
        'active_scene' => 'victory',
        'blue_team_name' => 'Alpha',
        'red_team_name' => 'Bravo',
        'blue_players' => OverlayMatch::defaultPlayers(),
        'red_players' => OverlayMatch::defaultPlayers(),
        'draft_state' => OverlayMatch::defaultDraftState(),
        'ingame_state' => OverlayMatch::defaultInGameState(),
    ]);

    MatchGame::query()->create([
        'overlay_match_id' => $matchOne->id,
        'series_key' => 'series-prev-1',
        'event_slug' => 'nama-turnamen-lama',
        'event_name' => 'Nama Turnamen Lama',
        'game_number' => 1,
        'blue_team_name' => 'Alpha',
        'red_team_name' => 'Bravo',
        'blue_players' => OverlayMatch::defaultPlayers(),
        'red_players' => OverlayMatch::defaultPlayers(),
        'blue_bans' => [null, null, null, null, null],
        'red_bans' => [null, null, null, null, null],
        'blue_picks' => [$hero->id, null, null, null, null],
        'red_picks' => [null, null, null, null, null],
        'winner' => 'blue',
    ]);

    $matchTwo = OverlayMatch::query()->create([
        'tournament_event_id' => $event->id,
        'slug' => 'scipsa-cup-m2',
        'tournament_name' => 'SCIPSA Cup',
        'series_format' => 'BO3',
        'game_number' => 1,
        'status' => 'live',
        'active_scene' => 'draft',
        'blue_team_name' => 'Charlie',
        'red_team_name' => 'Delta',
        'blue_players' => OverlayMatch::defaultPlayers(),
        'red_players' => OverlayMatch::defaultPlayers(),
        'draft_state' => OverlayMatch::defaultDraftState(),
        'ingame_state' => OverlayMatch::defaultInGameState(),
    ]);

    $response = $this->postJson(route('matches.draft.assign', $matchTwo), [
        'hero_id' => $hero->id,
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
    ])->assertOk();

    expect($response->json("match.event_stats.{$hero->id}.picks"))->toBe(1)
        ->and((float) $response->json("match.event_stats.{$hero->id}.win_rate"))->toBe(100.0);
});
