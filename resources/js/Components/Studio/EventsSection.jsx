import LogoImage from '../LogoImage';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Table, TableCell, TableHead, TableWrapper } from '../ui/Table';

export default function EventsSection({
    events,
    activeEvent,
    onOpenNewEvent,
    onEditEvent,
    onActivateEvent,
    onDeleteEvent,
}) {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="m-0 text-[22px] font-bold tracking-tight">Daftar Event &amp; Generator Turnamen</h1>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--text-muted)]">
                        Generate event baru lengkap dengan slug room OBS, branding sponsor, dan ruang statistik sendiri.
                    </p>
                </div>
                <Button variant="primary" onClick={onOpenNewEvent}>
                    + Generate Event Baru
                </Button>
            </div>

            <Card>
                <TableWrapper>
                    <Table>
                        <thead>
                            <tr>
                                <TableHead>Event</TableHead>
                                <TableHead>Room Slug</TableHead>
                                <TableHead>Format</TableHead>
                                <TableHead>Tim</TableHead>
                                <TableHead>Match</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </tr>
                        </thead>
                        <tbody>
                            {(events || []).map((evt) => {
                                const isActive = Number(evt.id) === Number(activeEvent?.id);
                                return (
                                    <tr key={evt.id} className="hover:bg-[var(--surface-2)]/60">
                                        <TableCell>
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                                    <LogoImage
                                                        src={evt.event_logo_url}
                                                        alt={evt.name}
                                                        className="h-full w-full object-contain p-0.5"
                                                        placeholder="EVT"
                                                        placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                                                    />
                                                </div>
                                                <div>
                                                    <div className="font-semibold">{evt.name}</div>
                                                    <div className="text-[11px] text-[var(--text-muted)]">
                                                        Sponsor: {evt.sponsor_name || 'Official Partner'}
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">/{evt.slug}</TableCell>
                                        <TableCell>
                                            <Badge>{evt.default_format}</Badge>
                                        </TableCell>
                                        <TableCell className="tabular">{evt.teams_count ?? 0}</TableCell>
                                        <TableCell className="tabular">{evt.matches_count ?? 0}</TableCell>
                                        <TableCell>
                                            <Badge variant={isActive ? 'live' : 'default'}>
                                                {isActive ? 'Aktif di Console' : evt.status === 'archived' ? 'Arsip' : 'Siap'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap text-right">
                                            <div className="inline-flex gap-1.5">
                                                {!isActive && (
                                                    <Button size="sm" onClick={() => onActivateEvent(evt.id)}>
                                                        Aktifkan
                                                    </Button>
                                                )}
                                                <Button size="sm" onClick={() => onEditEvent(evt)}>
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="danger"
                                                    disabled={(events || []).length <= 1}
                                                    onClick={() => onDeleteEvent?.(evt)}
                                                >
                                                    Hapus
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </Table>
                </TableWrapper>
            </Card>
        </div>
    );
}
