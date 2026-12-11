<?php

namespace App\Services;

use App\Models\Hero;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Throwable;

class MlbbHeroVoiceService
{
    private const WIKI_API = 'https://mobile-legends.fandom.com/api.php';

    /**
     * Ensure local cached voice files exist for the given hero and return their public URLs.
     *
     * @return array{voice_pick_url: ?string, voice_ban_url: ?string}
     */
    public function ensureVoice(Hero $hero, bool $force = false): array
    {
        if (! $force && ! empty($hero->voice_pick_url) && $this->localPublicFileExists($hero->voice_pick_url)) {
            return [
                'voice_pick_url' => $hero->voice_pick_url,
                'voice_ban_url' => $hero->voice_ban_url,
            ];
        }

        $wikiPage = $this->resolveAudioWikiPageTitle($hero->name);
        $wikitext = $this->fetchAudioWikitext($wikiPage);

        if ($wikitext === null) {
            return [
                'voice_pick_url' => $hero->voice_pick_url,
                'voice_ban_url' => $hero->voice_ban_url,
            ];
        }

        $pickFile = $this->extractQuoteFile($wikitext, [
            'Hero selection',
            'Hero Selection',
            'Selection',
        ]);
        $banFile = $this->extractQuoteFile($wikitext, [
            'Hero ban',
            'Hero Ban',
            'Ban',
            'Hero death',
            'Hero Death',
        ]);

        $fileTitles = array_values(array_unique(array_filter([$pickFile, $banFile])));
        if ($fileTitles === []) {
            return [
                'voice_pick_url' => $hero->voice_pick_url,
                'voice_ban_url' => $hero->voice_ban_url,
            ];
        }

        $cdnUrls = $this->resolveWikiFileUrls($fileTitles);

        $pickUrl = $hero->voice_pick_url;
        if ($pickFile !== null && isset($cdnUrls[$pickFile])) {
            $cached = $this->downloadToPublicSfx($cdnUrls[$pickFile], $hero->slug.'-pick');
            if ($cached !== null) {
                $pickUrl = $cached;
            }
        }

        $banUrl = $hero->voice_ban_url;
        if ($banFile !== null && isset($cdnUrls[$banFile])) {
            $cached = $this->downloadToPublicSfx($cdnUrls[$banFile], $hero->slug.'-ban');
            if ($cached !== null) {
                $banUrl = $cached;
            }
        }

        if ($pickUrl !== $hero->voice_pick_url || $banUrl !== $hero->voice_ban_url) {
            $hero->voice_pick_url = $pickUrl;
            $hero->voice_ban_url = $banUrl;
            $hero->save();
        }

        return [
            'voice_pick_url' => $pickUrl,
            'voice_ban_url' => $banUrl,
        ];
    }

    private function localPublicFileExists(?string $publicUrl): bool
    {
        if (! is_string($publicUrl) || ! str_starts_with($publicUrl, '/sfx/')) {
            return false;
        }

        return File::exists(public_path(ltrim($publicUrl, '/')));
    }

    private function resolveAudioWikiPageTitle(string $heroName): string
    {
        $clean = trim($heroName);
        $clean = str_replace(' ', '_', $clean);

        return $clean.'/Audio';
    }

    private function fetchAudioWikitext(string $pageTitle): ?string
    {
        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');

        try {
            $response = Http::withHeaders(['User-Agent' => $userAgent])
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(10)
                ->get(self::WIKI_API, [
                    'action' => 'parse',
                    'page' => $pageTitle,
                    'prop' => 'wikitext',
                    'format' => 'json',
                ]);

            if (! $response->successful()) {
                return null;
            }

            $wikitextMap = $response->json('parse.wikitext');
            $wikitext = is_array($wikitextMap) ? ($wikitextMap['*'] ?? null) : null;

            return is_string($wikitext) && $wikitext !== '' ? $wikitext : null;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Extract the first audio filename from the matching wikitext section.
     *
     * @param  list<string>  $sectionNames
     */
    private function extractQuoteFile(string $wikitext, array $sectionNames): ?string
    {
        foreach ($sectionNames as $section) {
            $pattern = '/==+\s*'.preg_quote($section, '/').'\s*==+([\s\S]*?)(?:\n==|\z)/i';
            if (preg_match($pattern, $wikitext, $sectionMatch) === 1) {
                $block = $sectionMatch[1];
                if (preg_match('/\{\{Aq\|([^|}\s]+\.(?:ogg|mp3|wav))/i', $block, $fileMatch) === 1) {
                    return trim($fileMatch[1]);
                }
            }
        }

        return null;
    }

    /**
     * Resolve Fandom File: titles to direct CDN URLs in a single API call.
     *
     * @param  list<string>  $filenames
     * @return array<string, string>
     */
    private function resolveWikiFileUrls(array $filenames): array
    {
        $titles = array_map(static fn (string $name): string => 'File:'.$name, $filenames);
        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');

        try {
            $response = Http::withHeaders(['User-Agent' => $userAgent])
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(10)
                ->get(self::WIKI_API, [
                    'action' => 'query',
                    'titles' => implode('|', $titles),
                    'prop' => 'imageinfo',
                    'iiprop' => 'url',
                    'format' => 'json',
                ]);

            if (! $response->successful()) {
                return [];
            }

            $pages = data_get($response->json(), 'query.pages', []);
            if (! is_array($pages)) {
                return [];
            }

            $byLowerName = [];
            foreach ($pages as $page) {
                $title = (string) data_get($page, 'title', '');
                $url = data_get($page, 'imageinfo.0.url');
                if ($title !== '' && is_string($url) && $url !== '') {
                    $cleanName = preg_replace('/^File:/i', '', $title) ?? $title;
                    $byLowerName[strtolower(str_replace(' ', '_', $cleanName))] = $url;
                }
            }

            $mapped = [];
            foreach ($filenames as $filename) {
                $lookup = strtolower(str_replace(' ', '_', $filename));
                if (isset($byLowerName[$lookup])) {
                    $mapped[$filename] = $byLowerName[$lookup];
                }
            }

            return $mapped;
        } catch (Throwable) {
            return [];
        }
    }

    private function downloadToPublicSfx(string $sourceUrl, string $baseFilename): ?string
    {
        $userAgent = (string) config('services.mlbb_api.user_agent', 'MlbbStreamOverlay/1.0');

        try {
            $response = Http::withHeaders(['User-Agent' => $userAgent])
                ->connectTimeout(5)
                ->timeout(15)
                ->get($sourceUrl);

            if (! $response->successful() || $response->body() === '') {
                return null;
            }

            $ext = 'ogg';
            if (preg_match('/\.(mp3|wav|ogg)(?:\?|$)/i', $sourceUrl, $extMatch) === 1) {
                $ext = strtolower($extMatch[1]);
            }

            $dir = public_path('sfx/heroes');
            File::ensureDirectoryExists($dir);

            $filename = $baseFilename.'.'.$ext;
            File::put($dir.DIRECTORY_SEPARATOR.$filename, $response->body());

            return '/sfx/heroes/'.$filename;
        } catch (Throwable) {
            return null;
        }
    }
}
