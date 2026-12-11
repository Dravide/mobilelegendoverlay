<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMlbbMatchResultRequest;
use App\Models\MatchGame;
use App\Models\OverlayMatch;
use App\Services\MatchHistoryService;
use App\Services\MlbbMatchResultService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class MatchResultController extends Controller
{
    public function store(
        StoreMlbbMatchResultRequest $request,
        OverlayMatch $match,
        MlbbMatchResultService $mlbbService,
        MatchHistoryService $history,
    ): JsonResponse {
        $validated = $request->validated();
        $gameNumber = (int) $validated['game_number'];

        try {
            $matchId = $mlbbService->extractMatchId((string) $validated['match_id']);
            $postMatchData = $mlbbService->fetchMatchResult($matchId);
        } catch (InvalidArgumentException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        } catch (RuntimeException $exception) {
            return response()->json(['message' => $exception->getMessage()], 502);
        }

        $updatedMatch = DB::transaction(function () use ($match, $gameNumber, $matchId, $postMatchData, $history): OverlayMatch {
            $locked = OverlayMatch::query()->whereKey($match->id)->lockForUpdate()->firstOrFail();
            $seriesKey = $history->ensureSeriesKey($locked);

            $game = MatchGame::query()
                ->where('series_key', $seriesKey)
                ->where('game_number', $gameNumber)
                ->first();

            if ($game === null) {
                if ($gameNumber === (int) $locked->game_number) {
                    $game = $history->snapshotGame($locked);
                } else {
                    $eventName = trim((string) $locked->tournament_name) !== ''
                        ? trim((string) $locked->tournament_name)
                        : '[NAMA TURNAMEN]';

                    $game = MatchGame::query()->create([
                        'overlay_match_id' => $locked->id,
                        'series_key' => $seriesKey,
                        'event_slug' => $history->resolveEventSlug($eventName),
                        'event_name' => $eventName,
                        'game_number' => $gameNumber,
                        'blue_team_name' => $locked->blue_team_name,
                        'red_team_name' => $locked->red_team_name,
                        'blue_players' => array_values($locked->blue_players ?? OverlayMatch::defaultPlayers()),
                        'red_players' => array_values($locked->red_players ?? OverlayMatch::defaultPlayers()),
                        'blue_bans' => [null, null, null, null, null],
                        'red_bans' => [null, null, null, null, null],
                        'blue_picks' => [null, null, null, null, null],
                        'red_picks' => [null, null, null, null, null],
                        'winner' => $postMatchData['winner_side'] ?? null,
                        'locked_at' => now(),
                    ]);
                }
            }

            $game->mlbb_match_id = $matchId;
            $game->post_match_data = $postMatchData;
            if ($game->winner === null && isset($postMatchData['winner_side'])) {
                $game->winner = $postMatchData['winner_side'];
            }
            $game->save();

            $locked->state_version = $locked->state_version + 1;
            $locked->save();

            return $locked;
        });

        return response()->json([
            'state_version' => $updatedMatch->state_version,
            'game_number' => $gameNumber,
            'mlbb_match_id' => $matchId,
            'match' => $updatedMatch->toOverlayPayload(),
        ]);
    }
}
