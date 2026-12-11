<?php

namespace App\Http\Controllers;

use App\Models\Hero;
use App\Models\OverlayMatch;
use Inertia\Inertia;
use Inertia\Response;

class OverlayController extends Controller
{
    public function master(?string $match = null): Response
    {
        $resolved = OverlayMatch::resolveByRoomSlug($match);
        abort_if($resolved === null, 404);

        $roomSlug = trim((string) $match) !== '' ? trim((string) $match) : $resolved->slug;
        $heroIds = $resolved->referencedHeroIds();
        $artworkMap = $heroIds === []
            ? []
            : Hero::query()
                ->whereIn('id', $heroIds)
                ->whereNotNull('wallpaper_url')
                ->pluck('wallpaper_url', 'id')
                ->all();

        return Inertia::render('Overlay/Master', [
            'match' => $resolved->toOverlayPayload(),
            'roomSlug' => $roomSlug,
            'heroes' => Hero::query()
                ->orderBy('name')
                ->get(['id', 'external_id', 'name', 'slug', 'role', 'secondary_role', 'lane', 'specialty', 'portrait_url', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'stats_payload']),
            'draftSequence' => OverlayMatch::draftSequence(),
            'stateUrl' => route('matches.state', ['match' => $roomSlug]),
            'initialArtworkMap' => $artworkMap,
        ]);
    }

    public function draft(?string $match = null): Response
    {
        $resolved = OverlayMatch::resolveByRoomSlug($match);
        abort_if($resolved === null, 404);

        $roomSlug = trim((string) $match) !== '' ? trim((string) $match) : $resolved->slug;

        return Inertia::render('Overlay/Draft', [
            'match' => $resolved->toOverlayPayload(),
            'roomSlug' => $roomSlug,
            'heroes' => Hero::query()
                ->orderBy('name')
                ->get(['id', 'external_id', 'name', 'slug', 'role', 'secondary_role', 'lane', 'specialty', 'portrait_url', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'stats_payload']),
            'draftSequence' => OverlayMatch::draftSequence(),
            'stateUrl' => route('matches.state', ['match' => $roomSlug]),
        ]);
    }

    public function analysis(?string $match = null): Response
    {
        $resolved = OverlayMatch::resolveByRoomSlug($match);
        abort_if($resolved === null, 404);

        $roomSlug = trim((string) $match) !== '' ? trim((string) $match) : $resolved->slug;
        $heroIds = $resolved->referencedHeroIds();
        $artworkMap = $heroIds === []
            ? []
            : Hero::query()
                ->whereIn('id', $heroIds)
                ->whereNotNull('wallpaper_url')
                ->pluck('wallpaper_url', 'id')
                ->all();

        return Inertia::render('Overlay/Analysis', [
            'match' => $resolved->toOverlayPayload(),
            'roomSlug' => $roomSlug,
            'heroes' => Hero::query()
                ->orderBy('name')
                ->get(['id', 'external_id', 'name', 'slug', 'role', 'secondary_role', 'lane', 'specialty', 'portrait_url', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'stats_payload']),
            'stateUrl' => route('matches.state', ['match' => $roomSlug]),
            'initialArtworkMap' => $artworkMap,
        ]);
    }

    public function inGame(?string $match = null): Response
    {
        $resolved = OverlayMatch::resolveByRoomSlug($match);
        abort_if($resolved === null, 404);

        $roomSlug = trim((string) $match) !== '' ? trim((string) $match) : $resolved->slug;

        return Inertia::render('Overlay/InGame', [
            'match' => $resolved->toOverlayPayload(),
            'roomSlug' => $roomSlug,
            'heroes' => Hero::query()
                ->orderBy('name')
                ->get(['id', 'external_id', 'name', 'slug', 'role', 'secondary_role', 'lane', 'specialty', 'portrait_url', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'stats_payload']),
            'stateUrl' => route('matches.state', ['match' => $roomSlug]),
        ]);
    }

    public function victory(?string $match = null): Response
    {
        $resolved = OverlayMatch::resolveByRoomSlug($match);
        abort_if($resolved === null, 404);

        $roomSlug = trim((string) $match) !== '' ? trim((string) $match) : $resolved->slug;

        return Inertia::render('Overlay/Victory', [
            'match' => $resolved->toOverlayPayload(),
            'roomSlug' => $roomSlug,
            'heroes' => Hero::query()
                ->orderBy('name')
                ->get(['id', 'external_id', 'name', 'slug', 'role', 'secondary_role', 'lane', 'specialty', 'portrait_url', 'wallpaper_url', 'voice_pick_url', 'voice_ban_url', 'stats_payload']),
            'stateUrl' => route('matches.state', ['match' => $roomSlug]),
        ]);
    }
}
