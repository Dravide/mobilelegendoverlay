import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Select } from '../ui/Input';

const NAV_TITLES = {
    overview: 'Overview Event',
    events: 'Daftar Event',
    teams: 'Tim & Daftar Pemain',
    matches: 'Jadwal Match',
    stats: 'Statistik Event',
    audio: 'Audio & Backsound',
    live: 'Live Control Panel',
};

export default function StudioShell({
    user,
    events,
    activeEvent,
    teamsCount,
    matchesCount,
    currentView,
    onNavigate,
    onSwitchEvent,
    onOpenNewEvent,
    onOpenObsModal,
    theme,
    onToggleTheme,
    children,
}) {
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleNav = (view) => {
        setMobileOpen(false);
        onNavigate(view);
    };

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <div className="grid min-h-screen grid-cols-1 bg-[var(--bg)] text-[var(--text)] lg:grid-cols-[256px_minmax(0,1fr)]">
            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 lg:hidden"
                    aria-hidden="true"
                />
            )}

            {/* Sidebar */}
            <aside
                aria-label="Navigasi Broadcast Studio"
                className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col gap-4 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--surface)] p-3.5 transition-transform duration-150 lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex items-center gap-2.5 px-1.5 py-1">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--primary-bg)] text-xs font-extrabold text-[var(--primary-fg)]">
                        ML
                    </span>
                    <div className="min-w-0">
                        <div className="truncate text-[13px] font-bold leading-tight">Broadcast Studio</div>
                        <div className="text-[11px] text-[var(--text-muted)]">Overlay &amp; Match Console</div>
                    </div>
                </div>

                {/* Active Event Switcher */}
                <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <label
                            htmlFor="sidebar-event-select"
                            className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                        >
                            Event Aktif
                        </label>
                        <Badge variant="live">{activeEvent?.default_format || 'BO3'}</Badge>
                    </div>
                    <Select
                        id="sidebar-event-select"
                        small
                        value={activeEvent?.id || ''}
                        onChange={(e) => onSwitchEvent(Number(e.target.value))}
                        aria-label="Pilih Event Aktif"
                    >
                        {(events || []).map((evt) => (
                            <option key={evt.id} value={evt.id}>
                                {evt.name}
                            </option>
                        ))}
                    </Select>
                    <Button size="sm" variant="primary" onClick={onOpenNewEvent} className="w-full">
                        + Generate Event Baru
                    </Button>
                </div>

                {/* Nav Groups */}
                <nav className="flex flex-col gap-4">
                    <div>
                        <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Persiapan Event
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <button
                                type="button"
                                onClick={() => handleNav('overview')}
                                aria-current={currentView === 'overview' ? 'page' : undefined}
                                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                    currentView === 'overview'
                                        ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                        : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span>Overview Event</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleNav('events')}
                                aria-current={currentView === 'events' ? 'page' : undefined}
                                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                    currentView === 'events'
                                        ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                        : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span>Daftar Event</span>
                                <Badge className="tabular">{(events || []).length}</Badge>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleNav('teams')}
                                aria-current={currentView === 'teams' ? 'page' : undefined}
                                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                    currentView === 'teams'
                                        ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                        : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span>Tim &amp; Daftar Pemain</span>
                                <Badge className="tabular">{teamsCount}</Badge>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleNav('matches')}
                                aria-current={currentView === 'matches' ? 'page' : undefined}
                                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                    currentView === 'matches'
                                        ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                        : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span>Jadwal Match</span>
                                <Badge className="tabular">{matchesCount}</Badge>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleNav('stats')}
                                aria-current={currentView === 'stats' ? 'page' : undefined}
                                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                    currentView === 'stats'
                                        ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                        : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span>Statistik Event</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleNav('audio')}
                                aria-current={currentView === 'audio' ? 'page' : undefined}
                                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                    currentView === 'audio'
                                        ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                        : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span>Audio &amp; Backsound</span>
                            </button>
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Siaran Live
                        </div>
                        <button
                            type="button"
                            onClick={() => handleNav('live')}
                            aria-current={currentView === 'live' ? 'page' : undefined}
                            className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                                currentView === 'live'
                                    ? 'border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                                    : 'border-transparent font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                            }`}
                        >
                            <span>Live Control Panel</span>
                            <Badge variant="live">
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                LIVE
                            </Badge>
                        </button>
                    </div>
                </nav>

                {/* Footer */}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">{user?.email || 'operator@studio.local'}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{user?.name || 'Broadcast Producer'}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={handleLogout}>
                        Keluar
                    </Button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex min-w-0 flex-col">
                <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface)] px-4 lg:px-6">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <Button size="sm" onClick={() => setMobileOpen(true)} className="lg:hidden">
                            Menu
                        </Button>
                        <div className="flex min-w-0 items-center gap-2 text-[13px]">
                            <span className="hidden max-w-[220px] truncate text-[var(--text-muted)] sm:inline">
                                {activeEvent?.name || 'Event'}
                            </span>
                            <span className="hidden text-[var(--text-muted)] sm:inline">/</span>
                            <span className="truncate font-semibold">{NAV_TITLES[currentView] || 'Studio'}</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button size="sm" onClick={onOpenObsModal}>
                            URL OBS
                        </Button>
                        <Button size="sm" onClick={onToggleTheme}>
                            Tema: {theme === 'dark' ? 'Dark' : 'Light'}
                        </Button>
                    </div>
                </header>

                <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 p-4 lg:p-6">{children}</main>
            </div>
        </div>
    );
}
