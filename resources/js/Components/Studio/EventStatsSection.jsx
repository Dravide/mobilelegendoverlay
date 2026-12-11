import { useMemo, useState } from 'react';
import { HERO_ROLES } from '../../lib/overlayHelpers';
import HeroAvatar from '../HeroAvatar';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Table, TableCell, TableHead, TableWrapper } from '../ui/Table';
import { TabsList, TabsTrigger } from '../ui/Tabs';

export default function EventStatsSection({ activeEvent, heroes, eventStats, eventGamesCount }) {
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        const statsMap = eventStats || {};

        return (heroes || [])
            .filter((hero) => {
                const roleMatch =
                    roleFilter === 'All' || hero.role === roleFilter || hero.secondary_role === roleFilter;
                const searchMatch =
                    !q ||
                    hero.name.toLowerCase().includes(q) ||
                    (hero.lane || '').toLowerCase().includes(q);
                return roleMatch && searchMatch;
            })
            .map((hero) => {
                const st = statsMap[String(hero.id)] || statsMap[hero.id] || { picks: 0, bans: 0, wins: 0 };
                const picks = Number(st.picks || 0);
                const bans = Number(st.bans || 0);
                const wins = Number(st.wins || 0);
                const winRate = picks > 0 ? `${((wins / picks) * 100).toFixed(1)}%` : '-';
                const presence =
                    eventGamesCount > 0 ? `${Math.min(100, ((picks + bans) / eventGamesCount) * 100).toFixed(0)}%` : '0%';
                return { hero, picks, bans, wins, winRate, presence };
            })
            .sort((a, b) => b.picks + b.bans - (a.picks + a.bans) || a.hero.name.localeCompare(b.hero.name));
    }, [heroes, eventStats, eventGamesCount, search, roleFilter]);

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="m-0 text-[22px] font-bold tracking-tight">Statistik Hero Event</h1>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--text-muted)]">
                        Akumulasi pick, ban, dan win rate untuk {activeEvent?.name || 'Event'} ({eventGamesCount || 0}{' '}
                        game tercatat).
                    </p>
                </div>
                <Input
                    small
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama hero atau lane..."
                    className="w-[220px]"
                />
            </div>

            <TabsList label="Filter Role Statistik Hero">
                {HERO_ROLES.map((role) => (
                    <TabsTrigger key={role} active={roleFilter === role} onClick={() => setRoleFilter(role)}>
                        {role === 'All' ? 'Semua Role' : role}
                    </TabsTrigger>
                ))}
            </TabsList>

            <Card>
                <TableWrapper className="max-h-[540px] overflow-y-auto">
                    <Table>
                        <thead>
                            <tr>
                                <TableHead>Hero</TableHead>
                                <TableHead>Role / Lane</TableHead>
                                <TableHead>Pick</TableHead>
                                <TableHead>Ban</TableHead>
                                <TableHead>Win</TableHead>
                                <TableHead>Win Rate Event</TableHead>
                                <TableHead>Presence</TableHead>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.hero.id} className="hover:bg-[var(--surface-2)]/60">
                                    <TableCell>
                                        <div className="flex items-center gap-2.5">
                                            <HeroAvatar hero={row.hero} size={28} />
                                            <span className="font-semibold">{row.hero.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs text-[var(--text-muted)]">
                                        {row.hero.role}
                                        {row.hero.lane ? ` - ${row.hero.lane}` : ''}
                                    </TableCell>
                                    <TableCell className="tabular font-semibold">{row.picks}</TableCell>
                                    <TableCell className="tabular text-[var(--red)]">{row.bans}</TableCell>
                                    <TableCell className="tabular text-[var(--emerald)]">{row.wins}</TableCell>
                                    <TableCell className="tabular">{row.winRate}</TableCell>
                                    <TableCell className="tabular">{row.presence}</TableCell>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </TableWrapper>
            </Card>
        </div>
    );
}
