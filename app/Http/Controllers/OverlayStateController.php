<?php

namespace App\Http\Controllers;

use App\Models\Hero;
use App\Models\OverlayMatch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OverlayStateController extends Controller
{
    public function show(Request $request, string $match): JsonResponse
    {
        $resolved = OverlayMatch::resolveByRoomSlug($match);
        abort_if($resolved === null, 404);

        if ($request->filled('v') && (int) $request->query('v') === (int) $resolved->state_version) {
            return response()
                ->json([
                    'unchanged' => true,
                    'state_version' => $resolved->state_version,
                ])
                ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        }

        $heroIds = $resolved->referencedHeroIds();
        $lastHeroId = data_get($resolved->last_action, 'hero_id');
        if (is_numeric($lastHeroId)) {
            $heroIds = array_values(array_unique(array_merge($heroIds, [(int) $lastHeroId])));
        }

        $artworkMap = [];
        $statsMap = [];
        $voiceMap = [];

        if ($heroIds !== []) {
            $heroes = Hero::query()
                ->whereIn('id', $heroIds)
                ->get(['id', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'specialty', 'stats_payload']);

            foreach ($heroes as $hero) {
                if (! empty($hero->wallpaper_url)) {
                    $artworkMap[$hero->id] = $hero->wallpaper_url;
                }
                if (! empty($hero->voice_pick_url) || ! empty($hero->voice_ban_url)) {
                    $voiceMap[$hero->id] = [
                        'pick' => $hero->voice_pick_url,
                        'ban' => $hero->voice_ban_url,
                    ];
                }
                if ($hero->stats_payload !== null || $hero->specialty !== null) {
                    $statsMap[$hero->id] = [
                        'specialty' => $hero->specialty,
                        'stats_payload' => $hero->stats_payload,
                    ];
                }
            }
        }

        return response()
            ->json([
                'unchanged' => false,
                'state_version' => $resolved->state_version,
                'match' => $resolved->toOverlayPayload(),
                'last_action' => $resolved->last_action,
                'artwork_map' => $artworkMap,
                'stats_map' => $statsMap,
                'voice_map' => $voiceMap,
            ])
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }
}
