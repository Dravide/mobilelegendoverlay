<?php

namespace App\Models;

use Database\Factories\TournamentEventFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class TournamentEvent extends Model
{
    /** @use HasFactory<TournamentEventFactory> */
    use HasFactory;

    /**
     * @var string
     */
    protected $table = 'events';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'slug',
        'default_format',
        'sponsor_name',
        'event_logo_path',
        'sponsor_logo_path',
        'status',
        'active_match_id',
    ];

    /**
     * Teams registered inside this tournament event.
     *
     * @return HasMany<Team, $this>
     */
    public function teams(): HasMany
    {
        return $this->hasMany(Team::class, 'tournament_event_id');
    }

    /**
     * Matches belonging to this tournament event.
     *
     * @return HasMany<OverlayMatch, $this>
     */
    public function matches(): HasMany
    {
        return $this->hasMany(OverlayMatch::class, 'tournament_event_id');
    }

    /**
     * Currently active live match for this event room.
     *
     * @return BelongsTo<OverlayMatch, $this>
     */
    public function activeMatch(): BelongsTo
    {
        return $this->belongsTo(OverlayMatch::class, 'active_match_id');
    }

    /**
     * Ensure a default tournament event exists and links the default live match.
     */
    public static function firstOrCreateDefault(): self
    {
        $existing = static::query()->orderBy('id')->first();
        if ($existing !== null) {
            return $existing;
        }

        $defaultMatch = OverlayMatch::firstOrCreateDefault();
        $rawName = trim((string) $defaultMatch->tournament_name);
        $name = ($rawName !== '' && $rawName !== '[NAMA TURNAMEN]') ? $rawName : 'MLBB Broadcast Event';

        $baseSlug = Str::slug($name) ?: 'default-event';
        if (OverlayMatch::query()->where('slug', $baseSlug)->exists() && $baseSlug === 'live') {
            $baseSlug = 'default-event';
        }

        $event = static::query()->create([
            'name' => $name,
            'slug' => $baseSlug,
            'default_format' => $defaultMatch->series_format ?: 'BO3',
            'sponsor_name' => 'Official Partner',
            'event_logo_path' => $defaultMatch->event_logo_path,
            'sponsor_logo_path' => $defaultMatch->sponsor_logo_path,
            'status' => 'active',
            'active_match_id' => $defaultMatch->id,
        ]);

        if ($defaultMatch->tournament_event_id === null) {
            $defaultMatch->tournament_event_id = $event->id;
            $defaultMatch->saveQuietly();
        }

        return $event;
    }

    /**
     * Find the active overlay match for this event without creating a placeholder row.
     */
    public function findActiveMatch(): ?OverlayMatch
    {
        if ($this->active_match_id !== null) {
            $active = OverlayMatch::query()->find($this->active_match_id);
            if ($active !== null && (int) $active->tournament_event_id === (int) $this->id) {
                return $active;
            }
        }

        $fallback = $this->matches()->orderByDesc('id')->first();
        if ($fallback !== null) {
            $this->active_match_id = $fallback->id;
            $this->saveQuietly();

            return $fallback;
        }

        return null;
    }

    /**
     * Build a non-persisted placeholder match payload when an event has no scheduled matches yet.
     */
    public function makePlaceholderMatch(): OverlayMatch
    {
        return new OverlayMatch([
            'tournament_event_id' => $this->id,
            'slug' => $this->slug,
            'series_key' => (string) Str::uuid(),
            'tournament_name' => $this->name,
            'label' => 'Belum Ada Match',
            'event_logo_path' => $this->event_logo_path,
            'sponsor_logo_path' => $this->sponsor_logo_path,
            'series_format' => $this->default_format ?: 'BO3',
            'game_number' => 1,
            'status' => 'scheduled',
            'active_scene' => 'draft',
            'blue_team_name' => '[TEAM A]',
            'red_team_name' => '[TEAM B]',
            'blue_series_score' => 0,
            'red_series_score' => 0,
            'blue_players' => OverlayMatch::defaultPlayers(),
            'red_players' => OverlayMatch::defaultPlayers(),
            'draft_state' => OverlayMatch::defaultDraftState(),
            'ingame_state' => OverlayMatch::defaultInGameState(),
            'analysis_state' => OverlayMatch::defaultAnalysisState(),
            'state_version' => 1,
        ]);
    }

    /**
     * Resolve or bootstrap the active overlay match for this tournament event.
     */
    public function resolveActiveMatch(): OverlayMatch
    {
        $existing = $this->findActiveMatch();
        if ($existing !== null) {
            return $existing;
        }

        $slug = Str::slug($this->slug.'-m1-'.Str::lower(Str::random(4)));
        $match = OverlayMatch::query()->create([
            'tournament_event_id' => $this->id,
            'slug' => $slug,
            'series_key' => (string) Str::uuid(),
            'tournament_name' => $this->name,
            'label' => 'Opening Match',
            'event_logo_path' => $this->event_logo_path,
            'sponsor_logo_path' => $this->sponsor_logo_path,
            'series_format' => $this->default_format ?: 'BO3',
            'game_number' => 1,
            'status' => 'live',
            'active_scene' => 'draft',
            'blue_team_name' => '[TEAM A]',
            'red_team_name' => '[TEAM B]',
            'blue_series_score' => 0,
            'red_series_score' => 0,
            'blue_players' => OverlayMatch::defaultPlayers(),
            'red_players' => OverlayMatch::defaultPlayers(),
            'draft_state' => OverlayMatch::defaultDraftState(),
            'ingame_state' => OverlayMatch::defaultInGameState(),
            'analysis_state' => OverlayMatch::defaultAnalysisState(),
            'last_action' => null,
            'state_version' => 1,
        ]);

        $this->active_match_id = $match->id;
        $this->saveQuietly();

        return $match;
    }

    /**
     * Format event data for the Broadcast Studio UI.
     *
     * @return array<string, mixed>
     */
    public function toStudioPayload(): array
    {
        $eventLogoUrl = is_string($this->event_logo_path) && trim($this->event_logo_path) !== ''
            ? Storage::disk('logos')->url($this->event_logo_path)
            : null;
        $sponsorLogoUrl = is_string($this->sponsor_logo_path) && trim($this->sponsor_logo_path) !== ''
            ? Storage::disk('logos')->url($this->sponsor_logo_path)
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'default_format' => $this->default_format,
            'sponsor_name' => $this->sponsor_name,
            'status' => $this->status,
            'active_match_id' => $this->active_match_id,
            'event_logo_url' => $eventLogoUrl,
            'sponsor_logo_url' => $sponsorLogoUrl,
            'teams_count' => (int) ($this->teams_count ?? $this->teams()->count()),
            'matches_count' => (int) ($this->matches_count ?? $this->matches()->count()),
            'overlay_urls' => [
                'master' => route('overlay.master', ['match' => $this->slug]),
                'draft' => route('overlay.draft', ['match' => $this->slug]),
                'analysis' => route('overlay.analysis', ['match' => $this->slug]),
                'ingame' => route('overlay.ingame', ['match' => $this->slug]),
                'victory' => route('overlay.victory', ['match' => $this->slug]),
                'state' => route('matches.state', ['match' => $this->slug]),
            ],
        ];
    }
}
