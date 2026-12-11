<?php

namespace App\Models;

use Database\Factories\HeroFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Hero extends Model
{
    /** @use HasFactory<HeroFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'name',
        'slug',
        'role',
        'secondary_role',
        'lane',
        'specialty',
        'portrait_url',
        'wallpaper_url',
        'voice_pick_url',
        'voice_ban_url',
        'stats_payload',
        'raw_payload',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'external_id' => 'integer',
            'stats_payload' => 'array',
            'raw_payload' => 'array',
        ];
    }
}
