import { useEffect, useState } from 'react';
import LogoImage from '../LogoImage';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Input, Label } from '../ui/Input';

const LANE_SLOTS = ['EXP Lane', 'Jungler', 'Mid Lane', 'Gold Lane', 'Roamer'];

export default function TeamModal({ open, onClose, existingTeam, onSubmit, submitting }) {
    const isEdit = Boolean(existingTeam);
    const [name, setName] = useState('');
    const [tag, setTag] = useState('');
    const [coachName, setCoachName] = useState('');
    const [players, setPlayers] = useState(['', '', '', '', '']);
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) {
            return;
        }
        setError('');
        setLogoFile(null);
        if (existingTeam) {
            setName(existingTeam.name || '');
            setTag(existingTeam.tag || '');
            setCoachName(existingTeam.coach_name || '');
            setPlayers(
                Array.isArray(existingTeam.players) && existingTeam.players.length === 5
                    ? [...existingTeam.players]
                    : ['', '', '', '', ''],
            );
            setLogoPreview(existingTeam.logo_url || null);
        } else {
            setName('');
            setTag('');
            setCoachName('');
            setPlayers(['', '', '', '', '']);
            setLogoPreview(null);
        }
    }, [open, existingTeam]);

    const handleSave = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('Nama Tim wajib diisi.');
            return;
        }
        const computedTag = (tag.trim() || name.trim().slice(0, 3)).toUpperCase();
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('tag', computedTag);
        formData.append('coach_name', coachName.trim() || '[COACH]');
        players.forEach((p, idx) => {
            formData.append(`players[${idx}]`, p.trim() || `Player ${idx + 1}`);
        });
        if (logoFile) {
            formData.append('logo', logoFile);
        }

        const errMsg = await onSubmit(formData, existingTeam?.id || null);
        if (errMsg) {
            setError(errMsg);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            title={isEdit ? `Edit Tim: ${existingTeam.name}` : 'Tambah Tim & Daftar Pemain'}
            subtitle="Isi roster 5 pemain per lane satu kali saja agar otomatis ditarik saat membuat match."
            footer={
                <>
                    <Button onClick={onClose} disabled={submitting}>
                        Batal
                    </Button>
                    <Button variant="primary" type="submit" form="studio-team-form" disabled={submitting}>
                        {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Tim'}
                    </Button>
                </>
            }
        >
            <form id="studio-team-form" onSubmit={handleSave} className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
                    <div>
                        <Label htmlFor="team-modal-name">Nama Tim</Label>
                        <Input
                            id="team-modal-name"
                            placeholder="Contoh: ONIC Esports"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="team-modal-tag">Tag (3-5 huruf)</Label>
                        <Input
                            id="team-modal-tag"
                            className="font-mono uppercase"
                            maxLength={10}
                            placeholder="ONC"
                            value={tag}
                            onChange={(e) => setTag(e.target.value.toUpperCase())}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="team-modal-coach">Nama Coach</Label>
                        <Input
                            id="team-modal-coach"
                            placeholder="Coach Adi"
                            value={coachName}
                            onChange={(e) => setCoachName(e.target.value)}
                        />
                    </div>
                    <div>
                        <Label htmlFor="team-modal-logo">Upload Logo Tim (PNG/JPG/WebP)</Label>
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                <LogoImage
                                    src={logoPreview}
                                    alt="Preview Logo Tim"
                                    className="h-full w-full object-contain p-0.5"
                                    placeholder={tag || 'TM'}
                                    placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                                />
                            </div>
                            <Input
                                id="team-modal-logo"
                                small
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        setLogoFile(file);
                                        setLogoPreview(URL.createObjectURL(file));
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-3">
                    <div className="mb-2 text-xs font-semibold text-[var(--text)]">Daftar 5 Pemain Utama</div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {LANE_SLOTS.map((laneLabel, idx) => (
                            <div key={laneLabel}>
                                <Label htmlFor={`team-modal-p-${idx}`}>{laneLabel}</Label>
                                <Input
                                    id={`team-modal-p-${idx}`}
                                    small
                                    placeholder={`Nama ${laneLabel}`}
                                    value={players[idx] || ''}
                                    onChange={(e) => {
                                        const next = [...players];
                                        next[idx] = e.target.value;
                                        setPlayers(next);
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {error && <p className="m-0 text-xs font-medium text-[var(--red)]">{error}</p>}
            </form>
        </Dialog>
    );
}
