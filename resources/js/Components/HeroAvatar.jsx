import { useEffect, useState } from 'react';
import { getHeroMonogram } from '../lib/overlayHelpers';

export default function HeroAvatar({ hero, size = 44, className = '' }) {
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [hero?.portrait_url]);

    if (!hero) {
        return (
            <div
                className={`flex shrink-0 items-center justify-center rounded border border-dashed border-[var(--border)] bg-[var(--surface-2)] text-[11px] font-bold text-[var(--text-muted)] ${className}`}
                style={{ width: size, height: size }}
            >
                [HERO]
            </div>
        );
    }

    if (hero.portrait_url && !imgFailed) {
        return (
            <img
                src={hero.portrait_url}
                alt={hero.name}
                width={size}
                height={size}
                onError={() => setImgFailed(true)}
                className={`shrink-0 rounded border border-[var(--border)] bg-[var(--bg)] object-cover ${className}`}
                style={{ width: size, height: size }}
            />
        );
    }

    return (
        <div
            className={`flex shrink-0 flex-col items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] ${className}`}
            style={{ width: size, height: size }}
        >
            <span className="text-xs font-extrabold leading-none">{getHeroMonogram(hero.name)}</span>
            <span className="mt-0.5 text-[10px] leading-none text-[var(--text-muted)]">{hero.role}</span>
        </div>
    );
}
