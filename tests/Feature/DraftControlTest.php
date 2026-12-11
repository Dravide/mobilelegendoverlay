<?php

use App\Models\Hero;
use App\Models\OverlayMatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

it('assigns a hero to the active draft slot without blocking on outbound HTTP', function () {
    Http::preventStrayRequests();

    $match = OverlayMatch::firstOrCreateDefault();
    $hero = Hero::factory()->create([
        'external_id' => 17,
        'name' => 'Fanny',
        'role' => 'Assassin',
        'portrait_url' => 'https://example.com/fanny-head.png',
        'wallpaper_url' => null,
    ]);

    $response = $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $hero->id,
    ]);

    $response->assertOk()
        ->assertJsonPath('state_version', 2)
        ->assertJsonPath('needs_artwork', true)
        ->assertJsonPath('match.draft_state.blue_bans.0', $hero->id)
        ->assertJsonPath('match.draft_state.active_step', 1)
        ->assertJsonPath('match.last_action.kind', 'draft_assign')
        ->assertJsonPath('match.last_action.hero_name', 'Fanny')
        ->assertJsonPath('match.last_action.hero_artwork_url', null);

    Http::assertNothingSent();
});

it('fetches and caches 500x500 artwork via non-blocking endpoint and short-circuits unchanged state polls', function () {
    Http::preventStrayRequests();
    Http::fake([
        'https://arena.rone.dev/api/heroes/17' => Http::response([
            'code' => 0,
            'message' => 'OK',
            'data' => [
                'records' => [
                    [
                        'data' => [
                            'head_big' => 'https://example.com/fanny-big.jpg',
                            'hero' => [
                                'data' => [
                                    'painting' => 'https://example.com/fanny-painting-500.png',
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ], 200),
    ]);

    $match = OverlayMatch::firstOrCreateDefault();
    $hero = Hero::factory()->create([
        'external_id' => 17,
        'name' => 'Fanny',
        'portrait_url' => 'https://example.com/fanny-head.png',
        'wallpaper_url' => null,
    ]);

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $hero->id,
    ])->assertOk();

    $this->postJson(route('heroes.artwork', $hero), [
        'match_slug' => $match->slug,
    ])
        ->assertOk()
        ->assertJsonPath('wallpaper_url', 'https://example.com/fanny-big.jpg')
        ->assertJsonPath('state_version', 3);

    expect($hero->fresh()->wallpaper_url)->toBe('https://example.com/fanny-big.jpg');

    $this->getJson(route('matches.state', $match))
        ->assertOk()
        ->assertJsonPath('unchanged', false)
        ->assertJsonPath('artwork_map.'.$hero->id, 'https://example.com/fanny-big.jpg');

    $this->getJson(route('matches.state', ['match' => $match, 'v' => 3]))
        ->assertOk()
        ->assertJsonPath('unchanged', true)
        ->assertJsonPath('state_version', 3);
});

it('assigns a hero to an explicit manual slot and prevents duplicate hero assignment', function () {
    Http::preventStrayRequests();
    Http::fake(['*' => Http::response([], 404)]);

    $match = OverlayMatch::firstOrCreateDefault();
    $hero = Hero::factory()->create(['name' => 'Ling']);

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $hero->id,
        'team' => 'red',
        'slot_type' => 'pick',
        'slot_index' => 2,
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.red_picks.2', $hero->id)
        ->assertJsonPath('match.draft_state.active_step', 0);

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $hero->id,
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
    ])->assertUnprocessable();
});

it('supports undo, swap, clear slot, and reset actions', function () {
    Http::preventStrayRequests();
    Http::fake(['*' => Http::response([], 404)]);

    $match = OverlayMatch::firstOrCreateDefault();
    $heroA = Hero::factory()->create(['name' => 'Miya']);
    $heroB = Hero::factory()->create(['name' => 'Tigreal']);

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $heroA->id,
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
    ])->assertOk();

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $heroB->id,
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 1,
    ])->assertOk();

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'swap',
        'team' => 'blue',
        'from_index' => 0,
        'to_index' => 1,
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.blue_picks.0', $heroB->id)
        ->assertJsonPath('match.draft_state.blue_picks.1', $heroA->id);

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'undo',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.blue_picks.0', $heroA->id)
        ->assertJsonPath('match.draft_state.blue_picks.1', $heroB->id);

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'clear_slot',
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.blue_picks.0', null);

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'reset',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.blue_picks.1', null)
        ->assertJsonPath('match.draft_state.active_step', 0);
});

it('completes and reopens draft lock state cleanly', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'timer_start',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.timer_running', true);

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'complete_draft',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.draft_locked', true)
        ->assertJsonPath('match.draft_state.timer_running', false)
        ->assertJsonPath('match.last_action.kind', 'draft_locked');

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'reopen_draft',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.draft_locked', false);
});

it('switches stage_mode between spotlight and camera without unlocking draft and exposes hero stats_payload', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $hero = Hero::factory()->create([
        'name' => 'Aamon',
        'specialty' => 'Chase / Magic Damage',
        'stats_payload' => [
            'win_rate' => 49.16,
            'pick_rate' => 0.83,
            'ban_rate' => 3.48,
            'durability' => 30,
            'offense' => 70,
            'control' => 10,
            'difficulty' => 60,
        ],
    ]);

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $hero->id,
    ])
        ->assertOk()
        ->assertJsonPath('match.last_action.hero_stats_payload.win_rate', 49.16)
        ->assertJsonPath('match.last_action.hero_specialty', 'Chase / Magic Damage');

    $this->getJson(route('matches.state', $match))
        ->assertOk()
        ->assertJsonPath("stats_map.{$hero->id}.stats_payload.win_rate", 49.16)
        ->assertJsonPath("stats_map.{$hero->id}.specialty", 'Chase / Magic Damage');

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'complete_draft',
    ])->assertOk();

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'set_stage_mode',
        'stage_mode' => 'camera',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.stage_mode', 'camera')
        ->assertJsonPath('match.draft_state.draft_locked', true);

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'set_stage_mode',
        'stage_mode' => 'spotlight',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.stage_mode', 'spotlight');

    $this->get(route('overlay.draft', $match))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('heroes.0.stats_payload.win_rate', 49.16)
        );
});

it('switches active_scene automatically on draft lock and via explicit set_scene action', function (): void {
    $match = OverlayMatch::firstOrCreateDefault();
    $fighter = Hero::factory()->create(['role' => 'Fighter', 'lane' => 'EXP Lane', 'specialty' => 'Regen']);

    $this->postJson(route('matches.draft.assign', $match), [
        'hero_id' => $fighter->id,
        'team' => 'blue',
        'slot_type' => 'pick',
        'slot_index' => 0,
    ])->assertOk();

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'complete_draft',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.draft_locked', true)
        ->assertJsonPath('match.active_scene', 'analysis')
        ->assertJsonPath('match.analysis_state.blue.lanes.0', 'EXP');

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'reopen_draft',
    ])
        ->assertOk()
        ->assertJsonPath('match.draft_state.draft_locked', false)
        ->assertJsonPath('match.active_scene', 'draft');

    $this->postJson(route('matches.draft.action', $match), [
        'action' => 'set_scene',
        'scene' => 'ingame',
    ])
        ->assertOk()
        ->assertJsonPath('match.active_scene', 'ingame');
});
