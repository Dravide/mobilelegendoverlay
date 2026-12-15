export const LANE_LABELS = ['EXP', 'JGL', 'MID', 'GOLD', 'ROAM'];

export const HERO_ROLES = ['All', 'Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];

export const BATTLE_SPELLS = [
    { id: 'flicker', label: 'Flicker' },
    { id: 'retribution', label: 'Retribution' },
    { id: 'revitalize', label: 'Revitalize' },
    { id: 'purify', label: 'Purify' },
    { id: 'vengeance', label: 'Vengeance' },
    { id: 'sprint', label: 'Sprint' },
    { id: 'petrify', label: 'Petrify' },
    { id: 'flameshot', label: 'Flameshot' },
    { id: 'execute', label: 'Execute' },
    { id: 'inspire', label: 'Inspire' },
    { id: 'aegis', label: 'Aegis' },
    { id: 'arrival', label: 'Arrival' },
];

export const ANALYSIS_METRICS = [
    { key: 'early_mid', label: 'EARLY TO MID GAME POTENTIAL' },
    { key: 'late_game', label: 'LATE GAME POTENTIAL' },
    { key: 'damage', label: 'DAMAGE POTENTIAL' },
    { key: 'survivability', label: 'SURVIVABILITY' },
    { key: 'control', label: 'CONTROLABILITY' },
    { key: 'push', label: 'PUSH ABILITY' },
];

export function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') || '' : '';
}

export async function apiRequest(url, method = 'POST', body = null) {
    const headers = {
        Accept: 'application/json',
        'X-CSRF-TOKEN': getCsrfToken(),
        'X-Requested-With': 'XMLHttpRequest',
    };

    const options = {
        method,
        headers,
        credentials: 'same-origin',
    };

    if (body !== null) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message = data.message || `Permintaan gagal (${response.status}).`;
        throw new Error(message);
    }

    return data;
}

export function getHeroMonogram(name) {
    if (!name) {
        return '??';
    }
    const clean = name.replace(/[^A-Za-z]/g, '');
    return clean.slice(0, 2).toUpperCase() || name.slice(0, 2).toUpperCase();
}

export function computeDraftTimer(draftState, nowMs = Date.now()) {
    const base = Number(draftState?.timer_seconds ?? 30);
    if (!draftState?.timer_running || !draftState?.timer_updated_at) {
        return Math.max(0, base);
    }
    const updatedMs = Date.parse(draftState.timer_updated_at);
    if (Number.isNaN(updatedMs)) {
        return Math.max(0, base);
    }
    const elapsed = Math.max(0, Math.floor((nowMs - updatedMs) / 1000));
    return Math.max(0, base - elapsed);
}

export function computeMatchClock(ingameState, nowMs = Date.now()) {
    const base = Number(ingameState?.clock_seconds ?? 0);
    if (!ingameState?.clock_running || !ingameState?.clock_updated_at) {
        return Math.max(0, base);
    }
    const updatedMs = Date.parse(ingameState.clock_updated_at);
    if (Number.isNaN(updatedMs)) {
        return Math.max(0, base);
    }
    const elapsed = Math.max(0, Math.floor((nowMs - updatedMs) / 1000));
    return Math.max(0, base + elapsed);
}

export function formatClock(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatGold(gold) {
    return `${(Number(gold || 0) / 1000).toFixed(1)}k`;
}

export function broadcastOverlayState(slug, payload) {
    if (typeof BroadcastChannel === 'undefined' || !slug) {
        return;
    }
    try {
        const channel = new BroadcastChannel(`mlbb-overlay-${slug}`);
        channel.postMessage(payload);
        channel.close();
    } catch {
        // Ignore BroadcastChannel errors in restricted contexts.
    }
}

export function subscribeOverlayChannel(slug, onMessage) {
    if (typeof BroadcastChannel === 'undefined' || !slug) {
        return () => {};
    }
    try {
        const channel = new BroadcastChannel(`mlbb-overlay-${slug}`);
        channel.onmessage = (event) => {
            if (event && event.data) {
                onMessage(event.data);
            }
        };
        return () => channel.close();
    } catch {
        return () => {};
    }
}

export function getHeroNameSizeClass(name, variant = 'pick') {
    const len = (name || '').trim().length;

    if (variant === 'ban') {
        if (len >= 14) {
            return 'text-[clamp(7px,0.54cqw,11px)] tracking-tight';
        }
        if (len >= 11) {
            return 'text-[clamp(8px,0.64cqw,13px)] tracking-tight';
        }
        if (len >= 8) {
            return 'text-[clamp(9px,0.76cqw,15px)] tracking-tight';
        }
        return 'text-[clamp(11px,0.92cqw,18px)]';
    }

    if (variant === 'analysis') {
        if (len >= 12) {
            return 'text-[clamp(7px,0.52cqw,10px)] tracking-tight';
        }
        if (len >= 9) {
            return 'text-[clamp(7.5px,0.6cqw,11px)] tracking-tight';
        }
        return 'text-[clamp(8px,0.72cqw,13px)]';
    }

    if (variant === 'ingame') {
        if (len >= 12) {
            return 'text-[clamp(9px,0.74cqw,14px)] tracking-tight';
        }
        if (len >= 9) {
            return 'text-[clamp(10px,0.88cqw,17px)] tracking-tight';
        }
        return 'text-[clamp(12px,1.05cqw,20px)]';
    }

    if (len >= 14) {
        return 'text-[clamp(8px,0.66cqw,13px)] tracking-tight';
    }
    if (len >= 11) {
        return 'text-[clamp(9px,0.78cqw,15px)] tracking-tight';
    }
    if (len >= 8) {
        return 'text-[clamp(10px,0.94cqw,18px)] tracking-normal';
    }
    return 'text-[clamp(12px,1.15cqw,22px)] tracking-wide';
}

export function getTeamMonogram(teamName, teamTag = null) {
    const cleanTag = String(teamTag || '')
        .replace(/[^A-Za-z0-9]/g, '')
        .trim()
        .toUpperCase();
    if (cleanTag) {
        return cleanTag.slice(0, 4);
    }

    const cleanedName = String(teamName || '')
        .replace(/[\[\]]/g, '')
        .trim();
    if (!cleanedName) {
        return 'TM';
    }

    const words = cleanedName.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
        return words
            .slice(0, 3)
            .map((word) => word[0])
            .join('')
            .toUpperCase();
    }

    return cleanedName.slice(0, 3).toUpperCase();
}

export async function apiUpload(url, formData) {
    const headers = {
        Accept: 'application/json',
        'X-CSRF-TOKEN': getCsrfToken(),
        'X-Requested-With': 'XMLHttpRequest',
    };

    const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'same-origin',
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message = data.message || `Upload gagal (${response.status}).`;
        throw new Error(message);
    }

    return data;
}

export function getPreviousStatusMeta(status) {
    switch (status) {
        case 'banned':
            return {
                label: 'BANNED',
                shortLabel: 'BANNED',
                badgeClass: 'border-[#F87171]/70 bg-[#DC2626] text-white',
                borderClass: 'border-[#EF4444]/65 bg-[#450A0A]/45 opacity-80',
            };
        case 'stolen':
            return {
                label: 'STOLEN',
                shortLabel: 'STOLEN',
                badgeClass: 'border-[#FBBF24]/80 bg-[#D97706] text-[#06121E]',
                borderClass: 'border-[#F59E0B]/70 bg-[#451A03]/40',
            };
        case 'repicked':
            return {
                label: 'REPICK',
                shortLabel: 'REPICK',
                badgeClass: 'border-[#5EEAD4]/80 bg-[#0D9488] text-white',
                borderClass: 'border-[#2DD4BF]/70 bg-[#042F2E]/50',
            };
        case 'available':
        default:
            return {
                label: 'TERSEDIA',
                shortLabel: 'TERSEDIA',
                badgeClass: 'border-[#475569] bg-[#1E293B] text-[#E2E8F0]',
                borderClass: 'border-[#334155]/80 bg-[#0A2236]/85',
            };
    }
}

/**
 * Open the broadcast overlay in a dedicated popup positioned on an extended monitor (or fallback offset).
 */
export async function openExtendScreenOverlay(rawUrl) {
    if (typeof window === 'undefined' || !rawUrl) {
        return null;
    }

    const url = new URL(rawUrl, window.location.origin);
    if (!url.searchParams.has('preview')) {
        url.searchParams.set('preview', 'arena');
    }
    url.searchParams.set('extend', '1');

    let left = window.screen?.availWidth || 1920;
    let top = 0;
    let width = window.screen?.availWidth || 1920;
    let height = window.screen?.availHeight || 1080;

    try {
        if (typeof window.getScreenDetails === 'function') {
            const details = await window.getScreenDetails();
            const screens = details?.screens || [];
            const secondary = screens.find((s) => !s.isPrimary) || screens[1] || screens[0];
            if (secondary) {
                left = secondary.availLeft ?? left;
                top = secondary.availTop ?? 0;
                width = secondary.availWidth ?? width;
                height = secondary.availHeight ?? height;
            }
        }
    } catch {
        // Permission denied or unsupported; use secondary display offset fallback.
    }

    const features = `popup=yes,menubar=no,toolbar=no,location=no,status=no,left=${left},top=${top},width=${width},height=${height}`;
    const win = window.open(url.toString(), 'mlbb_extend_overlay', features);
    if (win) {
        win.focus();
    }
    return win;
}
