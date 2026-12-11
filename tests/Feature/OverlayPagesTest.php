<?php

use App\Models\Hero;
use App\Models\OverlayMatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('redirects guests to login and renders operator panel for authenticated users', function () {
    $this->get('/')->assertRedirect(route('login'));

    $this->actingAs(User::factory()->create());

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Panel/Index')
            ->has('match')
            ->has('studio.events')
            ->has('studio.activeEvent')
            ->has('studio.teams')
            ->has('studio.matches')
        );
});

it('renders the operator panel Inertia page with match and heroes', function () {
    Hero::factory()->count(3)->create();
    $this->actingAs(User::factory()->create());

    $this->get('/panel')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Panel/Index')
            ->has('match')
            ->has('heroes', 3)
            ->has('draftSequence', 20)
            ->has('overlayUrls.master')
            ->has('overlayUrls.draft')
            ->has('overlayUrls.analysis')
            ->has('overlayUrls.ingame')
            ->has('overlayUrls.state')
            ->has('studio.activeEvent')
        );
});

it('renders the draft and ingame overlay pages for OBS browser source without auth', function () {
    $match = OverlayMatch::firstOrCreateDefault();

    $this->get(route('overlay.master', $match))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Overlay/Master')
            ->where('match.slug', 'live')
            ->where('match.active_scene', 'draft')
            ->has('draftSequence', 20)
        );

    $this->get(route('overlay.draft', $match))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Overlay/Draft')
            ->where('match.slug', 'live')
            ->has('draftSequence', 20)
        );

    $this->get(route('overlay.analysis', $match))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Overlay/Analysis')
            ->where('match.slug', 'live')
            ->has('match.analysis_state.blue.metrics')
            ->has('match.analysis_state.red.metrics')
        );

    $this->get(route('overlay.ingame', $match))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Overlay/InGame')
            ->where('match.slug', 'live')
        );

    $this->get(route('overlay.victory', $match))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Overlay/Victory')
            ->where('match.slug', 'live')
        );
});

it('returns no-store JSON state for OBS polling', function () {
    $match = OverlayMatch::firstOrCreateDefault();

    $response = $this->getJson(route('matches.state', $match));

    $response->assertOk()
        ->assertJsonPath('state_version', 1)
        ->assertJsonPath('match.slug', 'live');

    expect($response->headers->get('Cache-Control'))->toContain('no-store');
});
