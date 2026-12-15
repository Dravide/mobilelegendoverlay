import { openExtendScreenOverlay } from '../../lib/overlayHelpers';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';

export default function ObsUrlModal({ open, onClose, activeEvent, overlayUrls, onCopyUrl }) {
    const items = [
        { label: 'Master Auto-Scene (Recommended OBS)', url: overlayUrls?.master },
        { label: 'Draft Pick Overlay', url: overlayUrls?.draft },
        { label: 'Draft Analysis Overlay', url: overlayUrls?.analysis },
        { label: 'In-Game HUD Overlay', url: overlayUrls?.ingame },
        { label: 'Victory Overlay', url: overlayUrls?.victory },
    ].filter((u) => Boolean(u.url));

    return (
        <Dialog
            open={open}
            onClose={onClose}
            title={`URL OBS Browser Source - ${activeEvent?.name || 'Event'}`}
            subtitle="Resolusi yang disarankan di OBS Studio: 1920 x 1080. Tambahkan ?preview=studio untuk backdrop studio."
            footer={
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {overlayUrls?.master && (
                        <Button onClick={() => openExtendScreenOverlay(overlayUrls.master)}>
                            Buka di Layar ke-2 (Extend)
                        </Button>
                    )}
                    <Button variant="primary" onClick={onClose}>
                        Selesai
                    </Button>
                </div>
            }
        >
            {items.map((item) => (
                <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg)] px-3 py-2.5"
                >
                    <div className="min-w-0">
                        <div className="text-xs font-semibold">{item.label}</div>
                        <div className="break-all font-mono text-[11px] text-[var(--text-muted)]">{item.url}</div>
                    </div>
                    <Button size="sm" onClick={() => onCopyUrl(item.url, item.label)}>
                        Salin
                    </Button>
                </div>
            ))}
        </Dialog>
    );
}
