<?php

namespace App\Console\Commands;

use App\Services\MlbbHeroSyncService;
use Illuminate\Console\Command;
use Throwable;

class SyncMlbbHeroesCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'mlbb:sync-heroes {--artworks : Sekaligus unduh artwork 500x500 untuk semua hero} {--stats : Sekaligus unduh meta stats (win/pick/ban rate & ability) untuk semua hero}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Unduh dan cache data JSON hero MLBB dari arena.rone.dev ke penyimpanan lokal dan database';

    /**
     * Execute the console command.
     */
    public function handle(MlbbHeroSyncService $syncService): int
    {
        $this->info('Menghubungi Rone Arena API...');

        try {
            $result = $syncService->sync();
        } catch (Throwable $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->info(sprintf(
            'Berhasil menyinkronkan %d hero dari %s pada %s.',
            $result['synced'],
            $result['source'],
            $result['synced_at']
        ));

        if ($this->option('artworks')) {
            $this->info('Mengunduh artwork 500x500 untuk hero yang belum memiliki cache...');
            $cached = $syncService->syncMissingArtworks(function (int $batch, int $total, int $updated): void {
                $this->line(sprintf('Batch %d/%d selesai (%d artwork tercache).', $batch, $total, $updated));
            });
            $this->info(sprintf('Total %d artwork 500x500 berhasil dicache.', $cached));
        }

        if ($this->option('stats')) {
            $this->info('Mengunduh meta stats (win/pick/ban rate & ability) untuk semua hero...');
            $cachedStats = $syncService->syncAllHeroStats(function (int $batch, int $total, int $updated): void {
                $this->line(sprintf('Batch stats %d/%d selesai (%d hero diperbarui).', $batch, $total, $updated));
            });
            $this->info(sprintf('Total %d pembaruan stats hero berhasil dicache.', $cachedStats));
        }

        return self::SUCCESS;
    }
}
