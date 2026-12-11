<?php

use App\Models\Hero;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

it('syncs heroes from Rone Arena API and stores local JSON cache', function () {
    Http::preventStrayRequests();
    Storage::fake('local');

    Http::fake([
        'https://arena.rone.dev/api/heroes?size=200' => Http::response([
            'code' => 0,
            'message' => 'OK',
            'data' => [
                'records' => [
                    [
                        'data' => [
                            'hero_id' => 17,
                            'hero' => [
                                'data' => [
                                    'name' => 'Fanny',
                                    'head' => 'https://wsrv.nl/?url=fanny-head.png',
                                    'smallmap' => 'https://wsrv.nl/?url=fanny-small.png',
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ], 200),
        'https://arena.rone.dev/api/heroes/positions?size=200' => Http::response([
            'code' => 0,
            'message' => 'OK',
            'data' => [
                'records' => [
                    [
                        'data' => [
                            'hero_id' => 17,
                            'hero' => [
                                'data' => [
                                    'name' => 'Fanny',
                                    'sortid' => [
                                        ['data' => ['sort_title' => 'assassin']],
                                    ],
                                    'roadsort' => [
                                        ['data' => ['road_sort_title' => 'Jungle']],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ], 200),
    ]);

    $this->postJson(route('heroes.sync'))
        ->assertOk()
        ->assertJsonPath('synced', 1)
        ->assertJsonPath('heroes.0.name', 'Fanny')
        ->assertJsonPath('heroes.0.role', 'Assassin')
        ->assertJsonPath('heroes.0.lane', 'Jungle');

    Storage::disk('local')->assertExists('mlbb/heroes.json');
    expect(Hero::query()->where('slug', 'fanny')->exists())->toBeTrue();
});

it('falls back to mirror URL when primary Rone API fails', function () {
    Http::preventStrayRequests();
    Storage::fake('local');

    Http::fake([
        'https://arena.rone.dev/api/*' => Http::response(['error' => 'down'], 500),
        'https://arena.fastapicloud.dev/api/heroes?size=200' => Http::response([
            'data' => [
                [
                    'id' => 1,
                    'name' => 'Miya',
                    'key' => 'miya',
                    'role' => 'Marksman',
                    'lanes' => ['Gold Lane'],
                    'avatar_url' => 'https://example.com/miya.png',
                ],
            ],
        ], 200),
        'https://arena.fastapicloud.dev/api/heroes/positions?size=200' => Http::response([], 404),
    ]);

    $this->postJson(route('heroes.sync'))
        ->assertOk()
        ->assertJsonPath('synced', 1)
        ->assertJsonPath('heroes.0.name', 'Miya')
        ->assertJsonPath('heroes.0.lane', 'Gold Lane');
});

it('returns 502 error JSON when all API endpoints fail', function () {
    Http::preventStrayRequests();

    Http::fake([
        '*' => Http::response(['error' => 'down'], 500),
    ]);

    $this->postJson(route('heroes.sync'))
        ->assertStatus(502)
        ->assertJsonStructure(['message']);
});

it('fetches and caches pick and ban hero voices from fandom wiki', function () {
    Http::preventStrayRequests();

    $hero = Hero::factory()->create([
        'name' => 'Fanny',
        'slug' => 'test-voice-fanny',
        'voice_pick_url' => null,
        'voice_ban_url' => null,
    ]);

    Http::fake([
        'https://mobile-legends.fandom.com/api.php*' => function ($request) {
            if (($request['action'] ?? null) === 'parse') {
                return Http::response([
                    'parse' => [
                        'wikitext' => [
                            '*' => "== Hero selection ==\n{{Aq|Fanny.select.ogg|Sir, what's your command?}}\n== Hero death ==\n{{Aq|Fanny.death01.ogg|The fall...}}",
                        ],
                    ],
                ], 200);
            }

            return Http::response([
                'query' => [
                    'pages' => [
                        1 => [
                            'title' => 'File:Fanny.select.ogg',
                            'imageinfo' => [['url' => 'https://static.wikia.nocookie.net/fanny-select.ogg']],
                        ],
                        2 => [
                            'title' => 'File:Fanny.death01.ogg',
                            'imageinfo' => [['url' => 'https://static.wikia.nocookie.net/fanny-death.ogg']],
                        ],
                    ],
                ],
            ], 200);
        },
        'https://static.wikia.nocookie.net/*' => Http::response('OggS-fake-audio-binary', 200),
    ]);

    try {
        $this->postJson(route('heroes.voice', $hero))
            ->assertOk()
            ->assertJsonPath('hero_id', $hero->id)
            ->assertJsonPath('voice_pick_url', '/sfx/heroes/test-voice-fanny-pick.ogg')
            ->assertJsonPath('voice_ban_url', '/sfx/heroes/test-voice-fanny-ban.ogg');

        expect(File::exists(public_path('sfx/heroes/test-voice-fanny-pick.ogg')))->toBeTrue();
        expect(File::exists(public_path('sfx/heroes/test-voice-fanny-ban.ogg')))->toBeTrue();
    } finally {
        File::delete([
            public_path('sfx/heroes/test-voice-fanny-pick.ogg'),
            public_path('sfx/heroes/test-voice-fanny-ban.ogg'),
        ]);
    }
});
