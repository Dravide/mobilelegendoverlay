<?php

namespace Database\Factories;

use App\Models\TournamentEvent;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<TournamentEvent>
 */
class TournamentEventFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = 'MLBB Cup '.fake()->unique()->numberBetween(1, 9999);

        return [
            'name' => $name,
            'slug' => Str::slug($name),
            'default_format' => 'BO3',
            'sponsor_name' => 'Studio Partner',
            'status' => 'active',
        ];
    }
}
