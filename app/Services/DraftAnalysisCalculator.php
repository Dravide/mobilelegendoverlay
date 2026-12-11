<?php

namespace App\Services;

use App\Models\Hero;
use App\Models\OverlayMatch;
use Illuminate\Support\Collection;

class DraftAnalysisCalculator
{
    /**
     * Compute analysis metrics, rating, identity, lanes, and spells for a match.
     *
     * @param  array<string, mixed>|null  $draftOverride
     * @return array<string, mixed>
     */
    public function calculateForMatch(OverlayMatch $match, ?array $draftOverride = null): array
    {
        $current = $match->resolvedAnalysisState();
        $draft = $draftOverride ?? $match->draft_state ?? OverlayMatch::defaultDraftState();

        $blueIds = array_values(array_filter($draft['blue_picks'] ?? [], fn ($id) => is_numeric($id)));
        $redIds = array_values(array_filter($draft['red_picks'] ?? [], fn ($id) => is_numeric($id)));
        $allIds = array_values(array_unique(array_merge($blueIds, $redIds)));

        /** @var Collection<int, Hero> $heroes */
        $heroes = $allIds === []
            ? collect()
            : Hero::query()->whereIn('id', $allIds)->get()->keyBy('id');

        $blueComputed = $this->computeSideAnalysis($draft['blue_picks'] ?? [], $heroes, $current['blue']);
        $redComputed = $this->computeSideAnalysis($draft['red_picks'] ?? [], $heroes, $current['red']);

        $counterDiff = round(
            max(-5.0, min(5.0, ($blueComputed['lineup_rating'] - $redComputed['lineup_rating']) * 0.5)),
            1,
        );
        $blueComputed['counter_index'] = $counterDiff;
        $redComputed['counter_index'] = round(-$counterDiff, 1);

        return [
            'customized' => false,
            'blue' => $blueComputed,
            'red' => $redComputed,
        ];
    }

    /**
     * Compute team metrics, identity, lanes, and battle spells from picked heroes.
     *
     * @param  list<int|null>  $pickIds
     * @param  Collection<int, Hero>  $heroes
     * @param  array<string, mixed>  $existingSide
     * @return array<string, mixed>
     */
    private function computeSideAnalysis(array $pickIds, Collection $heroes, array $existingSide): array
    {
        $metricSums = [
            'early_mid' => 0.0,
            'late_game' => 0.0,
            'damage' => 0.0,
            'survivability' => 0.0,
            'control' => 0.0,
            'push' => 0.0,
        ];
        $defaultLanes = ['EXP', 'JGL', 'MID', 'ROAM', 'GOLD'];
        $lanes = [];
        $spells = [];

        for ($i = 0; $i < 5; $i++) {
            $heroId = $pickIds[$i] ?? null;
            $hero = is_numeric($heroId) ? $heroes->get((int) $heroId) : null;

            if ($hero === null) {
                foreach ($metricSums as $key => $val) {
                    $metricSums[$key] += 5.0;
                }
                $lanes[] = $defaultLanes[$i];
                $spells[] = $this->defaultSpellForLane($defaultLanes[$i]);

                continue;
            }

            $profile = $this->heroMetricProfile($hero);
            foreach ($metricSums as $key => $val) {
                $metricSums[$key] += $profile[$key];
            }

            $lane = $this->inferLane($hero, $defaultLanes[$i]);
            $lanes[] = $lane;
            $spells[] = $this->inferSpell($hero, $lane);
        }

        $metrics = [];
        foreach ($metricSums as $key => $sum) {
            $metrics[$key] = round(max(0.0, min(10.0, $sum / 5.0)), 2);
        }

        $lineupRating = round(array_sum($metrics) / count($metrics), 1);

        return [
            'counter_index' => 0.0,
            'lineup_rating' => $lineupRating,
            'draft_identity' => $this->inferDraftIdentity($metrics),
            'total_used' => (string) ($existingSide['total_used'] ?? '12X'),
            'winrate' => (string) ($existingSide['winrate'] ?? '50.0%'),
            'spells' => $spells,
            'lanes' => $lanes,
            'metrics' => $metrics,
        ];
    }

    /**
     * @return array{early_mid: float, late_game: float, damage: float, survivability: float, control: float, push: float}
     */
    private function heroMetricProfile(Hero $hero): array
    {
        $roleScores = [
            'tank' => ['early_mid' => 6.4, 'late_game' => 6.2, 'damage' => 3.4, 'survivability' => 9.2, 'control' => 8.8, 'push' => 4.0],
            'fighter' => ['early_mid' => 7.6, 'late_game' => 6.2, 'damage' => 6.8, 'survivability' => 7.6, 'control' => 6.8, 'push' => 6.8],
            'assassin' => ['early_mid' => 8.4, 'late_game' => 5.6, 'damage' => 8.8, 'survivability' => 4.2, 'control' => 5.2, 'push' => 6.0],
            'mage' => ['early_mid' => 7.2, 'late_game' => 7.4, 'damage' => 8.4, 'survivability' => 4.4, 'control' => 7.6, 'push' => 5.6],
            'marksman' => ['early_mid' => 4.8, 'late_game' => 9.2, 'damage' => 9.0, 'survivability' => 3.8, 'control' => 4.2, 'push' => 8.8],
            'support' => ['early_mid' => 6.6, 'late_game' => 6.8, 'damage' => 4.0, 'survivability' => 7.4, 'control' => 8.2, 'push' => 4.2],
        ];

        $primary = strtolower((string) $hero->role);
        $base = $roleScores[$primary] ?? ['early_mid' => 6.0, 'late_game' => 6.0, 'damage' => 6.0, 'survivability' => 6.0, 'control' => 6.0, 'push' => 6.0];

        $secondary = strtolower((string) $hero->secondary_role);
        if (isset($roleScores[$secondary])) {
            foreach ($base as $key => $value) {
                $base[$key] = ($value * 0.72) + ($roleScores[$secondary][$key] * 0.28);
            }
        }

        $specialty = strtolower((string) $hero->specialty);
        if (str_contains($specialty, 'crowd control') || str_contains($specialty, 'control') || str_contains($specialty, 'initiator')) {
            $base['control'] += 0.9;
        }
        if (str_contains($specialty, 'regen') || str_contains($specialty, 'guard') || str_contains($specialty, 'heal')) {
            $base['survivability'] += 0.9;
        }
        if (str_contains($specialty, 'burst') || str_contains($specialty, 'damage') || str_contains($specialty, 'finisher')) {
            $base['damage'] += 0.8;
        }
        if (str_contains($specialty, 'push')) {
            $base['push'] += 1.0;
        }
        if (str_contains($specialty, 'poke') || str_contains($specialty, 'harass')) {
            $base['early_mid'] += 0.7;
        }

        foreach ($base as $key => $value) {
            $base[$key] = max(1.0, min(10.0, $value));
        }

        return $base;
    }

    private function inferLane(Hero $hero, string $fallback): string
    {
        $laneText = strtolower((string) $hero->lane);
        if (str_contains($laneText, 'jungle')) {
            return 'JGL';
        }
        if (str_contains($laneText, 'roam')) {
            return 'ROAM';
        }
        if (str_contains($laneText, 'mid')) {
            return 'MID';
        }
        if (str_contains($laneText, 'gold')) {
            return 'GOLD';
        }
        if (str_contains($laneText, 'exp')) {
            return 'EXP';
        }

        return match (strtolower((string) $hero->role)) {
            'assassin' => 'JGL',
            'mage' => 'MID',
            'marksman' => 'GOLD',
            'tank', 'support' => 'ROAM',
            'fighter' => 'EXP',
            default => $fallback,
        };
    }

    private function inferSpell(Hero $hero, string $lane): string
    {
        if ($lane === 'JGL') {
            return 'retribution';
        }
        if (strtolower((string) $hero->role) === 'support') {
            return 'revitalize';
        }
        if (strtolower((string) $hero->role) === 'tank' && $lane === 'EXP') {
            return 'vengeance';
        }

        return $this->defaultSpellForLane($lane);
    }

    private function defaultSpellForLane(string $lane): string
    {
        return match ($lane) {
            'JGL' => 'retribution',
            'ROAM' => 'revitalize',
            default => 'flicker',
        };
    }

    /**
     * @param  array<string, float>  $metrics
     */
    private function inferDraftIdentity(array $metrics): string
    {
        if ($metrics['survivability'] >= 6.4 && $metrics['control'] >= 6.4) {
            return 'SUSTAIN & TEAMFIGHT';
        }
        if ($metrics['early_mid'] >= 7.2 && $metrics['damage'] >= 6.8) {
            return 'EARLY SNOWBALL';
        }
        if ($metrics['late_game'] >= 7.0 && $metrics['damage'] >= 7.0) {
            return 'LATE GAME SCALING';
        }
        if ($metrics['damage'] >= 7.2 && $metrics['control'] >= 6.0) {
            return 'BURST & PICK-OFF';
        }
        if ($metrics['push'] >= 6.8) {
            return 'POKE & PUSH';
        }

        return 'BALANCED TEAMFIGHT';
    }
}
