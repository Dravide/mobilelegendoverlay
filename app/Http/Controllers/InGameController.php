<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateInGameRequest;
use App\Models\OverlayMatch;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class InGameController extends Controller
{
    public function update(UpdateInGameRequest $request, OverlayMatch $match): JsonResponse
    {
        $validated = $request->validated();
        $action = (string) $validated['action'];
        $ingame = $match->ingame_state ?? OverlayMatch::defaultInGameState();

        switch ($action) {
            case 'stat_delta':
                $side = (string) $validated['side'];
                $stat = (string) $validated['stat'];
                $delta = (int) $validated['delta'];
                $next = max(0, (int) ($ingame[$side][$stat] ?? 0) + $delta);
                if ($stat === 'turrets') {
                    $next = min(9, $next);
                }
                $ingame[$side][$stat] = $next;
                break;

            case 'set_gold':
                $side = (string) $validated['side'];
                $ingame[$side]['gold'] = max(0, (int) $validated['gold']);
                break;

            case 'clock':
                $clockAction = (string) $validated['clock_action'];
                if ($clockAction === 'start') {
                    if (! ($ingame['clock_running'] ?? false)) {
                        $ingame['clock_running'] = true;
                        $ingame['clock_updated_at'] = now()->toIso8601String();
                    }
                } elseif ($clockAction === 'pause') {
                    $ingame['clock_seconds'] = $this->computeCurrentClockSeconds($ingame);
                    $ingame['clock_running'] = false;
                    $ingame['clock_updated_at'] = null;
                } elseif ($clockAction === 'reset') {
                    $ingame['clock_seconds'] = 0;
                    $ingame['clock_running'] = false;
                    $ingame['clock_updated_at'] = null;
                } elseif ($clockAction === 'plus_minute') {
                    $ingame['clock_seconds'] = $this->computeCurrentClockSeconds($ingame) + 60;
                    if ($ingame['clock_running'] ?? false) {
                        $ingame['clock_updated_at'] = now()->toIso8601String();
                    }
                }
                break;

            case 'roster_status':
                $sideKey = $validated['side'] === 'blue' ? 'blue_status' : 'red_status';
                $index = (int) $validated['index'];
                $field = (string) $validated['field'];
                $ingame[$sideKey][$index][$field] = (bool) $validated['value'];
                break;

            case 'event_trigger':
                $eventId = (string) Str::uuid();
                $ingame['active_event'] = [
                    'id' => $eventId,
                    'team' => (string) $validated['team'],
                    'title' => (string) $validated['title'],
                    'triggered_at' => now()->toIso8601String(),
                ];
                $match->active_scene = 'ingame';
                $match->last_action = [
                    'action_id' => $eventId,
                    'kind' => 'ingame_event',
                    'team' => (string) $validated['team'],
                    'title' => (string) $validated['title'],
                    'timestamp' => now()->toIso8601String(),
                ];
                break;

            case 'event_clear':
                $ingame['active_event'] = null;
                break;
        }

        $match->ingame_state = $ingame;
        $match->state_version = $match->state_version + 1;
        $match->save();

        return response()->json([
            'state_version' => $match->state_version,
            'match' => $match->toOverlayPayload(),
        ]);
    }

    /**
     * @param  array<string, mixed>  $ingame
     */
    private function computeCurrentClockSeconds(array $ingame): int
    {
        $base = (int) ($ingame['clock_seconds'] ?? 0);
        if (! ($ingame['clock_running'] ?? false) || empty($ingame['clock_updated_at'])) {
            return max(0, $base);
        }

        $elapsed = (int) max(0, now()->diffInSeconds($ingame['clock_updated_at'], true));

        return max(0, $base + $elapsed);
    }
}
