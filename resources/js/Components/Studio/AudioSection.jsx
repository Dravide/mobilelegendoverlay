import { useRef, useState } from 'react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (n <= 0) return '0 B';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AudioSection({ slots, loading, onUploadSlot, onDeleteSlot }) {
    const [uploadingKey, setUploadingKey] = useState(null);
    const [deletingKey, setDeletingKey] = useState(null);
    const fileInputsRef = useRef({});

    const handleFileSelect = async (slotKey, e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file || !onUploadSlot) {
            return;
        }
        setUploadingKey(slotKey);
        try {
            await onUploadSlot(slotKey, file);
        } finally {
            setUploadingKey(null);
        }
    };

    const handleDelete = async (slotKey) => {
        if (!onDeleteSlot) return;
        setDeletingKey(slotKey);
        try {
            await onDeleteSlot(slotKey);
        } finally {
            setDeletingKey(null);
        }
    };

    return (
        <div className="flex flex-col gap-5">
            <div>
                <h1 className="m-0 text-[22px] font-bold tracking-tight">Audio &amp; Backsound Scene</h1>
                <p className="m-0 mt-0.5 text-[13px] text-[var(--text-muted)]">
                    Upload file <code>.mp3</code> / <code>.wav</code> / <code>.ogg</code> untuk backsound dan efek transisi tiap scene. Jika kosong, sistem otomatis memakai audio synth bawaan.
                </p>
            </div>

            {loading && (!slots || slots.length === 0) ? (
                <Card>
                    <CardContent className="py-8 text-center text-sm text-[var(--text-muted)]">
                        Memuat daftar slot audio...
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {(slots || []).map((slot) => {
                        const isUploading = uploadingKey === slot.key;
                        const isDeleting = deletingKey === slot.key;

                        return (
                            <Card key={slot.key}>
                                <CardHeader>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CardTitle>{slot.label}</CardTitle>
                                            {slot.exists ? (
                                                <Badge variant="live">Custom • {formatBytes(slot.size_bytes)}</Badge>
                                            ) : (
                                                <Badge>Synth Bawaan</Badge>
                                            )}
                                        </div>
                                        <CardDescription className="mt-1">{slot.description}</CardDescription>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex flex-col gap-3">
                                    {slot.exists && slot.url ? (
                                        <audio
                                            key={slot.url}
                                            controls
                                            preload="none"
                                            src={slot.url}
                                            className="h-9 w-full"
                                        />
                                    ) : (
                                        <div className="rounded-md border border-dashed border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text-muted)]">
                                            File target: <span className="font-mono text-[var(--text)]">/sfx/{slot.filename}</span> (belum ada file custom)
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            ref={(el) => {
                                                fileInputsRef.current[slot.key] = el;
                                            }}
                                            type="file"
                                            accept=".mp3,.wav,.ogg,.m4a,audio/*"
                                            onChange={(e) => handleFileSelect(slot.key, e)}
                                            className="hidden"
                                        />
                                        <Button
                                            size="sm"
                                            variant="primary"
                                            disabled={isUploading || isDeleting}
                                            onClick={() => fileInputsRef.current[slot.key]?.click()}
                                        >
                                            {isUploading
                                                ? 'Mengupload...'
                                                : slot.exists
                                                  ? 'Ganti File Audio'
                                                  : 'Upload MP3 / Audio'}
                                        </Button>

                                        {slot.exists && (
                                            <Button
                                                size="sm"
                                                variant="danger"
                                                disabled={isUploading || isDeleting}
                                                onClick={() => handleDelete(slot.key)}
                                            >
                                                {isDeleting ? 'Menghapus...' : 'Hapus (Pakai Bawaan)'}
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
