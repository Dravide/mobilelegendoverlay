<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateMatchInfoRequest;
use App\Models\OverlayMatch;
use App\Models\TeamLogo;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class MatchInfoController extends Controller
{
    public function update(UpdateMatchInfoRequest $request, OverlayMatch $match): JsonResponse
    {
        $validated = $request->validated();
        $draft = $match->draft_state ?? OverlayMatch::defaultDraftState();

        if (! empty($validated['swap_sides'])) {
            $match->swapSides();
        } else {
            if (array_key_exists('blue_coach_name', $validated)) {
                $draft['blue_coach_name'] = $validated['blue_coach_name'];
            }
            if (array_key_exists('red_coach_name', $validated)) {
                $draft['red_coach_name'] = $validated['red_coach_name'];
            }
            $match->draft_state = $draft;

            if (array_key_exists('blue_team_name', $validated) && $validated['blue_team_name'] !== $match->blue_team_name) {
                $match->blue_logo_path = $this->findSavedTeamLogo((string) $validated['blue_team_name']);
            }
            if (array_key_exists('red_team_name', $validated) && $validated['red_team_name'] !== $match->red_team_name) {
                $match->red_logo_path = $this->findSavedTeamLogo((string) $validated['red_team_name']);
            }

            $match->fill(collect($validated)->except(['swap_sides', 'blue_coach_name', 'red_coach_name'])->all());
        }

        $match->state_version = $match->state_version + 1;
        $match->save();

        return response()->json([
            'state_version' => $match->state_version,
            'match' => $match->toOverlayPayload(),
        ]);
    }

    private function findSavedTeamLogo(string $teamName): ?string
    {
        $slug = Str::slug($teamName);
        if ($slug === '') {
            return null;
        }

        return TeamLogo::query()->where('slug', $slug)->value('logo_path');
    }
}
