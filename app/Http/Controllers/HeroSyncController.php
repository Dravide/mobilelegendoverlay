<?php

namespace App\Http\Controllers;

use App\Models\Hero;
use App\Models\OverlayMatch;
use App\Services\MlbbHeroSyncService;
use App\Services\MlbbHeroVoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class HeroSyncController extends Controller
{
    public function store(MlbbHeroSyncService $syncService): JsonResponse
    {
        try {
            $result = $syncService->sync();
        } catch (Throwable $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 502);
        }

        $heroes = Hero::query()
            ->orderBy('name')
            ->get(['id', 'external_id', 'name', 'slug', 'role', 'secondary_role', 'lane', 'specialty', 'portrait_url', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'stats_payload']);

        return response()->json([
            'synced' => $result['synced'],
            'source' => $result['source'],
            'synced_at' => $result['synced_at'],
            'heroes' => $heroes,
        ]);
    }

    public function artwork(Request $request, Hero $hero, MlbbHeroSyncService $syncService): JsonResponse
    {
        $validated = $request->validate([
            'match_slug' => ['nullable', 'string', 'exists:overlay_matches,slug'],
        ]);

        $hadWallpaper = ! empty($hero->wallpaper_url);
        $artworkUrl = $syncService->ensureArtwork($hero);
        $stateVersion = null;

        if (! empty($validated['match_slug'])) {
            $match = OverlayMatch::query()->where('slug', $validated['match_slug'])->first();

            if ($match) {
                if (! $hadWallpaper && ! empty($hero->fresh()?->wallpaper_url)) {
                    $match->state_version = $match->state_version + 1;
                    $match->save();
                }
                $stateVersion = $match->state_version;
            }
        }

        return response()->json([
            'hero_id' => $hero->id,
            'wallpaper_url' => $artworkUrl,
            'state_version' => $stateVersion,
        ]);
    }

    public function voice(Request $request, Hero $hero, MlbbHeroVoiceService $voiceService): JsonResponse
    {
        $validated = $request->validate([
            'match_slug' => ['nullable', 'string', 'exists:overlay_matches,slug'],
        ]);

        $hadVoice = ! empty($hero->voice_pick_url) || ! empty($hero->voice_ban_url);
        $voices = $voiceService->ensureVoice($hero);
        $stateVersion = null;

        if (! empty($validated['match_slug'])) {
            $match = OverlayMatch::query()->where('slug', $validated['match_slug'])->first();

            if ($match) {
                $fresh = $hero->fresh();
                if (! $hadVoice && (! empty($fresh?->voice_pick_url) || ! empty($fresh?->voice_ban_url))) {
                    $match->state_version = $match->state_version + 1;
                    $match->save();
                }
                $stateVersion = $match->state_version;
            }
        }

        return response()->json([
            'hero_id' => $hero->id,
            'voice_pick_url' => $voices['voice_pick_url'],
            'voice_ban_url' => $voices['voice_ban_url'],
            'state_version' => $stateVersion,
        ]);
    }
}
