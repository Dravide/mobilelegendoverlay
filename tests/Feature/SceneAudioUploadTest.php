<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->actingAs(User::factory()->create());
    $this->testSfxDir = storage_path('framework/testing/sfx-'.uniqid());
    config()->set('app.scene_audio_path', $this->testSfxDir);
});

afterEach(function (): void {
    if (isset($this->testSfxDir) && File::isDirectory($this->testSfxDir)) {
        File::deleteDirectory($this->testSfxDir);
    }
});

test('operator can list, upload, and delete custom scene audio files', function (): void {
    $this->getJson(route('studio.audio.index'))
        ->assertOk()
        ->assertJsonCount(6, 'slots');

    $fakeMp3 = UploadedFile::fake()->create('standby.mp3', 128, 'audio/mpeg');

    $uploadResponse = $this->post(route('studio.audio.store', ['slot' => 'bgm-standby']), [
        'file' => $fakeMp3,
    ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('slot', 'bgm-standby')
        ->assertJsonPath('slots.0.exists', true);

    $savedFilename = $uploadResponse->json('slots.0.filename');
    expect($savedFilename)->toStartWith('bgm-standby-');
    expect(File::exists($this->testSfxDir.DIRECTORY_SEPARATOR.$savedFilename))->toBeTrue();

    $this->deleteJson(route('studio.audio.destroy', ['slot' => 'bgm-standby']))
        ->assertOk()
        ->assertJsonPath('slots.0.exists', false);

    expect(File::exists($this->testSfxDir.DIRECTORY_SEPARATOR.$savedFilename))->toBeFalse();
});

test('invalid audio slot returns 404', function (): void {
    $this->post(route('studio.audio.store', ['slot' => 'unknown-slot']), [
        'file' => UploadedFile::fake()->create('test.mp3', 64, 'audio/mpeg'),
    ], ['Accept' => 'application/json'])
        ->assertNotFound();
});
