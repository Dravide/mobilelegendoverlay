import { useEffect, useMemo, useState } from 'react';
import LogoImage from '../LogoImage';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Input, Label, Select } from '../ui/Input';

const LANE_SLOTS = ['EXP Lane', 'Jungler', 'Mid Lane', 'Gold Lane', 'Roamer'];

export default function CreateMatchModal({
    open,
    onClose,
    activeEvent,
    teams,
    matchesCount,
    onSubmit,
    submitting,
}) {
    const [label, setLabel] = useState('Playoff Match #1');
    const [seriesFormat, setSeriesFormat] = useState('BO3');
    const [blueTeamId, setBlueTeamId] = useState('');
    const [redTeamId, setRedTeamId] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) {
            return;
        }
        setError('');
        setLabel(`Match #${(matchesCount || 0) + 1}`);
        setSeriesFormat(activeEvent?.default_format || 'BO3');
        setBlueTeamId(teams?.[0]?.id ? String(teams[0].id) : '');
        setRedTeamId(teams?.[1]?.id ? String(teams[1].id) : teams?.[0]?.id ? String(teams[0].id) : '');
    }, [open, activeEvent, teams, matchesCount]);

    const blueTeam = useMemo(
        () => (teams || []).find((t) => String(t.id) === String(blueTeamId)) || null,
        [teams, blueTeamId],
    );
    const redTeam = useMemo(
        () => (teams || []).find((t) => String(t.id) === String(redTeamId)) || null,
        [teams, redTeamId],
    );

    const sameTeam = Boolean(blueTeamId && redTeamId && String(blueTeamId) === String(redTeamId));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!blueTeam || !redTeam) {
            setError('Pilih kedua tim terlebih dahulu.');
            return;
        }
        if (sameTeam) {
            setError('Tim Blue Side dan Tim Red Side tidak boleh sama.');
            return;
        }
        const errMsg = await onSubmit({
            label: label.trim() || 'Live Match',
            series_format: seriesFormat,
            blue_team_id: Number(blueTeamId),
            red_team_id: Number(redTeamId),
        });
        if (errMsg) {
            setError(errMsg);
        }
    };

    const renderTeamPreview = (team, side) => {
        if (!team) {
            return null;
        }
        const isBlue = side === 'blue';
        return (
            <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)]">
                        <LogoImage
                            src={team.logo_url}
                            alt={team.name}
                            className="h-full w-full object-contain p-0.5"
                            placeholder={team.tag}
                            placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                        />
                    </div>
                    <div className="min-w-0">
                        <div className={`truncate text-[13px] font-bold ${isBlue ? 'text-[var(--blue)]' : 'text-[var(--red)]'}`}>
                            {team.name}
                        </div>
                        <div className="truncate text-[11px] text-[var(--text-muted)]">
                            Coach: {team.coach_name || '[COACH]'}
                        </div>
                    </div>
                </div>
                {LANE_SLOTS.map((laneLabel, idx) => (
                    <div
                        key={`${side}-${laneLabel}`}
                        className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg)] px-2.5 py-1 text-xs"
                    >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            {laneLabel}
                        </span>
                        <span className="font-semibold">{team.players?.[idx] || '-'}</span>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            large
            title="Buat Match Baru (Tarik Roster Otomatis)"
            subtitle="Pilih Tim Blue Side dan Tim Red Side dari database tim. Logo, coach, dan 5 roster otomatis terpasang."
            footer={
                <>
                    <Button onClick={onClose} disabled={submitting}>
                        Batal
                    </Button>
                    <Button
                        variant="primary"
                        type="submit"
                        form="studio-match-form"
                        disabled={submitting || sameTeam || !blueTeam || !redTeam}
                    >
                        {submitting ? 'Membuat Match...' : 'Buat Match & Buka Live Console'}
                    </Button>
                </>
            }
        >
            <form id="studio-match-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="match-modal-label">Babak / Label Match</Label>
                        <Input
                            id="match-modal-label"
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            placeholder="Upper Bracket Final"
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="match-modal-format">Format Seri</Label>
                        <Select
                            id="match-modal-format"
                            value={seriesFormat}
                            onChange={(e) => setSeriesFormat(e.target.value)}
                        >
                            <option value="BO1">BO1</option>
                            <option value="BO3">BO3</option>
                            <option value="BO5">BO5</option>
                            <option value="BO7">BO7</option>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="match-modal-blue" className="text-[var(--blue)]">
                            Pilih Tim Blue Side
                        </Label>
                        <Select
                            id="match-modal-blue"
                            value={blueTeamId}
                            onChange={(e) => setBlueTeamId(e.target.value)}
                        >
                            {(teams || []).map((t) => (
                                <option key={`blue-${t.id}`} value={t.id}>
                                    {t.name} [{t.tag}]
                                </option>
                            ))}
                        </Select>
                    </div>
                    <div>
                        <Label htmlFor="match-modal-red" className="text-[var(--red)]">
                            Pilih Tim Red Side
                        </Label>
                        <Select
                            id="match-modal-red"
                            value={redTeamId}
                            onChange={(e) => setRedTeamId(e.target.value)}
                        >
                            {(teams || []).map((t) => (
                                <option key={`red-${t.id}`} value={t.id}>
                                    {t.name} [{t.tag}]
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>

                <div>
                    <div className="mb-1.5 text-xs font-medium text-[var(--text)]">
                        Preview Roster Otomatis (Siap Siaran)
                    </div>
                    <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3 sm:grid-cols-2">
                        {renderTeamPreview(blueTeam, 'blue')}
                        {renderTeamPreview(redTeam, 'red')}
                    </div>
                    {sameTeam && (
                        <p className="m-0 mt-1.5 text-xs font-medium text-[var(--red)]">
                            Tim Blue Side dan Tim Red Side tidak boleh sama.
                        </p>
                    )}
                </div>

                {error && !sameTeam && <p className="m-0 text-xs font-medium text-[var(--red)]">{error}</p>}
            </form>
        </Dialog>
    );
}
