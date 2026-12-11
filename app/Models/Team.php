<?php

namespace App\Models;

use Database\Factories\TeamFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Team extends Model
{
    /** @use HasFactory<TeamFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'tournament_event_id',
        'name',
        'tag',
        'coach_name',
        'logo_path',
        'players',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'players' => 'array',
        ];
    }

    /**
     * Parent tournament event.
     *
     * @return BelongsTo<TournamentEvent, $this>
     */
    public function event(): BelongsTo
    {
        return $this->belongsTo(TournamentEvent::class, 'tournament_event_id');
    }

    /**
     * Normalize stored player names into a 5-slot list.
     *
     * @return list<string>
     */
    public function normalizedPlayers(): array
    {
        $raw = is_array($this->players) ? array_values($this->players) : [];
        $result = [];

        for ($i = 0; $i < 5; $i++) {
            $value = trim((string) ($raw[$i] ?? ''));
            $result[] = $value !== '' ? $value : '[Player '.($i + 1).']';
        }

        return $result;
    }

    /**
     * Format team attributes for Studio UI consumption.
     *
     * @return array<string, mixed>
     */
    public function toStudioPayload(): array
    {
        $logoUrl = is_string($this->logo_path) && trim($this->logo_path) !== ''
            ? Storage::disk('logos')->url($this->logo_path)
            : null;

        return [
            'id' => $this->id,
            'tournament_event_id' => $this->tournament_event_id,
            'name' => $this->name,
            'tag' => $this->tag,
            'coach_name' => $this->coach_name,
            'logo_url' => $logoUrl,
            'players' => $this->normalizedPlayers(),
        ];
    }
}
