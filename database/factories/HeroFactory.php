<?php

namespace Database\Factories;

use App\Models\Hero;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Hero>
 */
class HeroFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = $this->faker->unique()->firstName().' '.$this->faker->unique()->randomNumber(3);

        return [
            'external_id' => $this->faker->unique()->numberBetween(1, 9999),
            'name' => $name,
            'slug' => Str::slug($name),
            'role' => $this->faker->randomElement(['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support']),
            'secondary_role' => null,
            'lane' => $this->faker->randomElement(['EXP Lane', 'Jungle', 'Mid Lane', 'Gold Lane', 'Roam']),
            'specialty' => 'Damage / Chase',
            'portrait_url' => null,
            'wallpaper_url' => null,
            'raw_payload' => null,
        ];
    }
}
