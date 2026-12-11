import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Input, Label } from '../ui/Input';

const LANE_SLOTS = ['EXP Lane', 'Jungler', 'Mid Lane', 'Gold Lane', 'Roamer'];

export default function SubRosterModal({ open, onClose, match, onSave, submitting }) {
    const [bluePlayers, setBluePlayers] = useState(['', '', '', '', '']);
    const [redPlayers, setRedPlayers] = useState(['', '', '', '', '']);
    const [blueCoach, setBlueCoach] = useState('');
    const [redCoach, setRedCoach] = useState('');

    useEffect(() => {
        if (!open || !match) {
            return;
        }
        setBluePlayers([...(match.blue_players || ['', '', '', '', ''])]);
        setRedPlayers([...(match.red_players || ['', '', '', '', ''])]);
        setBlueCoach(match.draft_state?.blue_coach_name || '[COACH A]');
        setRedCoach(match.draft_state?.red_coach_name || '[COACH B]');
    }, [open, match]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        await onSave({
            blue_players: bluePlayers.map((v, i) => v.trim() || `[Player ${i + 1}]`),
            red_players: redPlayers.map((v, i) => v.trim() || `[Player ${i + 1}]`),
            blue_coach_name: blueCoach.trim() || '[COACH A]',
            red_coach_name: redCoach.trim() || '[COACH B]',
        });
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            large
            title="Ganti Pemain Cadangan / Roster Match Aktif"
            subtitle="Perubahan ini hanya berlaku pada match aktif saat ini tanpa mengubah daftar tim permanen."
            footer={
                <>
                    <Button onClick={onClose} disabled={submitting}>
                        Batal
                    </Button>
                    <Button variant="primary" type="submit" form="sub-roster-form" disabled={submitting}>
                        {submitting ? 'Menyimpan...' : 'Terapkan di Match Ini'}
                    </Button>
                </>
            }
        >
            <form id="sub-roster-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--blue)]">
                        {match?.blue_team_name || 'Blue Side'}
                    </div>
                    {LANE_SLOTS.map((laneLabel, idx) => (
                        <div key={`sub-blue-${laneLabel}`}>
                            <Label htmlFor={`sub-b-${idx}`}>{laneLabel}</Label>
                            <Input
                                id={`sub-b-${idx}`}
                                small
                                value={bluePlayers[idx] || ''}
                                onChange={(e) => {
                                    const next = [...bluePlayers];
                                    next[idx] = e.target.value;
                                    setBluePlayers(next);
                                }}
                            />
                        </div>
                    ))}
                    <div>
                        <Label htmlFor="sub-b-coach">Coach Blue</Label>
                        <Input
                            id="sub-b-coach"
                            small
                            value={blueCoach}
                            onChange={(e) => setBlueCoach(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--red)]">
                        {match?.red_team_name || 'Red Side'}
                    </div>
                    {LANE_SLOTS.map((laneLabel, idx) => (
                        <div key={`sub-red-${laneLabel}`}>
                            <Label htmlFor={`sub-r-${idx}`}>{laneLabel}</Label>
                            <Input
                                id={`sub-r-${idx}`}
                                small
                                value={redPlayers[idx] || ''}
                                onChange={(e) => {
                                    const next = [...redPlayers];
                                    next[idx] = e.target.value;
                                    setRedPlayers(next);
                                }}
                            />
                        </div>
                    ))}
                    <div>
                        <Label htmlFor="sub-r-coach">Coach Red</Label>
                        <Input
                            id="sub-r-coach"
                            small
                            value={redCoach}
                            onChange={(e) => setRedCoach(e.target.value)}
                        />
                    </div>
                </div>
            </form>
        </Dialog>
    );
}
