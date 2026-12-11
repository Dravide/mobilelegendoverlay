import { useEffect, useState } from 'react';
import LogoImage from '../LogoImage';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Input, Label, Select } from '../ui/Input';

function toSlug(val) {
    return String(val || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export default function EventModal({ open, onClose, existingEvent, activeEvent, onSubmit, submitting }) {
    const isEdit = Boolean(existingEvent);
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [slugTouched, setSlugTouched] = useState(false);
    const [defaultFormat, setDefaultFormat] = useState('BO3');
    const [sponsorName, setSponsorName] = useState('Official Partner');
    const [cloneTeams, setCloneTeams] = useState(false);
    const [eventLogoFile, setEventLogoFile] = useState(null);
    const [sponsorLogoFile, setSponsorLogoFile] = useState(null);
    const [eventPreview, setEventPreview] = useState(null);
    const [sponsorPreview, setSponsorPreview] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) {
            return;
        }
        setError('');
        setEventLogoFile(null);
        setSponsorLogoFile(null);
        setCloneTeams(false);

        if (existingEvent) {
            setName(existingEvent.name || '');
            setSlug(existingEvent.slug || '');
            setSlugTouched(true);
            setDefaultFormat(existingEvent.default_format || 'BO3');
            setSponsorName(existingEvent.sponsor_name || 'Official Partner');
            setEventPreview(existingEvent.event_logo_url || null);
            setSponsorPreview(existingEvent.sponsor_logo_url || null);
        } else {
            setName('');
            setSlug('');
            setSlugTouched(false);
            setDefaultFormat('BO3');
            setSponsorName('Official Partner');
            setEventPreview(null);
            setSponsorPreview(null);
        }
    }, [open, existingEvent]);

    const handleNameChange = (val) => {
        setName(val);
        if (!slugTouched) {
            setSlug(toSlug(val));
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('Nama Event wajib diisi.');
            return;
        }
        const formData = new FormData();
        formData.append('name', name.trim());
        if (slug.trim()) {
            formData.append('slug', toSlug(slug));
        }
        formData.append('default_format', defaultFormat);
        formData.append('sponsor_name', sponsorName.trim());
        if (eventLogoFile) {
            formData.append('event_logo', eventLogoFile);
        }
        if (sponsorLogoFile) {
            formData.append('sponsor_logo', sponsorLogoFile);
        }
        if (!isEdit && cloneTeams && activeEvent?.id) {
            formData.append('clone_teams_from_event_id', String(activeEvent.id));
        }

        const errMsg = await onSubmit(formData, existingEvent?.id || null);
        if (errMsg) {
            setError(errMsg);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            title={isEdit ? 'Edit Event & Branding' : 'Generate Event Baru'}
            subtitle={
                isEdit
                    ? 'Perbarui nama turnamen, room slug, format seri, serta logo event dan sponsor.'
                    : 'Buat turnamen baru sekaligus room OBS overlay terpisah dan ruang statistik event.'
            }
            footer={
                <>
                    <Button onClick={onClose} disabled={submitting}>
                        Batal
                    </Button>
                    <Button variant="primary" type="submit" form="studio-event-form" disabled={submitting}>
                        {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Event' : 'Generate & Aktifkan Event'}
                    </Button>
                </>
            }
        >
            <form id="studio-event-form" onSubmit={handleSave} className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="evt-modal-name">Nama Event</Label>
                        <Input
                            id="evt-modal-name"
                            placeholder="Contoh: MPL ID Season 16"
                            value={name}
                            onChange={(e) => handleNameChange(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="evt-modal-slug">Event Slug / Room Code</Label>
                        <Input
                            id="evt-modal-slug"
                            className="font-mono"
                            placeholder="mpl-id-season-16"
                            value={slug}
                            onChange={(e) => {
                                setSlugTouched(true);
                                setSlug(e.target.value);
                            }}
                        />
                        <p className="m-0 mt-1 text-[11px] text-[var(--text-muted)]">Dipakai pada URL OBS Overlay.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="evt-modal-format">Format Seri Default</Label>
                        <Select
                            id="evt-modal-format"
                            value={defaultFormat}
                            onChange={(e) => setDefaultFormat(e.target.value)}
                        >
                            <option value="BO1">BO1</option>
                            <option value="BO3">BO3</option>
                            <option value="BO5">BO5</option>
                            <option value="BO7">BO7</option>
                        </Select>
                    </div>
                    <div>
                        <Label htmlFor="evt-modal-sponsor">Nama Official Partner / Sponsor</Label>
                        <Input
                            id="evt-modal-sponsor"
                            placeholder="Official Partner"
                            value={sponsorName}
                            onChange={(e) => setSponsorName(e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-[var(--border-subtle)] p-3">
                        <Label htmlFor="evt-modal-logo">Upload Logo Event</Label>
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                <LogoImage
                                    src={eventPreview}
                                    alt="Preview Logo Event"
                                    className="h-full w-full object-contain p-1"
                                    placeholder="EVT"
                                    placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                                />
                            </div>
                            <Input
                                id="evt-modal-logo"
                                small
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        setEventLogoFile(file);
                                        setEventPreview(URL.createObjectURL(file));
                                    }
                                }}
                            />
                        </div>
                    </div>

                    <div className="rounded-md border border-[var(--border-subtle)] p-3">
                        <Label htmlFor="evt-modal-sponsor-logo">Upload Logo Sponsor</Label>
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]">
                                <LogoImage
                                    src={sponsorPreview}
                                    alt="Preview Logo Sponsor"
                                    className="h-full w-full object-contain p-1"
                                    placeholder="SPN"
                                    placeholderClassName="text-[10px] font-bold text-[var(--text-muted)]"
                                />
                            </div>
                            <Input
                                id="evt-modal-sponsor-logo"
                                small
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        setSponsorLogoFile(file);
                                        setSponsorPreview(URL.createObjectURL(file));
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>

                {!isEdit && activeEvent && (
                    <label className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                            type="checkbox"
                            checked={cloneTeams}
                            onChange={(e) => setCloneTeams(e.target.checked)}
                        />
                        Salin daftar tim dari event aktif ({activeEvent.name})
                    </label>
                )}

                {error && <p className="m-0 text-xs font-medium text-[var(--red)]">{error}</p>}
            </form>
        </Dialog>
    );
}
