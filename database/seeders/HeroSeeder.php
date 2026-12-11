<?php

namespace Database\Seeders;

use App\Models\Hero;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class HeroSeeder extends Seeder
{
    /**
     * Seed heroes from cached JSON file if present, otherwise use curated starter set.
     */
    public function run(): void
    {
        if (Storage::disk('local')->exists('mlbb/heroes.json')) {
            $decoded = json_decode((string) Storage::disk('local')->get('mlbb/heroes.json'), true);

            if (is_array($decoded) && isset($decoded['heroes']) && is_array($decoded['heroes'])) {
                foreach ($decoded['heroes'] as $row) {
                    if (! is_array($row) || empty($row['slug']) || empty($row['name'])) {
                        continue;
                    }

                    Hero::updateOrCreate(
                        ['slug' => $row['slug']],
                        [
                            'external_id' => $row['external_id'] ?? null,
                            'name' => $row['name'],
                            'role' => $row['role'] ?? 'Fighter',
                            'secondary_role' => $row['secondary_role'] ?? null,
                            'lane' => $row['lane'] ?? null,
                            'specialty' => $row['specialty'] ?? null,
                            'portrait_url' => $row['portrait_url'] ?? null,
                            'wallpaper_url' => $row['wallpaper_url'] ?? null,
                            'raw_payload' => $row['raw_payload'] ?? null,
                        ]
                    );
                }

                return;
            }
        }

        $starterHeroes = [
            ['external_id' => 1, 'name' => 'Miya', 'slug' => 'miya', 'role' => 'Marksman', 'lane' => 'Gold Lane', 'specialty' => 'Finisher / Damage'],
            ['external_id' => 6, 'name' => 'Tigreal', 'slug' => 'tigreal', 'role' => 'Tank', 'lane' => 'Roam', 'specialty' => 'Crowd Control'],
            ['external_id' => 17, 'name' => 'Fanny', 'slug' => 'fanny', 'role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Chase / Burst'],
            ['external_id' => 84, 'name' => 'Ling', 'slug' => 'ling', 'role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Chase / Burst'],
            ['external_id' => 21, 'name' => 'Hayabusa', 'slug' => 'hayabusa', 'role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Chase / Burst'],
            ['external_id' => 26, 'name' => 'Chou', 'slug' => 'chou', 'role' => 'Fighter', 'lane' => 'EXP / Roam', 'specialty' => 'Chase / Control'],
            ['external_id' => 95, 'name' => 'Yu Zhong', 'slug' => 'yu-zhong', 'role' => 'Fighter', 'lane' => 'EXP Lane', 'specialty' => 'Regen / Damage'],
            ['external_id' => 25, 'name' => 'Kagura', 'slug' => 'kagura', 'role' => 'Mage', 'lane' => 'Mid Lane', 'specialty' => 'Poke / Burst'],
            ['external_id' => 110, 'name' => 'Valentina', 'slug' => 'valentina', 'role' => 'Mage', 'lane' => 'Mid Lane', 'specialty' => 'Burst / Copy'],
            ['external_id' => 52, 'name' => 'Pharsa', 'slug' => 'pharsa', 'role' => 'Mage', 'lane' => 'Mid Lane', 'specialty' => 'Burst / Poke'],
            ['external_id' => 105, 'name' => 'Beatrix', 'slug' => 'beatrix', 'role' => 'Marksman', 'lane' => 'Gold Lane', 'specialty' => 'Finisher / Damage'],
            ['external_id' => 65, 'name' => 'Claude', 'slug' => 'claude', 'role' => 'Marksman', 'lane' => 'Gold Lane', 'specialty' => 'Burst / Chase'],
            ['external_id' => 40, 'name' => 'Karrie', 'slug' => 'karrie', 'role' => 'Marksman', 'lane' => 'Gold Lane', 'specialty' => 'Finisher / Damage'],
            ['external_id' => 55, 'name' => 'Angela', 'slug' => 'angela', 'role' => 'Support', 'lane' => 'Roam', 'specialty' => 'Guard / Support'],
            ['external_id' => 102, 'name' => 'Mathilda', 'slug' => 'mathilda', 'role' => 'Support', 'lane' => 'Roam', 'specialty' => 'Initiator / Guard'],
            ['external_id' => 78, 'name' => 'Khufra', 'slug' => 'khufra', 'role' => 'Tank', 'lane' => 'Roam', 'specialty' => 'Initiator / Control'],
            ['external_id' => 117, 'name' => 'Fredrinn', 'slug' => 'fredrinn', 'role' => 'Fighter', 'lane' => 'Jungle / EXP', 'specialty' => 'Damage / Chase'],
            ['external_id' => 118, 'name' => 'Joy', 'slug' => 'joy', 'role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Chase / Damage'],
            ['external_id' => 122, 'name' => 'Nolan', 'slug' => 'nolan', 'role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Chase / Burst'],
            ['external_id' => 120, 'name' => 'Arlott', 'slug' => 'arlott', 'role' => 'Fighter', 'lane' => 'EXP / Roam', 'specialty' => 'Charge / Burst'],
            ['external_id' => 121, 'name' => 'Novaria', 'slug' => 'novaria', 'role' => 'Mage', 'lane' => 'Mid Lane', 'specialty' => 'Burst / Poke'],
            ['external_id' => 124, 'name' => 'Chip', 'slug' => 'chip', 'role' => 'Support', 'lane' => 'Roam', 'specialty' => 'Support / Control'],
            ['external_id' => 125, 'name' => 'Zhuxin', 'slug' => 'zhuxin', 'role' => 'Mage', 'lane' => 'Mid Lane', 'specialty' => 'Damage / Control'],
            ['external_id' => 126, 'name' => 'Suyou', 'slug' => 'suyou', 'role' => 'Assassin', 'lane' => 'Jungle', 'specialty' => 'Chase / Burst'],
        ];

        foreach ($starterHeroes as $hero) {
            Hero::updateOrCreate(
                ['slug' => $hero['slug']],
                [
                    'external_id' => $hero['external_id'],
                    'name' => $hero['name'],
                    'role' => $hero['role'],
                    'secondary_role' => null,
                    'lane' => $hero['lane'],
                    'specialty' => $hero['specialty'],
                    'portrait_url' => null,
                    'wallpaper_url' => null,
                    'raw_payload' => $hero,
                ]
            );
        }
    }
}
