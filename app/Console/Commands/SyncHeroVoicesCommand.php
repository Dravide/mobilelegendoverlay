<?php

namespace App\Console\Commands;

use App\Models\Hero;
use App\Services\MlbbHeroVoiceService;
use Illuminate\Console\Command;

class SyncHeroVoicesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'mlbb:sync-voices {--hero= : Sync only a specific hero slug} {--limit=0 : Limit number of heroes to sync} {--force : Re-download already cached voices}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Download and cache MLBB hero pick and ban voice lines from Fandom Wiki';

    /**
     * Execute the console command.
     */
    public function handle(MlbbHeroVoiceService $voiceService): int
    {
        $query = Hero::query()->orderBy('name');

        if ($slug = $this->option('hero')) {
            $query->where('slug', $slug);
        }

        $limit = (int) $this->option('limit');
        if ($limit > 0) {
            $query->limit($limit);
        }

        $heroes = $query->get();
        if ($heroes->isEmpty()) {
            $this->warn('No matching heroes found.');

            return self::SUCCESS;
        }

        $force = (bool) $this->option('force');
        $synced = 0;

        foreach ($heroes as $hero) {
            $result = $voiceService->ensureVoice($hero, $force);
            if (! empty($result['voice_pick_url']) || ! empty($result['voice_ban_url'])) {
                $synced++;
                $this->line(sprintf('[OK] %s -> pick: %s | ban: %s', $hero->name, $result['voice_pick_url'] ?? '-', $result['voice_ban_url'] ?? '-'));
            } else {
                $this->warn(sprintf('[SKIP] %s (voice not found on wiki)', $hero->name));
            }
        }

        $this->info(sprintf('Done: %d/%d heroes synced.', $synced, $heroes->count()));

        return self::SUCCESS;
    }
}
