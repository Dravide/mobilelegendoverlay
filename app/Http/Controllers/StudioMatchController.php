<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStudioMatchRequest;
use App\Models\OverlayMatch;
use App\Models\Team;
use App\Models\TournamentEvent;
use App\Services\StudioStateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StudioMatchController extends Controller
{
    public function store(
        StoreStudioMatchRequest $request,
        TournamentEvent $event,
        StudioStateService $studio,
    ): JsonResponse {
        $validated = $request->validated();

        $blueTeam = Team::query()
            ->where('tournament_event_id', $event->id)
            ->find((int) $validated['blue_team_id']);
        $redTeam = Team::query()
            ->where('tournament_event_id', $event->id)
            ->find((int) $validated['red_team_id']);

        if ($blueTeam === null || $redTeam === null) {
            return response()->json([
                'message' => 'Tim harus berasal dari event yang dipilih.',
            ], 422);
        }

        $match = DB::transaction(function () use ($event, $validated, $blueTeam, $redTeam): OverlayMatch {
            $maxVersion = (int) ($event->matches()->max('state_version') ?? 0);

            OverlayMatch::query()
                ->where('tournament_event_id', $event->id)
                ->where('status', 'live')
                ->update(['status' => 'scheduled']);

            $draft = OverlayMatch::defaultDraftState();
            $draft['blue_coach_name'] = $blueTeam->coach_name ?: '[COACH A]';
            $draft['red_coach_name'] = $redTeam->coach_name ?: '[COACH B]';

            $slug = Str::slug($event->slug.'-'.$blueTeam->tag.'-vs-'.$redTeam->tag.'-'.Str::lower(Str::random(4)));

            $created = OverlayMatch::query()->create([
                'tournament_event_id' => $event->id,
                'slug' => $slug,
                'series_key' => (string) Str::uuid(),
                'tournament_name' => $event->name,
                'label' => trim((string) $validated['label']),
                'event_logo_path' => $event->event_logo_path,
                'sponsor_logo_path' => $event->sponsor_logo_path,
                'series_format' => (string) $validated['series_format'],
                'game_number' => 1,
                'status' => 'live',
                'active_scene' => 'draft',
                'blue_team_id' => $blueTeam->id,
                'red_team_id' => $redTeam->id,
                'blue_team_name' => $blueTeam->name,
                'red_team_name' => $redTeam->name,
                'blue_logo_path' => $blueTeam->logo_path,
                'red_logo_path' => $redTeam->logo_path,
                'blue_series_score' => 0,
                'red_series_score' => 0,
                'blue_players' => $blueTeam->normalizedPlayers(),
                'red_players' => $redTeam->normalizedPlayers(),
                'draft_state' => $draft,
                'ingame_state' => OverlayMatch::defaultInGameState(),
                'analysis_state' => OverlayMatch::defaultAnalysisState(),
                'last_action' => null,
                'state_version' => max(1, $maxVersion + 1),
            ]);

            $event->active_match_id = $created->id;
            $event->save();

            return $created;
        });

        if ($request->hasSession()) {
            $request->session()->put('active_event_id', $event->id);
        }

        return response()->json($studio->buildPayload($event->fresh(), $match), 201);
    }

    public function activate(
        Request $request,
        OverlayMatch $match,
        StudioStateService $studio,
    ): JsonResponse {
        $event = $studio->resolveActiveEvent($request, $match);

        $activated = DB::transaction(function () use ($event, $match): OverlayMatch {
            $maxVersion = (int) ($event->matches()->max('state_version') ?? 0);

            OverlayMatch::query()
                ->where('tournament_event_id', $event->id)
                ->whereKeyNot($match->id)
                ->where('status', 'live')
                ->update(['status' => 'scheduled']);

            $match->tournament_event_id = $event->id;
            $match->status = 'live';
            $match->state_version = max((int) $match->state_version, $maxVersion) + 1;
            $match->save();

            $event->active_match_id = $match->id;
            $event->save();

            return $match;
        });

        if ($request->hasSession()) {
            $request->session()->put('active_event_id', $event->id);
        }

        return response()->json($studio->buildPayload($event->fresh(), $activated));
    }

    public function destroy(
        Request $request,
        OverlayMatch $match,
        StudioStateService $studio,
    ): JsonResponse {
        $event = TournamentEvent::query()->find($match->tournament_event_id)
            ?? $studio->resolveActiveEvent($request, $match);

        $fallbackMatch = OverlayMatch::query()
            ->where('tournament_event_id', $event->id)
            ->whereKeyNot($match->id)
            ->orderByDesc('id')
            ->first();

        $nextActive = DB::transaction(function () use ($event, $match, $fallbackMatch): ?OverlayMatch {
            $wasActive = (int) $event->active_match_id === (int) $match->id;

            if ($wasActive) {
                if ($fallbackMatch !== null) {
                    $maxVersion = (int) ($event->matches()->max('state_version') ?? 0);
                    $fallbackMatch->status = 'live';
                    $fallbackMatch->state_version = max((int) $fallbackMatch->state_version, $maxVersion) + 1;
                    $fallbackMatch->save();
                }

                $event->active_match_id = $fallbackMatch?->id;
                $event->save();
            }

            $match->delete();

            return $wasActive ? $fallbackMatch : null;
        });

        if ($request->hasSession()) {
            $request->session()->put('active_event_id', $event->id);
        }

        return response()->json($studio->buildPayload($event->fresh(), $nextActive));
    }
}
