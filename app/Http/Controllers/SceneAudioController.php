<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Throwable;

class SceneAudioController extends Controller
{
    /**
     * @var array<string, array{label: string, description: string, filename: string}>
     */
    private const SLOTS = [
        'bgm-standby' => [
            'label' => 'Backsound Jadwal / Standby (Loop)',
            'description' => 'Diputar berulang saat scene Jadwal & Hasil Sementara tampil sebelum Draft Pick.',
            'filename' => 'bgm-standby.mp3',
        ],
        'bgm-draft' => [
            'label' => 'Backsound Draft Pick (Loop)',
            'description' => 'Diputar berulang selama fase Ban & Pick berlangsung.',
            'filename' => 'bgm-draft.mp3',
        ],
        'bgm-analysis' => [
            'label' => 'Backsound Draft Analysis (Loop)',
            'description' => 'Diputar berulang saat layar analisis lineup tampil.',
            'filename' => 'bgm-analysis.mp3',
        ],
        'analysis' => [
            'label' => 'SFX Transisi Draft Analysis',
            'description' => 'Efek suara singkat saat masuk ke scene Draft Analysis.',
            'filename' => 'analysis.mp3',
        ],
        'ingame' => [
            'label' => 'SFX Transisi In-Game HUD',
            'description' => 'Efek suara saat masuk ke scene In-Game HUD.',
            'filename' => 'ingame.mp3',
        ],
        'victory' => [
            'label' => 'Musik / Fanfare Victory',
            'description' => 'Diputar saat tim menang dan masuk ke scene Victory.',
            'filename' => 'victory.mp3',
        ],
    ];

    public function index(): JsonResponse
    {
        return response()->json([
            'slots' => $this->buildSlotsPayload(),
        ]);
    }

    public function store(Request $request, string $slot): JsonResponse
    {
        abort_unless(array_key_exists($slot, self::SLOTS), 404);

        $request->validate([
            'file' => ['required', 'file', 'mimes:mp3,wav,ogg,m4a', 'max:102400'],
        ]);

        $sfxDir = $this->sfxDirectory();
        File::ensureDirectoryExists($sfxDir);

        $uploaded = $request->file('file');
        $ext = strtolower((string) ($uploaded?->getClientOriginalExtension() ?: 'mp3'));
        $newFilename = $slot.'-'.time().'.'.$ext;
        $targetPath = $sfxDir.DIRECTORY_SEPARATOR.$newFilename;

        $bytes = $uploaded !== null ? File::get($uploaded->getRealPath()) : '';
        File::put($targetPath, $bytes);

        $manifest = $this->readManifest($sfxDir);
        $previousFilename = $manifest[$slot] ?? self::SLOTS[$slot]['filename'];
        $manifest[$slot] = $newFilename;
        $this->writeManifest($sfxDir, $manifest);

        if ($previousFilename !== $newFilename) {
            $oldPath = $sfxDir.DIRECTORY_SEPARATOR.$previousFilename;
            try {
                if (File::exists($oldPath)) {
                    @unlink($oldPath);
                }
            } catch (Throwable) {
                // Ignore if old file is still locked by OBS/browser on Windows.
            }
        }

        return response()->json([
            'slot' => $slot,
            'slots' => $this->buildSlotsPayload(),
        ]);
    }

    public function destroy(string $slot): JsonResponse
    {
        abort_unless(array_key_exists($slot, self::SLOTS), 404);

        $sfxDir = $this->sfxDirectory();
        $manifest = $this->readManifest($sfxDir);
        $candidates = array_unique(array_filter([
            $manifest[$slot] ?? null,
            self::SLOTS[$slot]['filename'],
        ]));

        $manifest[$slot] = null;
        $this->writeManifest($sfxDir, $manifest);

        foreach ($candidates as $filename) {
            $path = $sfxDir.DIRECTORY_SEPARATOR.$filename;
            try {
                if (File::exists($path)) {
                    @unlink($path);
                }
            } catch (Throwable) {
                // Ignore if locked on Windows.
            }
        }

        return response()->json([
            'slot' => $slot,
            'slots' => $this->buildSlotsPayload(),
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildSlotsPayload(): array
    {
        $sfxDir = $this->sfxDirectory();
        $manifest = $this->readManifest($sfxDir);
        $items = [];

        foreach (self::SLOTS as $key => $meta) {
            $hasManifestKey = array_key_exists($key, $manifest);
            $activeFilename = $hasManifestKey ? $manifest[$key] : $meta['filename'];
            $path = is_string($activeFilename) && $activeFilename !== ''
                ? $sfxDir.DIRECTORY_SEPARATOR.$activeFilename
                : null;

            $exists = false;
            $sizeBytes = 0;
            $mtime = null;

            if ($path !== null && File::exists($path)) {
                try {
                    $sizeBytes = File::size($path);
                    $mtime = File::lastModified($path);
                    $exists = true;
                } catch (Throwable) {
                    $exists = false;
                }
            }

            $items[] = [
                'key' => $key,
                'label' => $meta['label'],
                'description' => $meta['description'],
                'filename' => is_string($activeFilename) ? $activeFilename : $meta['filename'],
                'exists' => $exists,
                'size_bytes' => $sizeBytes,
                'url' => $exists ? '/sfx/'.$activeFilename.'?v='.$mtime : null,
            ];
        }

        return $items;
    }

    /**
     * @return array<string, ?string>
     */
    private function readManifest(string $sfxDir): array
    {
        $manifestPath = $sfxDir.DIRECTORY_SEPARATOR.'manifest.json';
        if (! File::exists($manifestPath)) {
            return [];
        }

        try {
            $decoded = json_decode((string) File::get($manifestPath), true);

            return is_array($decoded) ? $decoded : [];
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * @param  array<string, ?string>  $manifest
     */
    private function writeManifest(string $sfxDir, array $manifest): void
    {
        $manifestPath = $sfxDir.DIRECTORY_SEPARATOR.'manifest.json';
        File::put($manifestPath, json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    }

    private function sfxDirectory(): string
    {
        $configured = config('app.scene_audio_path');

        return is_string($configured) && $configured !== '' ? $configured : public_path('sfx');
    }
}
