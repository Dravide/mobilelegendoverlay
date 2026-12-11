import LogoImage from '../LogoImage';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

export default function OverviewSection({
    activeEvent,
    activeMatch,
    teamsCount,
    matchesCount,
    eventGamesCount,
    overlayUrls,
    onCopyUrl,
    onEditEvent,
    onOpenTeamModal,
    onOpenMatchModal,
    onNavigateLive,
}) {
    const urlItems = [
        { label: 'Master Auto-Scene (Recommended OBS)', url: overlayUrls?.master },
        { label: 'Draft Pick Overlay', url: overlayUrls?.draft },
        { label: 'Draft Analysis Overlay', url: overlayUrls?.analysis },
        { label: 'In-Game HUD Overlay', url: overlayUrls?.ingame },
        { label: 'Victory Overlay', url: overlayUrls?.victory },
    ].filter((u) => Boolean(u.url));

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="m-0 text-[22px] font-bold tracking-tight">Overview Event</h1>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--text-muted)]">
                        Ringkasan branding turnamen, daftar tim, dan URL OBS sebelum siaran dimulai.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button onClick={onOpenTeamModal}>+ Tambah Tim</Button>
                    <Button onClick={onOpenMatchModal}>+ Buat Match Baru</Button>
                    <Button variant="primary" onClick={onNavigateLive}>
                        Buka Live Console
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
                <Card>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-2)]">
                                    <LogoImage
                                        src={activeEvent?.event_logo_url}
                                        alt={activeEvent?.name || 'Event Logo'}
                                        className="h-full w-full object-contain p-1"
                                        placeholder="EVT"
                                        placeholderClassName="text-xs font-bold text-[var(--text-muted)]"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="m-0 text-lg font-bold tracking-tight">
                                            {activeEvent?.name || 'Event'}
                                        </h2>
                                        <Badge variant="live">
                                            {activeEvent?.status === 'archived' ? 'Arsip' : 'Aktif'}
                                        </Badge>
                                    </div>
                                    <div className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                                        Room Slug: /{activeEvent?.slug} | Format: {activeEvent?.default_format || 'BO3'}
                                    </div>
                                </div>
                            </div>
                            <Button size="sm" onClick={() => onEditEvent(activeEvent)}>
                                Edit Branding Event
                            </Button>
                        </div>

                        <div className="flex items-center gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)]">
                                <LogoImage
                                    src={activeEvent?.sponsor_logo_url}
                                    alt="Sponsor"
                                    className="h-full w-full object-contain p-1"
                                    placeholder="SPN"
                                    placeholderClassName="text-[11px] font-bold text-[var(--text-muted)]"
                                />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[11px] text-[var(--text-muted)]">Official Partner / Sponsor</div>
                                <div className="truncate text-[13px] font-semibold">
                                    {activeEvent?.sponsor_name || 'Official Partner'}
                                </div>
                            </div>
                        </div>

                        {activeMatch && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg)] px-3.5 py-3">
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--emerald)]">
                                        Match Aktif - {activeMatch.label || 'Live Match'}
                                    </div>
                                    <div className="mt-0.5 text-[15px] font-bold">
                                        {activeMatch.blue_team_name}{' '}
                                        <span className="tabular text-[var(--text-muted)]">
                                            ({activeMatch.blue_series_score} - {activeMatch.red_series_score})
                                        </span>{' '}
                                        {activeMatch.red_team_name}
                                    </div>
                                    <div className="text-xs text-[var(--text-muted)]">
                                        {activeMatch.series_format} - Game {activeMatch.game_number}
                                    </div>
                                </div>
                                <Button size="sm" variant="primary" onClick={onNavigateLive}>
                                    Masuk ke Live Control
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                        <div className="text-xs text-[var(--text-muted)]">Tim Terdaftar</div>
                        <div className="tabular mt-1 text-2xl font-bold">{teamsCount}</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                        <div className="text-xs text-[var(--text-muted)]">Match di Event Ini</div>
                        <div className="tabular mt-1 text-2xl font-bold">{matchesCount}</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                        <div className="text-xs text-[var(--text-muted)]">Total Game Tercatat</div>
                        <div className="tabular mt-1 text-2xl font-bold">{eventGamesCount}</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
                        <div className="text-xs text-[var(--text-muted)]">Kesiapan Siaran</div>
                        <div
                            className={`mt-2 text-base font-bold ${
                                teamsCount >= 2 ? 'text-[var(--emerald)]' : 'text-[var(--gold)]'
                            }`}
                        >
                            {teamsCount >= 2 ? 'Siap Siaran' : 'Butuh Min. 2 Tim'}
                        </div>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div>
                        <CardTitle>Browser Source OBS untuk Event Ini</CardTitle>
                        <CardDescription>
                            URL terikat ke slug event aktif ({activeEvent?.slug}). Pasang sekali di OBS Studio sepanjang
                            turnamen.
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {urlItems.map((item) => (
                        <div
                            key={item.label}
                            className="flex items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg)] px-3 py-2.5"
                        >
                            <div className="min-w-0">
                                <div className="text-xs font-semibold">{item.label}</div>
                                <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                                    {item.url}
                                </div>
                            </div>
                            <Button size="sm" onClick={() => onCopyUrl(item.url, item.label)}>
                                Salin
                            </Button>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
