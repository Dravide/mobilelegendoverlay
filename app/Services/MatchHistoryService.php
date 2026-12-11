<?php

namespace App\Services;

use App\Models\MatchGame;
use App\Models\OverlayMatch;
use Illuminate\Support\Str;

class MatchHistoryService
{
    public function ensureSeriesKey(OverlayMatch $match): string
    {
        if (is_string($match->series_key) && trim($match->series_key) !== '') {
            return $match->series_key;
        }

        $seriesKey = (string) Str::uuid();
        $match->series_key = $seriesKey;
        if ($match->exists) {
            $match->saveQuietly();
        }

        return $seriesKey;
    }

    public function resolveEventSlug(?string $tournamentName): string
    {
        $clean = trim((string) $tournamentName);
        if ($clean === '') {
            $clean = '[NAMA TURNAMEN]';
        }

        return Str::slug($clean) ?: 'default-event';
    }

    public function snapshotGame(OverlayMatch $match, ?string $winner = null): MatchGame
    {
        $seriesKey = $this->ensureSeriesKey($match);
        $draft = $match->draft_state ?? OverlayMatch::defaultDraftState();
        $eventName = trim((string) $match->tournament_name) !== ''
            ? trim((string) $match->tournament_name)
            : '[NAMA TURNAMEN]';
        $eventSlug = $this->resolveEventSlug($eventName);
        $gameNumber = max(1, (int) $match->game_number);

        $existing = MatchGame::query()
            ->where('series_key', $seriesKey)
            ->where('game_number', $gameNumber)
            ->first();

        $attributes = [
            'overlay_match_id' => $match->id,
            'event_slug' => $eventSlug,
            'event_name' => $eventName,
            'blue_team_name' => $match->blue_team_name,
            'red_team_name' => $match->red_team_name,
            'blue_players' => array_values($match->blue_players ?? OverlayMatch::defaultPlayers()),
            'red_players' => array_values($match->red_players ?? OverlayMatch::defaultPlayers()),
            'blue_bans' => $this->normalizeSlotIds($draft['blue_bans'] ?? []),
            'red_bans' => $this->normalizeSlotIds($draft['red_bans'] ?? []),
            'blue_picks' => $this->normalizeSlotIds($draft['blue_picks'] ?? []),
            'red_picks' => $this->normalizeSlotIds($draft['red_picks'] ?? []),
            'winner' => $winner ?? $existing?->winner,
            'locked_at' => $existing?->locked_at ?? now(),
        ];

        return MatchGame::query()->updateOrCreate(
            [
                'series_key' => $seriesKey,
                'game_number' => $gameNumber,
            ],
            $attributes,
        );
    }

    public function forgetCurrentGame(OverlayMatch $match): void
    {
        if (! is_string($match->series_key) || $match->series_key === '') {
            return;
        }

        MatchGame::query()
            ->where('series_key', $match->series_key)
            ->where('game_number', (int) $match->game_number)
            ->delete();
    }

    /**
     * Summary of archived games in the active series.
     *
     * @return list<array{
     *     game_number: int,
     *     blue_team_name: string,
     *     red_team_name: string,
     *     winner: ?string,
     *     mlbb_match_id: ?string,
     *     post_match_data: ?array<string, mixed>
     * }>
     */
    public function seriesSummary(OverlayMatch $match): array
    {
        if (! is_string($match->series_key) || $match->series_key === '') {
            return [];
        }

        return MatchGame::query()
            ->where('series_key', $match->series_key)
            ->orderBy('game_number')
            ->get(['game_number', 'blue_team_name', 'red_team_name', 'winner', 'mlbb_match_id', 'post_match_data'])
            ->map(fn (MatchGame $game): array => [
                'game_number' => (int) $game->game_number,
                'blue_team_name' => (string) $game->blue_team_name,
                'red_team_name' => (string) $game->red_team_name,
                'winner' => $game->winner,
                'mlbb_match_id' => $game->mlbb_match_id,
                'post_match_data' => $game->post_match_data,
            ])
            ->values()
            ->all();
    }

    /**
     * Previous game's picks annotated with their live status in the current draft.
     *
     * @return array<string, mixed>|null
     */
    public function previousGame(OverlayMatch $match): ?array
    {
        $gameNumber = (int) $match->game_number;
        if ($gameNumber <= 1 || ! is_string($match->series_key) || $match->series_key === '') {
            return null;
        }

        $prev = MatchGame::query()
            ->where('series_key', $match->series_key)
            ->where('game_number', $gameNumber - 1)
            ->first();

        if ($prev === null) {
            return null;
        }

        $draft = $match->draft_state ?? OverlayMatch::defaultDraftState();
        $currentBlueBans = $this->nonNullIntIds($draft['blue_bans'] ?? []);
        $currentRedBans = $this->nonNullIntIds($draft['red_bans'] ?? []);
        $currentBluePicks = $this->nonNullIntIds($draft['blue_picks'] ?? []);
        $currentRedPicks = $this->nonNullIntIds($draft['red_picks'] ?? []);

        $buildEntry = function (int $heroId, int $slotIndex, string $originalSide, string $originalTeam) use (
            $match,
            $currentBlueBans,
            $currentRedBans,
            $currentBluePicks,
            $currentRedPicks,
        ): array {
            $status = 'available';
            $currentTeam = null;
            $currentSide = null;

            if (in_array($heroId, $currentBlueBans, true)) {
                $status = 'banned';
                $currentSide = 'blue';
                $currentTeam = $match->blue_team_name;
            } elseif (in_array($heroId, $currentRedBans, true)) {
                $status = 'banned';
                $currentSide = 'red';
                $currentTeam = $match->red_team_name;
            } elseif (in_array($heroId, $currentBluePicks, true)) {
                $currentSide = 'blue';
                $currentTeam = $match->blue_team_name;
                $status = $this->sameTeamName($currentTeam, $originalTeam) ? 'repicked' : 'stolen';
            } elseif (in_array($heroId, $currentRedPicks, true)) {
                $currentSide = 'red';
                $currentTeam = $match->red_team_name;
                $status = $this->sameTeamName($currentTeam, $originalTeam) ? 'repicked' : 'stolen';
            }

            return [
                'hero_id' => $heroId,
                'slot_index' => $slotIndex,
                'original_side' => $originalSide,
                'original_team' => $originalTeam,
                'status' => $status,
                'current_team' => $currentTeam,
                'current_side' => $currentSide,
            ];
        };

        $prevBlueEntries = [];
        foreach ($this->normalizeSlotIds($prev->blue_picks ?? []) as $idx => $heroId) {
            if ($heroId !== null) {
                $prevBlueEntries[] = $buildEntry($heroId, $idx, 'blue', (string) $prev->blue_team_name);
            }
        }

        $prevRedEntries = [];
        foreach ($this->normalizeSlotIds($prev->red_picks ?? []) as $idx => $heroId) {
            if ($heroId !== null) {
                $prevRedEntries[] = $buildEntry($heroId, $idx, 'red', (string) $prev->red_team_name);
            }
        }

        if ($prevBlueEntries === [] && $prevRedEntries === []) {
            return null;
        }

        // Group entries by which team is CURRENTLY on Blue Side / Red Side (handles side swaps).
        $currentBlueEntries = $prevBlueEntries;
        $currentRedEntries = $prevRedEntries;
        if ($this->sameTeamName($match->blue_team_name, $prev->red_team_name)
            && ! $this->sameTeamName($match->blue_team_name, $prev->blue_team_name)) {
            $currentBlueEntries = $prevRedEntries;
            $currentRedEntries = $prevBlueEntries;
        }

        return [
            'game_number' => (int) $prev->game_number,
            'blue_team_name' => (string) $prev->blue_team_name,
            'red_team_name' => (string) $prev->red_team_name,
            'winner' => $prev->winner,
            'blue' => $currentBlueEntries,
            'red' => $currentRedEntries,
            'entries' => array_merge($prevBlueEntries, $prevRedEntries),
        ];
    }

    /**
     * Aggregate pick/ban/win counts for the match's current tournament event.
     *
     * @param  list<int>|null  $limitToHeroIds
     * @return array{games: int, heroes: array<int, array{picks: int, bans: int, wins: int, win_rate: float, pick_rate: float, ban_rate: float}>}
     */
    public function eventStats(OverlayMatch $match, ?array $limitToHeroIds = null): array
    {
        $eventSlug = $this->resolveEventSlug($match->tournament_name);
        $eventMatchIds = $match->tournament_event_id
            ? OverlayMatch::query()
                ->where('tournament_event_id', $match->tournament_event_id)
                ->pluck('id')
                ->all()
            : [];

        $games = MatchGame::query()
            ->where(function ($query) use ($eventSlug, $eventMatchIds): void {
                $query->where('event_slug', $eventSlug);
                if ($eventMatchIds !== []) {
                    $query->orWhereIn('overlay_match_id', $eventMatchIds);
                }
            })
            ->get(['blue_bans', 'red_bans', 'blue_picks', 'red_picks', 'winner']);

        $totalGames = $games->count();
        if ($totalGames === 0) {
            return [
                'games' => 0,
                'heroes' => [],
            ];
        }

        $counts = [];
        $ensureBucket = function (int $heroId) use (&$counts): void {
            if (! isset($counts[$heroId])) {
                $counts[$heroId] = ['picks' => 0, 'bans' => 0, 'wins' => 0];
            }
        };

        foreach ($games as $game) {
            $gameBans = array_unique(array_merge(
                $this->nonNullIntIds($game->blue_bans ?? []),
                $this->nonNullIntIds($game->red_bans ?? []),
            ));
            foreach ($gameBans as $heroId) {
                $ensureBucket($heroId);
                $counts[$heroId]['bans']++;
            }

            $bluePicks = array_unique($this->nonNullIntIds($game->blue_picks ?? []));
            foreach ($bluePicks as $heroId) {
                $ensureBucket($heroId);
                $counts[$heroId]['picks']++;
                if ($game->winner === 'blue') {
                    $counts[$heroId]['wins']++;
                }
            }

            $redPicks = array_unique($this->nonNullIntIds($game->red_picks ?? []));
            foreach ($redPicks as $heroId) {
                $ensureBucket($heroId);
                $counts[$heroId]['picks']++;
                if ($game->winner === 'red') {
                    $counts[$heroId]['wins']++;
                }
            }
        }

        $filterSet = $limitToHeroIds !== null
            ? array_flip(array_map('intval', $limitToHeroIds))
            : null;

        $result = [];
        foreach ($counts as $heroId => $stat) {
            if ($filterSet !== null && ! isset($filterSet[$heroId])) {
                continue;
            }
            $picks = $stat['picks'];
            $bans = $stat['bans'];
            $wins = $stat['wins'];
            $result[$heroId] = [
                'picks' => $picks,
                'bans' => $bans,
                'wins' => $wins,
                'win_rate' => $picks > 0 ? round(($wins / $picks) * 100, 1) : 0.0,
                'pick_rate' => round(($picks / $totalGames) * 100, 1),
                'ban_rate' => round(($bans / $totalGames) * 100, 1),
            ];
        }

        return [
            'games' => $totalGames,
            'heroes' => $result,
        ];
    }

    /**
     * Collect all hero IDs from the previous game if present.
     *
     * @return list<int>
     */
    public function previousGameHeroIds(OverlayMatch $match): array
    {
        $gameNumber = (int) $match->game_number;
        if ($gameNumber <= 1 || ! is_string($match->series_key) || $match->series_key === '') {
            return [];
        }

        $prev = MatchGame::query()
            ->where('series_key', $match->series_key)
            ->where('game_number', $gameNumber - 1)
            ->first(['blue_picks', 'red_picks']);

        if ($prev === null) {
            return [];
        }

        return array_values(array_unique(array_merge(
            $this->nonNullIntIds($prev->blue_picks ?? []),
            $this->nonNullIntIds($prev->red_picks ?? []),
        )));
    }

    /**
     * @param  array<int, mixed>  $raw
     * @return list<int|null>
     */
    private function normalizeSlotIds(array $raw): array
    {
        $slots = [];
        for ($i = 0; $i < 5; $i++) {
            $val = $raw[$i] ?? null;
            $slots[] = is_numeric($val) ? (int) $val : null;
        }

        return $slots;
    }

    /**
     * @param  array<int, mixed>  $raw
     * @return list<int>
     */
    private function nonNullIntIds(array $raw): array
    {
        $out = [];
        foreach ($raw as $val) {
            if (is_numeric($val)) {
                $out[] = (int) $val;
            }
        }

        return $out;
    }

    private function sameTeamName(?string $a, ?string $b): bool
    {
        $na = strtolower(trim((string) $a));
        $nb = strtolower(trim((string) $b));

        return $na !== '' && $na === $nb;
    }
}
