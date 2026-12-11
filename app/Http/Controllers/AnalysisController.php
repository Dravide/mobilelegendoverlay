<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateAnalysisRequest;
use App\Models\OverlayMatch;
use App\Services\DraftAnalysisCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AnalysisController extends Controller
{
    public function update(
        UpdateAnalysisRequest $request,
        OverlayMatch $match,
        DraftAnalysisCalculator $calculator,
    ): JsonResponse {
        $validated = $request->validated();
        $action = (string) $validated['action'];

        $updatedMatch = DB::transaction(function () use ($validated, $action, $match, $calculator): OverlayMatch {
            $locked = OverlayMatch::query()->whereKey($match->id)->lockForUpdate()->firstOrFail();

            switch ($action) {
                case 'update':
                    $nextState = ['customized' => true];
                    foreach (['blue', 'red'] as $side) {
                        $sideInput = $validated[$side];
                        $metricsInput = $sideInput['metrics'];
                        $nextState[$side] = [
                            'counter_index' => round((float) $sideInput['counter_index'], 1),
                            'lineup_rating' => round((float) $sideInput['lineup_rating'], 1),
                            'draft_identity' => strtoupper(trim((string) $sideInput['draft_identity'])),
                            'total_used' => strtoupper(trim((string) $sideInput['total_used'])),
                            'winrate' => strtoupper(trim((string) $sideInput['winrate'])),
                            'spells' => array_values($sideInput['spells']),
                            'lanes' => array_values($sideInput['lanes']),
                            'metrics' => [
                                'early_mid' => round((float) $metricsInput['early_mid'], 2),
                                'late_game' => round((float) $metricsInput['late_game'], 2),
                                'damage' => round((float) $metricsInput['damage'], 2),
                                'survivability' => round((float) $metricsInput['survivability'], 2),
                                'control' => round((float) $metricsInput['control'], 2),
                                'push' => round((float) $metricsInput['push'], 2),
                            ],
                        ];
                    }
                    $locked->analysis_state = $nextState;
                    $locked->active_scene = 'analysis';
                    break;

                case 'auto_calculate':
                    $locked->analysis_state = $calculator->calculateForMatch($locked);
                    $locked->active_scene = 'analysis';
                    break;

                case 'reset':
                    $locked->analysis_state = OverlayMatch::defaultAnalysisState();
                    break;
            }

            $locked->last_action = [
                'action_id' => (string) Str::uuid(),
                'kind' => 'analysis_update',
                'timestamp' => now()->toIso8601String(),
            ];
            $locked->state_version = $locked->state_version + 1;
            $locked->save();

            return $locked;
        });

        return response()->json([
            'state_version' => $updatedMatch->state_version,
            'match' => $updatedMatch->toOverlayPayload(),
        ]);
    }
}
