import LogoImage from '../LogoImage';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Table, TableCell, TableHead, TableWrapper } from '../ui/Table';

export default function MatchesSection({
    matches,
    activeMatchId,
    onNewMatch,
    onActivateMatch,
    onDeleteMatch,
}) {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="m-0 text-[22px] font-bold tracking-tight">Jadwal Match</h1>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--text-muted)]">
                        Pilih Tim Blue Side dan Red Side yang sudah terdaftar. Seluruh roster dan logo langsung terpasang.
                    </p>
                </div>
                <Button variant="primary" onClick={onNewMatch}>
                    + Buat Match Baru
                </Button>
            </div>

            <Card>
                <TableWrapper>
                    <Table>
                        <thead>
                            <tr>
                                <TableHead>Match / Babak</TableHead>
                                <TableHead>Blue Side</TableHead>
                                <TableHead>Skor</TableHead>
                                <TableHead>Red Side</TableHead>
                                <TableHead>Format &amp; Game</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </tr>
                        </thead>
                        <tbody>
                            {(matches || []).length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">
                                        Belum ada match terjadwal pada event ini.
                                    </td>
                                </tr>
                            ) : (
                                (matches || []).map((item) => {
                                    const isCurrent = Number(item.id) === Number(activeMatchId);
                                    return (
                                        <tr key={item.id} className="hover:bg-[var(--surface-2)]/60">
                                            <TableCell className="font-semibold">{item.label}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                                        <LogoImage
                                                            src={item.blue_logo_url}
                                                            alt={item.blue_team_name}
                                                            className="h-full w-full object-contain p-0.5"
                                                            placeholder={item.blue_tag || 'BLU'}
                                                            placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                                                        />
                                                    </div>
                                                    <span className="font-semibold text-[var(--blue)]">
                                                        {item.blue_team_name}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="tabular font-bold">
                                                {item.blue_series_score} - {item.red_series_score}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                                        <LogoImage
                                                            src={item.red_logo_url}
                                                            alt={item.red_team_name}
                                                            className="h-full w-full object-contain p-0.5"
                                                            placeholder={item.red_tag || 'RED'}
                                                            placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                                                        />
                                                    </div>
                                                    <span className="font-semibold text-[var(--red)]">
                                                        {item.red_team_name}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {item.series_format} - Game {item.game_number}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={isCurrent || item.status === 'live' ? 'live' : 'default'}>
                                                    {isCurrent ? 'Live' : item.status === 'finished' ? 'Selesai' : 'Siap'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-right">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        variant={isCurrent ? 'primary' : 'default'}
                                                        onClick={() => onActivateMatch(item.slug || item.id)}
                                                    >
                                                        {isCurrent ? 'Sedang Live (Buka)' : 'Aktifkan di Live Console'}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="danger"
                                                        onClick={() => onDeleteMatch?.(item)}
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </Table>
                </TableWrapper>
            </Card>
        </div>
    );
}
