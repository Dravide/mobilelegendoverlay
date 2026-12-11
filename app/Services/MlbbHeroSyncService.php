<?php

namespace App\Services;

use App\Models\Hero;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class MlbbHeroSyncService
{
    /**
     * Fetch hero list and role/lane metadata from Rone Arena API and store locally.
     *
     * @return array{synced: int, source: string, synced_at: string}
     */
    public function sync(): array
    {
        $baseUrls = array_values(array_unique(array_filter([
            rtrim((string) config('services.mlbb_api.base_url'), '/'),
            rtrim((string) config('services.mlbb_api.fallback_url'), '/'),
        ])));

        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');
        $lastError = 'No API base URL configured.';

        foreach ($baseUrls as $baseUrl) {
            foreach (['/heroes?size=200', '/heroes', '/hero-list'] as $endpoint) {
                $url = $baseUrl.$endpoint;

                try {
                    $response = Http::withHeaders(['User-Agent' => $userAgent])
                        ->acceptJson()
                        ->connectTimeout(5)
                        ->timeout(15)
                        ->retry([200, 500], 0, function (Throwable $exception): bool {
                            return $exception instanceof ConnectionException
                                || ($exception instanceof RequestException
                                    && ($exception->response->serverError() || $exception->response->status() === 429));
                        })
                        ->get($url);

                    if (! $response->successful()) {
                        $lastError = sprintf('HTTP %d from %s', $response->status(), $url);

                        continue;
                    }

                    $payload = $response->json();
                    $records = $this->extractRecords($payload);

                    if ($records === []) {
                        $lastError = sprintf('Empty hero list from %s', $url);

                        continue;
                    }

                    $positionsMap = $this->fetchPositionsMap($baseUrl, $userAgent);
                    $rankStatsMap = $this->fetchRankStatsMap($baseUrl, $userAgent);
                    $normalized = $this->normalizeRecords($records, $positionsMap);

                    if ($normalized === []) {
                        $lastError = sprintf('Could not normalize hero records from %s', $url);

                        continue;
                    }

                    $syncedAt = now()->toIso8601String();

                    Storage::disk('local')->put(
                        'mlbb/heroes.json',
                        json_encode([
                            'source' => $url,
                            'synced_at' => $syncedAt,
                            'count' => count($normalized),
                            'heroes' => $normalized,
                        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
                    );

                    foreach ($normalized as $heroData) {
                        $existing = Hero::query()->where('slug', $heroData['slug'])->first();
                        $smallmapUrl = data_get($heroData['raw_payload'], 'data.hero.data.smallmap');
                        $preservedWallpaper = ($existing && is_string($existing->wallpaper_url) && $existing->wallpaper_url !== '' && $existing->wallpaper_url !== $smallmapUrl)
                            ? $existing->wallpaper_url
                            : null;

                        $existingStats = is_array($existing?->stats_payload) ? $existing->stats_payload : [];
                        $relations = $this->extractRelationsFromRawPayload($heroData['raw_payload']);
                        $rankStats = ($heroData['external_id'] !== null && isset($rankStatsMap[$heroData['external_id']]))
                            ? $rankStatsMap[$heroData['external_id']]
                            : [];
                        $mergedStats = array_merge($existingStats, $relations, $rankStats);

                        Hero::updateOrCreate(
                            ['slug' => $heroData['slug']],
                            [
                                'external_id' => $heroData['external_id'],
                                'name' => $heroData['name'],
                                'role' => $heroData['role'],
                                'secondary_role' => $heroData['secondary_role'],
                                'lane' => $heroData['lane'],
                                'specialty' => $heroData['specialty'] ?? $existing?->specialty,
                                'portrait_url' => $heroData['portrait_url'],
                                'wallpaper_url' => $heroData['wallpaper_url'] ?? $preservedWallpaper,
                                'stats_payload' => $mergedStats !== [] ? $mergedStats : null,
                                'raw_payload' => $heroData['raw_payload'],
                            ]
                        );
                    }

                    return [
                        'synced' => count($normalized),
                        'source' => $url,
                        'synced_at' => $syncedAt,
                    ];
                } catch (Throwable $exception) {
                    $lastError = $exception->getMessage();
                }
            }
        }

        throw new RuntimeException('Gagal menyinkronkan JSON hero dari API: '.$lastError);
    }

    /**
     * Ensure high-resolution (500x500) hero painting/artwork is cached on the Hero model.
     */
    public function ensureArtwork(Hero $hero): ?string
    {
        $smallmapUrl = data_get($hero->raw_payload, 'data.hero.data.smallmap');

        if (is_string($hero->wallpaper_url) && $hero->wallpaper_url !== '' && $hero->wallpaper_url !== $smallmapUrl) {
            return $hero->wallpaper_url;
        }

        if ($hero->external_id === null) {
            return $hero->portrait_url;
        }

        $baseUrls = array_values(array_unique(array_filter([
            rtrim((string) config('services.mlbb_api.base_url'), '/'),
            rtrim((string) config('services.mlbb_api.fallback_url'), '/'),
        ])));
        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');

        foreach ($baseUrls as $baseUrl) {
            try {
                $response = Http::withHeaders(['User-Agent' => $userAgent])
                    ->acceptJson()
                    ->connectTimeout(2)
                    ->timeout(4)
                    ->get($baseUrl.'/heroes/'.$hero->external_id);

                if (! $response->successful()) {
                    continue;
                }

                $payload = $response->json();
                $artwork = $this->extractArtworkFromPayload($payload);
                $detail = $this->extractDetailStatsFromPayload($payload);

                if ($detail['stats'] !== [] || $detail['specialty'] !== null) {
                    $existingStats = is_array($hero->stats_payload) ? $hero->stats_payload : [];
                    $relations = $this->extractRelationsFromRawPayload($hero->raw_payload);
                    $hero->stats_payload = array_merge($existingStats, $relations, $detail['stats']);
                    if ($detail['specialty'] !== null) {
                        $hero->specialty = $detail['specialty'];
                    }
                }

                if (is_string($artwork) && $artwork !== '') {
                    $hero->wallpaper_url = $artwork;
                    $hero->save();

                    return $artwork;
                }

                if ($detail['stats'] !== []) {
                    $hero->save();
                }
            } catch (Throwable) {
                continue;
            }
        }

        return $hero->portrait_url;
    }

    /**
     * Batch-fetch and cache 500x500 artwork for heroes missing wallpaper_url.
     */
    public function syncMissingArtworks(?callable $onProgress = null): int
    {
        $baseUrl = rtrim((string) config('services.mlbb_api.base_url'), '/');
        $fallbackUrl = rtrim((string) config('services.mlbb_api.fallback_url'), '/');
        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');

        $targets = Hero::query()
            ->whereNotNull('external_id')
            ->get()
            ->filter(function (Hero $hero): bool {
                $smallmapUrl = data_get($hero->raw_payload, 'data.hero.data.smallmap');

                return empty($hero->wallpaper_url) || $hero->wallpaper_url === $smallmapUrl;
            })
            ->values();

        if ($targets->isEmpty()) {
            return 0;
        }

        $updated = 0;
        $chunks = $targets->chunk(15);
        $totalChunks = $chunks->count();

        foreach ($chunks as $chunkIndex => $chunk) {
            $responses = Http::pool(function (Pool $pool) use ($chunk, $baseUrl, $userAgent) {
                $requests = [];
                foreach ($chunk as $hero) {
                    $requests[] = $pool->as((string) $hero->id)
                        ->withHeaders(['User-Agent' => $userAgent])
                        ->acceptJson()
                        ->connectTimeout(4)
                        ->timeout(10)
                        ->get($baseUrl.'/heroes/'.$hero->external_id);
                }

                return $requests;
            });

            foreach ($chunk as $hero) {
                $resp = $responses[(string) $hero->id] ?? null;
                $artwork = null;

                if ($resp instanceof Response && $resp->successful()) {
                    $artwork = $this->extractArtworkFromPayload($resp->json());
                } elseif ($fallbackUrl !== '' && $fallbackUrl !== $baseUrl) {
                    try {
                        $fbResp = Http::withHeaders(['User-Agent' => $userAgent])
                            ->acceptJson()
                            ->connectTimeout(3)
                            ->timeout(6)
                            ->get($fallbackUrl.'/heroes/'.$hero->external_id);

                        if ($fbResp->successful()) {
                            $artwork = $this->extractArtworkFromPayload($fbResp->json());
                        }
                    } catch (Throwable) {
                        $artwork = null;
                    }
                }

                if (is_string($artwork) && $artwork !== '') {
                    $hero->wallpaper_url = $artwork;
                    $hero->save();
                    $updated++;
                }
            }

            if ($onProgress !== null) {
                $onProgress($chunkIndex + 1, $totalChunks, $updated);
            }

            if ($chunkIndex < $totalChunks - 1) {
                usleep(3200000);
            }
        }

        if ($updated > 0) {
            $this->refreshJsonCacheFromDatabase($baseUrl.'/heroes?size=200');
        }

        return $updated;
    }

    /**
     * Batch-fetch and cache meta win/pick/ban rates, ability bars, specialty, and relations.
     */
    public function syncAllHeroStats(?callable $onProgress = null): int
    {
        $baseUrl = rtrim((string) config('services.mlbb_api.base_url'), '/');
        $fallbackUrl = rtrim((string) config('services.mlbb_api.fallback_url'), '/');
        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');

        $rankStatsMap = $this->fetchRankStatsMap($baseUrl, $userAgent);
        if ($rankStatsMap === [] && $fallbackUrl !== '' && $fallbackUrl !== $baseUrl) {
            $rankStatsMap = $this->fetchRankStatsMap($fallbackUrl, $userAgent);
        }

        $updated = 0;
        $allHeroes = Hero::query()->orderBy('name')->get();

        foreach ($allHeroes as $hero) {
            $existingStats = is_array($hero->stats_payload) ? $hero->stats_payload : [];
            $relations = $this->extractRelationsFromRawPayload($hero->raw_payload);
            $rankStats = ($hero->external_id !== null && isset($rankStatsMap[$hero->external_id]))
                ? $rankStatsMap[$hero->external_id]
                : [];
            $merged = array_merge($existingStats, $relations, $rankStats);

            if ($merged !== [] && $merged !== $existingStats) {
                $hero->stats_payload = $merged;
                $hero->save();
                $updated++;
            }
        }

        $targets = $allHeroes
            ->filter(function (Hero $hero): bool {
                if ($hero->external_id === null) {
                    return false;
                }
                $stats = is_array($hero->stats_payload) ? $hero->stats_payload : [];

                return ! array_key_exists('offense', $stats);
            })
            ->values();

        if ($targets->isEmpty()) {
            return $updated;
        }

        $chunks = $targets->chunk(15);
        $totalChunks = $chunks->count();

        foreach ($chunks as $chunkIndex => $chunk) {
            $responses = Http::pool(function (Pool $pool) use ($chunk, $baseUrl, $userAgent) {
                $requests = [];
                foreach ($chunk as $hero) {
                    $requests[] = $pool->as((string) $hero->id)
                        ->withHeaders(['User-Agent' => $userAgent])
                        ->acceptJson()
                        ->connectTimeout(4)
                        ->timeout(10)
                        ->get($baseUrl.'/heroes/'.$hero->external_id);
                }

                return $requests;
            });

            foreach ($chunk as $hero) {
                $resp = $responses[(string) $hero->id] ?? null;
                $payload = ($resp instanceof Response && $resp->successful()) ? $resp->json() : null;

                if ($payload === null && $fallbackUrl !== '' && $fallbackUrl !== $baseUrl) {
                    try {
                        $fbResp = Http::withHeaders(['User-Agent' => $userAgent])
                            ->acceptJson()
                            ->connectTimeout(3)
                            ->timeout(6)
                            ->get($fallbackUrl.'/heroes/'.$hero->external_id);

                        if ($fbResp->successful()) {
                            $payload = $fbResp->json();
                        }
                    } catch (Throwable) {
                        $payload = null;
                    }
                }

                if (! is_array($payload)) {
                    continue;
                }

                $detail = $this->extractDetailStatsFromPayload($payload);
                $artwork = $this->extractArtworkFromPayload($payload);
                $existingStats = is_array($hero->stats_payload) ? $hero->stats_payload : [];
                $relations = $this->extractRelationsFromRawPayload($hero->raw_payload);
                $merged = array_merge($existingStats, $relations, $detail['stats']);

                $changed = false;
                if ($merged !== [] && $merged !== $existingStats) {
                    $hero->stats_payload = $merged;
                    $changed = true;
                }
                if ($detail['specialty'] !== null && $detail['specialty'] !== $hero->specialty) {
                    $hero->specialty = $detail['specialty'];
                    $changed = true;
                }
                if (empty($hero->wallpaper_url) && is_string($artwork) && $artwork !== '') {
                    $hero->wallpaper_url = $artwork;
                    $changed = true;
                }

                if ($changed) {
                    $hero->save();
                    $updated++;
                }
            }

            if ($onProgress !== null) {
                $onProgress($chunkIndex + 1, $totalChunks, $updated);
            }

            if ($chunkIndex < $totalChunks - 1) {
                usleep(1200000);
            }
        }

        if ($updated > 0) {
            $this->refreshJsonCacheFromDatabase($baseUrl.'/heroes?size=200');
        }

        return $updated;
    }

    /**
     * Extract win/pick/ban percentages keyed by MLBB hero ID from /heroes/rank.
     *
     * @return array<int, array{win_rate: float, pick_rate: float, ban_rate: float}>
     */
    private function fetchRankStatsMap(string $baseUrl, string $userAgent): array
    {
        if ($baseUrl === '') {
            return [];
        }

        try {
            $response = Http::withHeaders(['User-Agent' => $userAgent])
                ->acceptJson()
                ->connectTimeout(4)
                ->timeout(12)
                ->get($baseUrl.'/heroes/rank?size=200');

            if (! $response->successful()) {
                return [];
            }

            $records = $this->extractRecords($response->json());
            $map = [];

            foreach ($records as $record) {
                if (! is_array($record)) {
                    continue;
                }

                $inner = $record['data'] ?? $record;
                $heroId = $inner['main_heroid'] ?? $inner['hero_id'] ?? null;
                if (! is_numeric($heroId)) {
                    continue;
                }

                $map[(int) $heroId] = [
                    'win_rate' => round((float) ($inner['main_hero_win_rate'] ?? 0) * 100, 2),
                    'pick_rate' => round((float) ($inner['main_hero_appearance_rate'] ?? 0) * 100, 2),
                    'ban_rate' => round((float) ($inner['main_hero_ban_rate'] ?? 0) * 100, 2),
                ];
            }

            return $map;
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * Extract strong, weak, and synergy external hero IDs from raw_payload.
     *
     * @param  array<string, mixed>|null  $rawPayload
     * @return array{strong_ids?: list<int>, weak_ids?: list<int>, assist_ids?: list<int>}
     */
    private function extractRelationsFromRawPayload(?array $rawPayload): array
    {
        if (! is_array($rawPayload)) {
            return [];
        }

        $relation = data_get($rawPayload, 'data.relation') ?? data_get($rawPayload, 'relation') ?? [];
        if (! is_array($relation)) {
            return [];
        }

        $extractIds = function (mixed $node): array {
            $raw = is_array($node) ? ($node['target_hero_id'] ?? []) : [];
            if (! is_array($raw)) {
                return [];
            }

            $ids = [];
            foreach ($raw as $val) {
                if (is_numeric($val) && (int) $val > 0) {
                    $ids[] = (int) $val;
                }
            }

            return array_values(array_unique($ids));
        };

        $out = [];
        $strong = $extractIds($relation['strong'] ?? null);
        $weak = $extractIds($relation['weak'] ?? null);
        $assist = $extractIds($relation['assist'] ?? null);

        if ($strong !== []) {
            $out['strong_ids'] = $strong;
        }
        if ($weak !== []) {
            $out['weak_ids'] = $weak;
        }
        if ($assist !== []) {
            $out['assist_ids'] = $assist;
        }

        return $out;
    }

    /**
     * Extract attribute bars, specialty, and tagline from /heroes/{external_id}.
     *
     * @return array{stats: array<string, mixed>, specialty: ?string}
     */
    private function extractDetailStatsFromPayload(mixed $payload): array
    {
        $heroData = data_get($payload, 'data.records.0.data.hero.data')
            ?? data_get($payload, 'data.hero.data')
            ?? [];

        if (! is_array($heroData) || $heroData === []) {
            return ['stats' => [], 'specialty' => null];
        }

        $stats = [];
        $abilities = $heroData['abilityshow'] ?? [];
        if (is_array($abilities) && count($abilities) >= 4) {
            $stats['durability'] = max(0, min(100, (int) ($abilities[0] ?? 0)));
            $stats['offense'] = max(0, min(100, (int) ($abilities[1] ?? 0)));
            $stats['control'] = max(0, min(100, (int) ($abilities[2] ?? 0)));
            $stats['difficulty'] = max(0, min(100, (int) ($abilities[3] ?? 0)));
        }

        $specialty = null;
        $rawSpecialty = $heroData['speciality'] ?? $heroData['specialty'] ?? null;
        if (is_array($rawSpecialty)) {
            $parts = array_values(array_filter(array_map(fn ($v) => trim((string) $v), $rawSpecialty)));
            if ($parts !== []) {
                $specialty = implode(' / ', $parts);
            }
        } elseif (is_string($rawSpecialty) && trim($rawSpecialty) !== '') {
            $specialty = trim($rawSpecialty);
        }

        if (is_string($heroData['story'] ?? null) && trim($heroData['story']) !== '') {
            $stats['tagline'] = Str::limit(trim((string) $heroData['story']), 120);
        }

        return [
            'stats' => $stats,
            'specialty' => $specialty,
        ];
    }

    private function extractArtworkFromPayload(mixed $payload): ?string
    {
        $artwork = data_get($payload, 'data.records.0.data.head_big')
            ?? data_get($payload, 'data.records.0.data.hero.data.squareheadbig')
            ?? data_get($payload, 'data.records.0.data.hero.data.painting')
            ?? data_get($payload, 'data.hero.data.painting')
            ?? data_get($payload, 'data.wallpaper');

        return is_string($artwork) && $artwork !== '' ? $artwork : null;
    }

    private function refreshJsonCacheFromDatabase(string $source): void
    {
        $heroes = Hero::query()->orderBy('name')->get()->map(fn (Hero $hero): array => [
            'external_id' => $hero->external_id,
            'name' => $hero->name,
            'slug' => $hero->slug,
            'role' => $hero->role,
            'secondary_role' => $hero->secondary_role,
            'lane' => $hero->lane,
            'specialty' => $hero->specialty,
            'portrait_url' => $hero->portrait_url,
            'wallpaper_url' => $hero->wallpaper_url,
            'raw_payload' => $hero->raw_payload,
        ])->values()->all();

        Storage::disk('local')->put(
            'mlbb/heroes.json',
            json_encode([
                'source' => $source,
                'synced_at' => now()->toIso8601String(),
                'count' => count($heroes),
                'heroes' => $heroes,
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );
    }

    /**
     * Fetch role and lane metadata from /heroes/positions when available.
     *
     * @return array<int|string, array{role: ?string, secondary_role: ?string, lane: ?string}>
     */
    private function fetchPositionsMap(string $baseUrl, string $userAgent): array
    {
        try {
            $response = Http::withHeaders(['User-Agent' => $userAgent])
                ->acceptJson()
                ->connectTimeout(4)
                ->timeout(12)
                ->get($baseUrl.'/heroes/positions?size=200');

            if (! $response->successful()) {
                return [];
            }

            $records = $this->extractRecords($response->json());
            $map = [];

            foreach ($records as $record) {
                if (! is_array($record)) {
                    continue;
                }

                $inner = $record['data'] ?? $record;
                $heroData = $inner['hero']['data'] ?? $inner['hero'] ?? $inner;
                $heroId = $inner['hero_id'] ?? $inner['id'] ?? null;
                $name = $heroData['name'] ?? null;

                $roles = $this->extractTitles($heroData['sortid'] ?? [], 'sort_title');
                $lanes = $this->extractTitles($heroData['roadsort'] ?? [], 'road_sort_title');

                $meta = [
                    'role' => isset($roles[0]) ? Str::title($roles[0]) : null,
                    'secondary_role' => isset($roles[1]) ? Str::title($roles[1]) : null,
                    'lane' => $lanes !== [] ? implode(' / ', $lanes) : null,
                ];

                if ($heroId !== null) {
                    $map[(int) $heroId] = $meta;
                }

                if (is_string($name) && $name !== '') {
                    $map[Str::slug($name)] = $meta;
                }
            }

            return $map;
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * Extract list of hero records from known API envelope shapes.
     *
     * @return list<array<string, mixed>>
     */
    private function extractRecords(mixed $payload): array
    {
        if (! is_array($payload)) {
            return [];
        }

        if (isset($payload['data']['records']) && is_array($payload['data']['records'])) {
            return array_values($payload['data']['records']);
        }

        if (isset($payload['data']) && is_array($payload['data']) && array_is_list($payload['data'])) {
            return $payload['data'];
        }

        if (isset($payload['records']) && is_array($payload['records'])) {
            return array_values($payload['records']);
        }

        if (array_is_list($payload)) {
            return $payload;
        }

        return [];
    }

    /**
     * Normalize raw records into the Hero database schema.
     *
     * @param  list<array<string, mixed>>  $records
     * @param  array<int|string, array{role: ?string, secondary_role: ?string, lane: ?string}>  $positionsMap
     * @return list<array<string, mixed>>
     */
    private function normalizeRecords(array $records, array $positionsMap): array
    {
        $normalized = [];

        foreach ($records as $record) {
            if (! is_array($record)) {
                continue;
            }

            $inner = $record['data'] ?? $record;
            $heroNode = $inner['hero']['data'] ?? $inner['hero'] ?? $inner;

            $name = $heroNode['name'] ?? $inner['name'] ?? $record['name'] ?? null;
            if (! is_string($name) || trim($name) === '') {
                continue;
            }

            $name = trim($name);
            $slugSource = $inner['slug'] ?? $inner['key'] ?? $record['slug'] ?? $record['key'] ?? $name;
            $slug = Str::slug((string) $slugSource);
            if ($slug === '') {
                $slug = Str::slug($name);
            }

            $externalId = $inner['hero_id'] ?? $inner['id'] ?? $record['hero_id'] ?? $record['id'] ?? null;
            $externalId = is_numeric($externalId) ? (int) $externalId : null;

            $posMeta = ($externalId !== null && isset($positionsMap[$externalId]))
                ? $positionsMap[$externalId]
                : ($positionsMap[$slug] ?? []);

            $directRoles = $this->extractTitles($heroNode['sortid'] ?? [], 'sort_title');
            $rawRole = $inner['role'] ?? $record['role'] ?? ($directRoles[0] ?? null);
            $role = is_string($rawRole) && $rawRole !== ''
                ? Str::title($rawRole)
                : ($posMeta['role'] ?? 'Fighter');

            $secondaryRole = $inner['secondary_role'] ?? $record['secondary_role'] ?? ($directRoles[1] ?? ($posMeta['secondary_role'] ?? null));
            $secondaryRole = is_string($secondaryRole) && $secondaryRole !== '' ? Str::title($secondaryRole) : null;

            $rawLanes = $inner['lanes'] ?? $inner['lane'] ?? $record['lanes'] ?? $record['lane'] ?? null;
            $lane = null;
            if (is_array($rawLanes)) {
                $lane = implode(' / ', array_filter(array_map('strval', $rawLanes)));
            } elseif (is_string($rawLanes) && $rawLanes !== '') {
                $lane = $rawLanes;
            } elseif (! empty($posMeta['lane'])) {
                $lane = $posMeta['lane'];
            }

            $rawSpecialty = $inner['specialty'] ?? $record['specialty'] ?? $heroNode['speciality'] ?? null;
            $specialty = is_array($rawSpecialty)
                ? implode(' / ', array_filter(array_map('strval', $rawSpecialty)))
                : (is_string($rawSpecialty) && $rawSpecialty !== '' ? $rawSpecialty : null);

            $portrait = $heroNode['head']
                ?? $inner['portrait']
                ?? $inner['avatar_url']
                ?? $inner['avatar']
                ?? $record['portrait']
                ?? $record['avatar_url']
                ?? $heroNode['smallmap']
                ?? null;

            $wallpaper = $heroNode['painting']
                ?? $inner['wallpaper']
                ?? $inner['illustration']
                ?? $record['wallpaper']
                ?? null;

            $normalized[] = [
                'external_id' => $externalId,
                'name' => $name,
                'slug' => $slug,
                'role' => $role,
                'secondary_role' => $secondaryRole,
                'lane' => $lane,
                'specialty' => $specialty,
                'portrait_url' => is_string($portrait) && $portrait !== '' ? $portrait : null,
                'wallpaper_url' => is_string($wallpaper) && $wallpaper !== '' ? $wallpaper : null,
                'raw_payload' => $record,
            ];
        }

        return $normalized;
    }

    /**
     * Extract non-empty title strings from Moonton/Rone nested sort arrays.
     *
     * @return list<string>
     */
    private function extractTitles(mixed $items, string $key): array
    {
        if (! is_array($items)) {
            return [];
        }

        $titles = [];
        foreach ($items as $item) {
            if (! is_array($item)) {
                continue;
            }

            $val = $item['data'][$key] ?? $item[$key] ?? null;
            if (is_string($val) && trim($val) !== '') {
                $titles[] = trim($val);
            }
        }

        return array_values(array_unique($titles));
    }
}
