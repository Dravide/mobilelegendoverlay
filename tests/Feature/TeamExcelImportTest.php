<?php

use App\Models\Team;
use App\Models\TournamentEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
});

test('operator can download xlsx template and import teams with roster from xlsx', function (): void {
    $event = TournamentEvent::firstOrCreateDefault();

    $templateResponse = $this->get(route('studio.teams.import_template'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $xlsxBinary = $templateResponse->getContent();
    expect($xlsxBinary)->not->toBeEmpty();

    $upload = UploadedFile::fake()->createWithContent('teams.xlsx', $xlsxBinary);

    $importResponse = $this->post(route('studio.teams.import', $event), [
        'file' => $upload,
    ], ['Accept' => 'application/json']);

    $importResponse
        ->assertOk()
        ->assertJsonPath('import_summary.created', 2)
        ->assertJsonPath('import_summary.updated', 0);

    $onic = Team::query()->where('tournament_event_id', $event->id)->where('tag', 'ONIC')->first();
    expect($onic)->not->toBeNull()
        ->and($onic->name)->toBe('ONIC Esports')
        ->and($onic->coach_name)->toBe('Coach Yeb')
        ->and($onic->players)->toBe(['Lutpiii', 'Kairi', 'Sanz', 'CW', 'Kiboy']);
});

test('operator can upsert teams from csv using lane column aliases', function (): void {
    $event = TournamentEvent::firstOrCreateDefault();
    Team::query()->create([
        'tournament_event_id' => $event->id,
        'name' => 'RRQ Hoshi',
        'tag' => 'RRQ',
        'coach_name' => 'Old Coach',
        'players' => ['A', 'B', 'C', 'D', 'E'],
    ]);

    $csv = implode("\n", [
        'nama_tim;tag;coach;exp;jungler;mid;gold;roam',
        'RRQ Hoshi;RRQ;Khezcute;Dyrennn;Sutsujin;Rinz;Skylar;Idok',
        'Team Liquid ID;;SaintDeLucaz;Aran;Faviannn;Yehezkiel;AeronnShikii;Widy',
    ]);

    $upload = UploadedFile::fake()->createWithContent('roster.csv', $csv);

    $this->post(route('studio.teams.import', $event), [
        'file' => $upload,
    ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('import_summary.created', 1)
        ->assertJsonPath('import_summary.updated', 1);

    $rrq = Team::query()->where('tournament_event_id', $event->id)->where('name', 'RRQ Hoshi')->first();
    expect($rrq?->coach_name)->toBe('Khezcute')
        ->and($rrq?->players)->toBe(['Dyrennn', 'Sutsujin', 'Rinz', 'Skylar', 'Idok']);

    $tlid = Team::query()->where('tournament_event_id', $event->id)->where('name', 'Team Liquid ID')->first();
    expect($tlid)->not->toBeNull()
        ->and($tlid->tag)->toBe('TEAM');
});

test('importing empty csv returns validation error', function (): void {
    $event = TournamentEvent::firstOrCreateDefault();
    $upload = UploadedFile::fake()->createWithContent('empty.csv', "name,tag\n");

    $this->post(route('studio.teams.import', $event), [
        'file' => $upload,
    ], ['Accept' => 'application/json'])
        ->assertStatus(422);
});
