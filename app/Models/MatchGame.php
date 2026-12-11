<?php

namespace App\Models;

use Database\Factories\MatchGameFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MatchGame extends Model
{
    /** @use HasFactory<MatchGameFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'overlay_match_id',
        'series_key',
        'event_slug',
        'event_name',
        'game_number',
        'blue_team_name',
        'red_team_name',
        'blue_players',
        'red_players',
        'blue_bans',
        'red_bans',
        'blue_picks',
        'red_picks',
        'winner',
        'mlbb_match_id',
        'post_match_data',
        'locked_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'overlay_match_id' => 'integer',
            'game_number' => 'integer',
            'blue_players' => 'array',
            'red_players' => 'array',
            'blue_bans' => 'array',
            'red_bans' => 'array',
            'blue_picks' => 'array',
            'red_picks' => 'array',
            'post_match_data' => 'array',
            'locked_at' => 'datetime',
        ];
    }

    /**
     * Parent live overlay room.
     *
     * @return BelongsTo<OverlayMatch, $this>
     */
    public function overlayMatch(): BelongsTo
    {
        return $this->belongsTo(OverlayMatch::class);
    }
}
