import { useEffect, useMemo, useRef, useState } from 'react';
import { ANALYSIS_METRICS, getHeroMonogram, getHeroNameSizeClass } from '../lib/overlayHelpers';
import BattleSpellIcon from './BattleSpellIcon';
import LaneIcon from './LaneIcon';
import LogoImage from './LogoImage';
import TeamCrestBadge from './TeamCrestBadge';

function AnimatedNumber({ value, decimals = 2, delayMs = 0, durationMs = 760 }) {
    const target = Number(value ?? 0);
    const [displayValue, setDisplayValue] = useState(0);
    const currentRef = useRef(0);
    const hasStartedRef = useRef(false);

    useEffect(() => {
        const prefersReduced =
            (typeof window !== 'undefined' &&
                window.matchMedia &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
            (typeof document !== 'undefined' && document.documentElement.classList.contains('reduced-motion'));

        if (prefersReduced) {
            currentRef.current = target;
            setDisplayValue(target);
            hasStartedRef.current = true;
            return undefined;
        }

        const from = hasStartedRef.current ? currentRef.current : 0;
        const startDelay = hasStartedRef.current ? 0 : delayMs;
        hasStartedRef.current = true;

        let rafId = null;
        const delayTimer = setTimeout(() => {
            const startTs = performance.now();
            const tick = (now) => {
                const progress = Math.min(1, (now - startTs) / durationMs);
                const eased = 1 - Math.pow(1 - progress, 3);
                const next = from + (target - from) * eased;
                currentRef.current = next;
                setDisplayValue(next);
                if (progress < 1) {
                    rafId = requestAnimationFrame(tick);
                } else {
                    currentRef.current = target;
                }
            };
            rafId = requestAnimationFrame(tick);
        }, startDelay);

        return () => {
            clearTimeout(delayTimer);
            if (rafId) {
                cancelAnimationFrame(rafId);
            }
        };
    }, [target, delayMs, durationMs]);

    return <>{Number(displayValue).toFixed(decimals)}</>;
}

const DEFAULT_ANALYSIS_SIDE = {
    blue: {
        counter_index: 0.9,
        lineup_rating: 7.6,
        draft_identity: 'SUSTAIN & TEAMFIGHT',
        total_used: '12X',
        winrate: '58.3%',
        spells: ['flicker', 'retribution', 'revitalize', 'revitalize', 'flicker'],
        lanes: ['EXP', 'JGL', 'MID', 'ROAM', 'GOLD'],
        metrics: {
            early_mid: 8.0,
            late_game: 6.4,
            damage: 5.2,
            survivability: 6.4,
            control: 6.0,
            push: 5.6,
        },
    },
    red: {
        counter_index: -0.9,
        lineup_rating: 5.9,
        draft_identity: 'SUSTAIN & TEAMFIGHT',
        total_used: '11X',
        winrate: '45.5%',
        spells: ['flicker', 'retribution', 'purify', 'flicker', 'flicker'],
        lanes: ['EXP', 'JGL', 'MID', 'ROAM', 'GOLD'],
        metrics: {
            early_mid: 8.4,
            late_game: 6.4,
            damage: 4.8,
            survivability: 7.6,
            control: 8.4,
            push: 4.8,
        },
    },
};

function HeroStripCard({
    team,
    hero,
    artworkUrl,
    playerName,
    lane,
    spell,
    index,
    direction = 'down',
    delayMs = 0,
}) {
    const resolvedArt = artworkUrl || hero?.wallpaper_url || hero?.portrait_url;
    const borderAccent = team === 'blue' ? 'border-t-[#3B82F6]/80' : 'border-b-[#EF4444]/80';
    const slideClass = direction === 'up' ? 'anim-analysis-slide-up' : 'anim-analysis-slide-down';

    return (
        <div
            className={`${slideClass} relative h-full w-full overflow-hidden bg-[#081322]`}
            style={{ animationDelay: `${delayMs}ms` }}
        >
            {resolvedArt ? (
                <img
                    src={resolvedArt}
                    alt={hero?.name || `Pick ${index + 1}`}
                    style={{ animationDelay: `${index * 0.5}s` }}
                    className="anim-pick-idle-zoom h-full w-full object-cover object-top"
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#0E1E36] to-[#060E1A]">
                    <span className="text-[clamp(16px,2cqw,36px)] font-extrabold text-[#64748B]/45">
                        {hero ? getHeroMonogram(hero.name) : `P${index + 1}`}
                    </span>
                </div>
            )}

            <div
                aria-hidden="true"
                className="anim-pick-ambient-aura pointer-events-none absolute inset-0"
                style={{
                    animationDelay: `${index * 0.5}s`,
                    background:
                        team === 'red'
                            ? 'linear-gradient(180deg, rgba(239, 68, 68, 0.14) 0%, transparent 34%, transparent 62%, rgba(220, 38, 38, 0.36) 100%)'
                            : 'linear-gradient(180deg, rgba(45, 212, 191, 0.14) 0%, transparent 34%, transparent 62%, rgba(37, 99, 235, 0.36) 100%)',
                }}
            />
            <div
                aria-hidden="true"
                className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 w-[55%]"
                style={{
                    animationDelay: `${index * 0.85}s`,
                    background:
                        team === 'red'
                            ? 'linear-gradient(90deg, transparent 0%, rgba(251, 113, 133, 0.16) 50%, transparent 100%)'
                            : 'linear-gradient(90deg, transparent 0%, rgba(94, 234, 212, 0.16) 50%, transparent 100%)',
                }}
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050A14] via-transparent to-black/25" />

            {/* Battle Spell Tile */}
            <div
                className="anim-analysis-spell-pop absolute bottom-[23%] left-[4%]"
                style={{ animationDelay: `${delayMs + 240}ms` }}
            >
                <BattleSpellIcon spell={spell} />
            </div>

            {/* Bottom Nameplate Bar */}
            <div
                className={`absolute inset-x-0 bottom-0 flex h-[22%] min-h-[24px] items-center justify-between gap-1.5 border-t border-[#1E293B] bg-[#0B1220]/95 px-[4.5%] ${borderAccent}`}
            >
                <div className="flex min-w-0 items-center gap-[0.45cqw]">
                    <LaneIcon lane={lane} />
                    <span className="truncate text-[clamp(11px,1.08cqw,20px)] font-extrabold uppercase tracking-wide text-[#F8FAFC]">
                        {playerName || `[PLAYER ${index + 1}]`}
                    </span>
                </div>
                {hero && (
                    <span
                        className={`hidden max-w-[44%] shrink-0 truncate font-semibold uppercase text-[#94A3B8] sm:inline ${getHeroNameSizeClass(
                            hero.name,
                            'analysis',
                        )}`}
                    >
                        {hero.name}
                    </span>
                )}
            </div>
        </div>
    );
}

function MetricComparisonRow({ label, blueValue, redValue, index = 0, baseDelayMs = 380 }) {
    const blue = Number(blueValue ?? 0);
    const red = Number(redValue ?? 0);
    const isTie = Math.abs(blue - red) < 0.005;
    const blueWins = !isTie && blue > red;
    const redWins = !isTie && red > blue;
    const total = Math.max(0.01, blue + red);
    const bluePct = (blue / total) * 100;
    const redPct = 100 - bluePct;
    const rowDelay = baseDelayMs + index * 95;

    return (
        <div
            className="anim-analysis-metric-row flex flex-col gap-[0.2cqw]"
            style={{ animationDelay: `${rowDelay}ms` }}
        >
            <div className="text-center text-[clamp(8px,0.72cqw,13px)] font-bold uppercase tracking-wider text-[#E2E8F0]">
                {label}
            </div>
            <div className="grid grid-cols-[3.8cqw_1fr_3.8cqw] items-center gap-[0.75cqw]">
                <span
                    className={`tabular text-right text-[clamp(12px,1.22cqw,23px)] font-extrabold leading-none ${
                        blueWins ? 'text-[#FBBF24]' : 'text-[#F8FAFC]'
                    }`}
                >
                    <AnimatedNumber value={blue} decimals={2} delayMs={rowDelay + 80} />
                </span>

                <div className="relative h-[clamp(9px,0.98cqw,18px)] w-full overflow-hidden rounded-[2px] bg-[#030712] shadow-inner">
                    {isTie ? (
                        <div
                            className="anim-analysis-bar-grow h-full w-full"
                            style={{
                                transformOrigin: 'center',
                                animationDelay: `${rowDelay + 100}ms`,
                                background: 'linear-gradient(90deg, #0E7490 0%, #06B6D4 50%, #0E7490 100%)',
                            }}
                        />
                    ) : blueWins ? (
                        <div
                            className="anim-analysis-bar-grow h-full transition-all duration-300"
                            style={{
                                width: `${bluePct}%`,
                                transformOrigin: 'left',
                                animationDelay: `${rowDelay + 100}ms`,
                                background: 'linear-gradient(90deg, #277B57 0%, #3CA374 100%)',
                            }}
                        />
                    ) : (
                        <div
                            className="anim-analysis-bar-grow ml-auto h-full transition-all duration-300"
                            style={{
                                width: `${redPct}%`,
                                transformOrigin: 'right',
                                animationDelay: `${rowDelay + 100}ms`,
                                background: 'linear-gradient(90deg, #3CA374 0%, #277B57 100%)',
                            }}
                        />
                    )}
                </div>

                <span
                    className={`tabular text-left text-[clamp(12px,1.22cqw,23px)] font-extrabold leading-none ${
                        redWins ? 'text-[#FBBF24]' : 'text-[#F8FAFC]'
                    }`}
                >
                    <AnimatedNumber value={red} decimals={2} delayMs={rowDelay + 80} />
                </span>
            </div>
        </div>
    );
}

export default function DraftAnalysisOverlayCanvas({
    match,
    heroes,
    artworkMap = {},
    backdrop = 'studio',
    transparent = false,
    enterDelayMs = 40,
}) {
    const heroMap = useMemo(() => {
        const map = new Map();
        for (const hero of heroes || []) {
            map.set(Number(hero.id), hero);
        }
        return map;
    }, [heroes]);

    const draft = match.draft_state || {};
    const bluePicks = draft.blue_picks || [null, null, null, null, null];
    const redPicks = draft.red_picks || [null, null, null, null, null];
    const bluePlayers = match.blue_players || [];
    const redPlayers = match.red_players || [];
    const logos = match.logos || {};

    const rawAnalysis = match.analysis_state || {};
    const blueAnalysis = {
        ...DEFAULT_ANALYSIS_SIDE.blue,
        ...(rawAnalysis.blue || {}),
        metrics: {
            ...DEFAULT_ANALYSIS_SIDE.blue.metrics,
            ...(rawAnalysis.blue?.metrics || {}),
        },
        spells: rawAnalysis.blue?.spells || DEFAULT_ANALYSIS_SIDE.blue.spells,
        lanes: rawAnalysis.blue?.lanes || DEFAULT_ANALYSIS_SIDE.blue.lanes,
    };
    const redAnalysis = {
        ...DEFAULT_ANALYSIS_SIDE.red,
        ...(rawAnalysis.red || {}),
        metrics: {
            ...DEFAULT_ANALYSIS_SIDE.red.metrics,
            ...(rawAnalysis.red?.metrics || {}),
        },
        spells: rawAnalysis.red?.spells || DEFAULT_ANALYSIS_SIDE.red.spells,
        lanes: rawAnalysis.red?.lanes || DEFAULT_ANALYSIS_SIDE.red.lanes,
    };

    const resolveArtwork = (heroId) => {
        if (!heroId) {
            return null;
        }
        return artworkMap[heroId] || artworkMap[String(heroId)] || null;
    };

    const draftLayout = draft.draft_layout || 'classic';
    const canvasBgStyle = transparent
        ? { backgroundColor: 'transparent' }
        : backdrop === 'chroma'
          ? { backgroundColor: 'var(--chroma)' }
          : backdrop === 'arena'
            ? { backgroundColor: 'var(--arena-bg)' }
            : { backgroundColor: '#050A14' };

    if (draftLayout === 'bottom_dock') {
        const renderDockAnalysisWing = (side) => {
            const isRed = side === 'red';
            const picks = isRed ? redPicks : bluePicks;
            const players = isRed ? redPlayers : bluePlayers;
            const sideState = isRed ? redAnalysis : blueAnalysis;
            const defaultLanes = ['EXP', 'JGL', 'MID', 'GOLD', 'ROAM'];
            const slotOrder = isRed ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];

            return (
                <div className="grid grid-cols-5 gap-[0.4cqw]">
                    {slotOrder.map((idx, visualIdx) => {
                        const heroId = picks[idx];
                        const hero = heroId ? heroMap.get(Number(heroId)) : null;
                        const artSrc = resolveArtwork(heroId) || hero?.wallpaper_url || hero?.portrait_url || null;
                        const playerName = players[idx] || `[Player ${idx + 1}]`;
                        const lane = sideState.lanes[idx] || defaultLanes[idx];
                        const spell = sideState.spells[idx] || 'flicker';

                        return (
                            <div
                                key={`dock-ana-${side}-${idx}`}
                                style={{ animationDelay: `${110 + idx * 80}ms` }}
                                className={`anim-analysis-slide-up relative flex h-[22cqw] min-h-[175px] flex-col justify-between overflow-hidden bg-[#060D1A]/90 shadow-2xl ${
                                    isRed ? 'border-t-2 border-t-[#F43F5E]/80' : 'border-t-2 border-t-[#38BDF8]/80'
                                }`}
                            >
                                {hero && artSrc ? (
                                    <img
                                        src={artSrc}
                                        alt={hero.name}
                                        style={{ animationDelay: `${visualIdx * 0.45}s` }}
                                        className="anim-pick-idle-zoom absolute inset-0 h-full w-full object-cover object-top"
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#111C30]/85 to-[#060B14]/95 text-[clamp(14px,1.4cqw,24px)] font-extrabold text-[#64748B]/50">
                                        {hero ? getHeroMonogram(hero.name) : `P${idx + 1}`}
                                    </div>
                                )}

                                <div
                                    aria-hidden="true"
                                    className="anim-pick-ambient-aura pointer-events-none absolute inset-0 z-10"
                                    style={{
                                        animationDelay: `${visualIdx * 0.5}s`,
                                        background: isRed
                                            ? 'linear-gradient(180deg, rgba(244,63,94,0.14) 0%, transparent 45%, rgba(159,18,57,0.52) 100%)'
                                            : 'linear-gradient(180deg, rgba(56,189,248,0.14) 0%, transparent 45%, rgba(3,105,161,0.52) 100%)',
                                    }}
                                />
                                <div
                                    aria-hidden="true"
                                    className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-[55%]"
                                    style={{
                                        animationDelay: `${visualIdx * 0.85}s`,
                                        background: isRed
                                            ? 'linear-gradient(90deg, transparent 0%, rgba(251,113,133,0.18) 50%, transparent 100%)'
                                            : 'linear-gradient(90deg, transparent 0%, rgba(94,234,212,0.18) 50%, transparent 100%)',
                                    }}
                                />

                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#04060D]/85 via-transparent to-[#04060D]/95"
                                />

                                {/* Top Lane + Battle Spell Pop-in */}
                                <div
                                    style={{ animationDelay: `${enterDelayMs + visualIdx * 60}ms` }}
                                    className="anim-analysis-spell-pop relative z-20 flex items-center justify-between px-[0.4cqw] pt-[0.45cqw]"
                                >
                                    <span className="inline-flex items-center gap-1 rounded bg-[#0B1220]/90 px-1.5 py-[1px] text-[clamp(8px,0.68cqw,12px)] font-extrabold text-[#FBBF24]">
                                        <LaneIcon
                                            lane={lane}
                                            className="h-[1.05cqw] w-[1.05cqw] min-h-[12px] min-w-[12px]"
                                        />
                                        {lane}
                                    </span>
                                    <BattleSpellIcon spell={spell} />
                                </div>

                                {/* Bottom Player & Hero */}
                                <div className="relative z-20 px-[0.35cqw] pb-[0.55cqw] text-center">
                                    <div className="truncate text-[clamp(10px,0.92cqw,17px)] font-bold text-[#F8FAFC] drop-shadow">
                                        {playerName}
                                    </div>
                                    <div className="truncate text-[clamp(9px,0.85cqw,16px)] font-black uppercase leading-tight text-[#FBBF24]">
                                        {hero ? hero.name : `PICK ${idx + 1}`}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            );
        };

        return (
            <div
                className="relative flex aspect-video w-full min-w-[780px] flex-col justify-between overflow-hidden px-[2.4cqw] py-[1.8cqw] text-[#F8FAFC] [container-type:inline-size]"
                style={canvasBgStyle}
            >
                {/* Header matching 10-Column Draft Pick */}
                <div className="relative z-20 grid grid-cols-[1fr_auto_1fr] items-center gap-[1.2cqw]">
                    <div
                        style={{ animationDelay: '60ms' }}
                        className="anim-analysis-slide-left flex items-center justify-end gap-[0.8cqw] text-right"
                    >
                        <div>
                            <div className="truncate text-[clamp(14px,1.45cqw,28px)] font-black uppercase text-[#93C5FD]">
                                {match.blue_team_name}
                            </div>
                            <span className="inline-block rounded-full border border-white/15 bg-[#0A1628]/85 px-2.5 py-[1px] text-[clamp(8px,0.68cqw,12px)] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                                {blueAnalysis.draft_identity}
                            </span>
                        </div>
                        <TeamCrestBadge
                            src={logos.blue}
                            teamName={match.blue_team_name}
                            teamTag={match.blue_tag}
                            side="blue"
                            className="h-[2.6cqw] w-[2.6cqw] min-h-[26px] min-w-[26px]"
                            textClassName="text-[clamp(10px,0.95cqw,18px)]"
                        />
                        <div className="border-t-2 border-t-[#FBBF24] bg-[#081324]/90 px-[0.75cqw] py-[0.35cqw] text-center">
                            <div className="tabular text-[clamp(14px,1.5cqw,28px)] font-black leading-none text-[#FBBF24]">
                                <AnimatedNumber value={blueAnalysis.lineup_rating} decimals={1} delayMs={enterDelayMs} />
                            </div>
                            <div className="text-[clamp(7px,0.6cqw,10px)] font-bold uppercase text-[#94A3B8]">RATING</div>
                        </div>
                    </div>

                    <div className="anim-analysis-slide-down flex flex-col items-center text-center">
                        {logos.event && (
                            <LogoImage
                                src={logos.event}
                                alt={match.tournament_name}
                                className="anim-event-logo mb-[0.3cqw] h-[5.5cqw] w-auto max-w-[18cqw] min-h-[44px]"
                                imgClassName="h-full w-auto max-w-full object-contain"
                            />
                        )}
                        <span className="text-[clamp(8px,0.72cqw,13px)] font-extrabold uppercase tracking-[0.2em] text-[#5EEAD4]">
                            DRAFT ANALYSIS • GAME {match.game_number}
                        </span>
                        <span className="text-[clamp(13px,1.35cqw,24px)] font-black uppercase tracking-wider text-[#F8FAFC]">
                            LINEUP COMPARISON
                        </span>
                    </div>

                    <div
                        style={{ animationDelay: '60ms' }}
                        className="anim-analysis-slide-right flex items-center justify-start gap-[0.8cqw] text-left"
                    >
                        <div className="border-t-2 border-t-[#FBBF24] bg-[#081324]/90 px-[0.75cqw] py-[0.35cqw] text-center">
                            <div className="tabular text-[clamp(14px,1.5cqw,28px)] font-black leading-none text-[#FBBF24]">
                                <AnimatedNumber value={redAnalysis.lineup_rating} decimals={1} delayMs={enterDelayMs} />
                            </div>
                            <div className="text-[clamp(7px,0.6cqw,10px)] font-bold uppercase text-[#94A3B8]">RATING</div>
                        </div>
                        <TeamCrestBadge
                            src={logos.red}
                            teamName={match.red_team_name}
                            teamTag={match.red_tag}
                            side="red"
                            className="h-[2.6cqw] w-[2.6cqw] min-h-[26px] min-w-[26px]"
                            textClassName="text-[clamp(10px,0.95cqw,18px)]"
                        />
                        <div>
                            <div className="truncate text-[clamp(14px,1.45cqw,28px)] font-black uppercase text-[#FCA5A5]">
                                {match.red_team_name}
                            </div>
                            <span className="inline-block rounded-full border border-white/15 bg-[#0A1628]/85 px-2.5 py-[1px] text-[clamp(8px,0.68cqw,12px)] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                                {redAnalysis.draft_identity}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Same 10-Column Hero Lineup (Staggered one-by-one like Draft Pick) */}
                <div className="relative z-20 my-auto grid grid-cols-[1fr_1.6cqw_1fr] items-stretch">
                    {renderDockAnalysisWing('blue')}
                    <div aria-hidden="true" />
                    {renderDockAnalysisWing('red')}
                </div>

                {/* Bottom Tactical Metrics Matrix (Replaces Ban Row) */}
                <div
                    style={{ animationDelay: '420ms' }}
                    className="anim-analysis-slide-up relative z-20 grid grid-cols-[16cqw_1fr_16cqw] items-stretch gap-[1cqw]"
                >
                    <div className="flex flex-col justify-center gap-[0.4cqw] border-t-2 border-t-[#38BDF8] bg-[#081222]/92 px-[1cqw] py-[0.75cqw]">
                        <div className="flex items-center justify-between text-[clamp(9px,0.82cqw,14px)] font-bold">
                            <span className="text-[clamp(8px,0.7cqw,12px)] uppercase text-[#94A3B8]">Counter Index</span>
                            <span className="tabular font-black text-[#4ADE80]">
                                {Number(blueAnalysis.counter_index) >= 0 ? '+' : ''}
                                {Number(blueAnalysis.counter_index).toFixed(1)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-[clamp(9px,0.82cqw,14px)] font-bold">
                            <span className="text-[clamp(8px,0.7cqw,12px)] uppercase text-[#94A3B8]">Total Used</span>
                            <span className="font-black text-white">{blueAnalysis.total_used}</span>
                        </div>
                        <div className="flex items-center justify-between text-[clamp(9px,0.82cqw,14px)] font-bold">
                            <span className="text-[clamp(8px,0.7cqw,12px)] uppercase text-[#94A3B8]">Winrate</span>
                            <span className="font-black text-[#5EEAD4]">{blueAnalysis.winrate}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-x-[1.6cqw] gap-y-[0.45cqw] border-t-2 border-t-[#5EEAD4] bg-[#081222]/92 px-[1.2cqw] py-[0.7cqw]">
                        {ANALYSIS_METRICS.map((metric, mIdx) => {
                            const blueVal = Number(blueAnalysis.metrics?.[metric.key] ?? 0);
                            const redVal = Number(redAnalysis.metrics?.[metric.key] ?? 0);
                            const bluePct = Math.max(0, Math.min(100, (blueVal / 10) * 100));
                            const redPct = Math.max(0, Math.min(100, (redVal / 10) * 100));

                            return (
                                <div key={metric.key} className="flex flex-col gap-[0.2cqw]">
                                    <div className="flex items-center justify-between text-[clamp(8px,0.72cqw,13px)] font-extrabold">
                                        <span className="tabular text-[#7DD3FC]">{blueVal.toFixed(1)}</span>
                                        <span className="uppercase tracking-wider text-[#CBD5E1]">{metric.label}</span>
                                        <span className="tabular text-[#FDA4AF]">{redVal.toFixed(1)}</span>
                                    </div>
                                    <div className="grid h-[0.45cqw] min-h-[5px] grid-cols-2 gap-1">
                                        <div className="overflow-hidden rounded-[2px] bg-white/10">
                                            <div
                                                className="anim-analysis-bar-grow ml-auto h-full origin-right bg-gradient-to-r from-[#2563EB] to-[#38BDF8]"
                                                style={{
                                                    width: `${bluePct}%`,
                                                    animationDelay: `${enterDelayMs + mIdx * 55}ms`,
                                                }}
                                            />
                                        </div>
                                        <div className="overflow-hidden rounded-[2px] bg-white/10">
                                            <div
                                                className="anim-analysis-bar-grow h-full origin-left bg-gradient-to-r from-[#F43F5E] to-[#DC2626]"
                                                style={{
                                                    width: `${redPct}%`,
                                                    animationDelay: `${enterDelayMs + mIdx * 55}ms`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex flex-col justify-center gap-[0.4cqw] border-t-2 border-t-[#F43F5E] bg-[#081222]/92 px-[1cqw] py-[0.75cqw]">
                        <div className="flex items-center justify-between text-[clamp(9px,0.82cqw,14px)] font-bold">
                            <span className="tabular font-black text-[#FB7185]">
                                {Number(redAnalysis.counter_index) >= 0 ? '+' : ''}
                                {Number(redAnalysis.counter_index).toFixed(1)}
                            </span>
                            <span className="text-[clamp(8px,0.7cqw,12px)] uppercase text-[#94A3B8]">Counter Index</span>
                        </div>
                        <div className="flex items-center justify-between text-[clamp(9px,0.82cqw,14px)] font-bold">
                            <span className="font-black text-white">{redAnalysis.total_used}</span>
                            <span className="text-[clamp(8px,0.7cqw,12px)] uppercase text-[#94A3B8]">Total Used</span>
                        </div>
                        <div className="flex items-center justify-between text-[clamp(9px,0.82cqw,14px)] font-bold">
                            <span className="font-black text-[#FCA5A5]">{redAnalysis.winrate}</span>
                            <span className="text-[clamp(8px,0.7cqw,12px)] uppercase text-[#94A3B8]">Winrate</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const arenaStyle =
        backdrop === 'chroma'
            ? { backgroundColor: 'var(--chroma)' }
            : transparent
              ? {
                    background:
                        'radial-gradient(circle at 12% 45%, rgba(29, 78, 216, 0.28), transparent 46%), radial-gradient(circle at 86% 52%, rgba(16, 185, 129, 0.25), transparent 48%), linear-gradient(125deg, #040B1A 0%, #071932 45%, #062825 78%, #041F16 100%)',
                }
              : {
                    background:
                        'radial-gradient(circle at 12% 45%, rgba(29, 78, 216, 0.28), transparent 46%), radial-gradient(circle at 86% 52%, rgba(16, 185, 129, 0.25), transparent 48%), linear-gradient(125deg, #040B1A 0%, #071932 45%, #062825 78%, #041F16 100%)',
                };

    const blueCounterWins = Number(blueAnalysis.counter_index) > Number(redAnalysis.counter_index);
    const redCounterWins = Number(redAnalysis.counter_index) > Number(blueAnalysis.counter_index);
    const blueRatingWins = Number(blueAnalysis.lineup_rating) > Number(redAnalysis.lineup_rating);
    const redRatingWins = Number(redAnalysis.lineup_rating) > Number(blueAnalysis.lineup_rating);

    return (
        <div
            className="relative grid aspect-video w-full min-w-[780px] grid-rows-[28%_44%_28%] overflow-hidden bg-[#040B1A] text-[#F8FAFC] [container-type:inline-size]"
            style={arenaStyle}
        >
            {/* Top Row: 5 Blue Team Picks (Slide Down) */}
            <div className="grid h-full w-full grid-cols-5 divide-x divide-[#1E293B]/90 overflow-hidden border-b border-[#1E3A5F]/70">
                {bluePicks.map((heroId, idx) => {
                    const hero = heroId ? heroMap.get(Number(heroId)) : null;

                    return (
                        <HeroStripCard
                            key={`analysis-blue-${idx}`}
                            team="blue"
                            hero={hero}
                            artworkUrl={resolveArtwork(heroId)}
                            playerName={bluePlayers[idx]}
                            lane={blueAnalysis.lanes[idx] || 'EXP'}
                            spell={blueAnalysis.spells[idx] || 'flicker'}
                            index={idx}
                            direction="down"
                            delayMs={enterDelayMs + idx * 90}
                        />
                    );
                })}
            </div>

            {/* Middle Row: Team Summary Cards + 6 Comparison Bars */}
            <div className="relative grid h-full w-full grid-cols-[1fr_1.48fr_1fr] items-center gap-[1.8cqw] px-[2.4cqw] py-[1.3cqw]">
                {/* Left Column: Blue Team Analytics */}
                <div className="flex h-full max-h-[86%] flex-col justify-between gap-[0.9cqw]">
                    <div
                        className="anim-analysis-slide-left grid grid-cols-[auto_1fr] items-center gap-[1cqw] border border-[#1E3A5F]/75 bg-[#061326]/90 p-[0.85cqw] shadow-lg"
                        style={{ animationDelay: `${enterDelayMs + 340}ms` }}
                    >
                        <div className="flex aspect-square w-[5.3cqw] min-w-[52px] flex-col items-center justify-center border border-[#3B82F6]/45 bg-[#0A1A32] p-1 text-center">
                            <TeamCrestBadge
                                src={logos.blue}
                                teamName={match.blue_team_name}
                                teamTag={match.blue_tag}
                                side="blue"
                                className="h-[2.6cqw] w-[2.6cqw] min-h-[26px] min-w-[26px]"
                                textClassName="text-[clamp(14px,1.35cqw,24px)]"
                            />
                            <span className="mt-0.5 w-full truncate text-[clamp(10px,0.88cqw,16px)] font-extrabold uppercase text-[#F8FAFC]">
                                {match.blue_team_name}
                            </span>
                        </div>

                        <div className="flex flex-col gap-[0.55cqw]">
                            <div className="flex items-center justify-between gap-[0.6cqw]">
                                <span className="tabular text-[clamp(13px,1.28cqw,24px)] font-extrabold text-[#F8FAFC]">
                                    <AnimatedNumber
                                        value={blueAnalysis.counter_index}
                                        decimals={1}
                                        delayMs={enterDelayMs + 440}
                                    />
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={`text-[clamp(11px,1cqw,18px)] leading-none ${
                                        blueCounterWins ? 'text-[#22C55E]' : 'text-transparent'
                                    }`}
                                >
                                    &#9664;
                                </span>
                                <span className="text-right text-[clamp(9px,0.82cqw,15px)] font-bold uppercase tracking-wide text-[#E2E8F0]">
                                    COUNTER INDEX
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-[0.6cqw]">
                                <span className="tabular text-[clamp(13px,1.28cqw,24px)] font-extrabold text-[#F8FAFC]">
                                    <AnimatedNumber
                                        value={blueAnalysis.lineup_rating}
                                        decimals={1}
                                        delayMs={enterDelayMs + 480}
                                    />
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={`text-[clamp(11px,1cqw,18px)] leading-none ${
                                        blueRatingWins ? 'text-[#22C55E]' : 'text-transparent'
                                    }`}
                                >
                                    &#9664;
                                </span>
                                <span className="text-right text-[clamp(9px,0.82cqw,15px)] font-bold uppercase tracking-wide text-[#E2E8F0]">
                                    LINE UP RATING
                                </span>
                            </div>
                        </div>
                    </div>

                    <div
                        className="anim-analysis-slide-left grid grid-cols-[1.35fr_0.65fr] items-center gap-[0.8cqw] border border-[#1E3A5F]/75 bg-[#061326]/90 p-[0.9cqw] shadow-lg"
                        style={{ animationDelay: `${enterDelayMs + 480}ms` }}
                    >
                        <div className="min-w-0">
                            <div className="text-[clamp(8px,0.68cqw,13px)] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                DRAFT IDENTITY
                            </div>
                            <div className="mt-0.5 truncate text-[clamp(11px,1.02cqw,19px)] font-extrabold uppercase text-[#F8FAFC]">
                                {blueAnalysis.draft_identity}
                            </div>
                        </div>

                        <div className="flex flex-col gap-[0.35cqw] border-l border-[#1E3A5F]/60 pl-[0.75cqw]">
                            <div>
                                <div className="text-[clamp(8px,0.62cqw,12px)] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                    TOTAL USED
                                </div>
                                <div className="tabular text-[clamp(12px,1.1cqw,21px)] font-extrabold leading-tight text-[#F8FAFC]">
                                    {blueAnalysis.total_used}
                                </div>
                            </div>
                            <div>
                                <div className="text-[clamp(8px,0.62cqw,12px)] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                    WINRATE
                                </div>
                                <div className="tabular text-[clamp(12px,1.1cqw,21px)] font-extrabold leading-tight text-[#F8FAFC]">
                                    {blueAnalysis.winrate}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Center Column: 6 Comparison Metric Bars */}
                <div className="flex h-full flex-col justify-between gap-[0.45cqw] py-[0.15cqw]">
                    {ANALYSIS_METRICS.map((metric, idx) => (
                        <MetricComparisonRow
                            key={metric.key}
                            label={metric.label}
                            blueValue={blueAnalysis.metrics[metric.key]}
                            redValue={redAnalysis.metrics[metric.key]}
                            index={idx}
                            baseDelayMs={enterDelayMs + 380}
                        />
                    ))}
                </div>

                {/* Right Column: Red Team Analytics (Mirrored) */}
                <div className="flex h-full max-h-[86%] flex-col justify-between gap-[0.9cqw]">
                    <div
                        className="anim-analysis-slide-right grid grid-cols-[1fr_auto] items-center gap-[1cqw] border border-[#1E3A5F]/75 bg-[#061C24]/90 p-[0.85cqw] shadow-lg"
                        style={{ animationDelay: `${enterDelayMs + 340}ms` }}
                    >
                        <div className="flex flex-col gap-[0.55cqw]">
                            <div className="flex items-center justify-between gap-[0.6cqw]">
                                <span className="text-[clamp(9px,0.82cqw,15px)] font-bold uppercase tracking-wide text-[#E2E8F0]">
                                    COUNTER INDEX
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={`text-[clamp(11px,1cqw,18px)] leading-none ${
                                        redCounterWins ? 'text-[#22C55E]' : 'text-transparent'
                                    }`}
                                >
                                    &#9654;
                                </span>
                                <span className="tabular text-[clamp(13px,1.28cqw,24px)] font-extrabold text-[#F8FAFC]">
                                    <AnimatedNumber
                                        value={redAnalysis.counter_index}
                                        decimals={1}
                                        delayMs={enterDelayMs + 440}
                                    />
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-[0.6cqw]">
                                <span className="text-[clamp(9px,0.82cqw,15px)] font-bold uppercase tracking-wide text-[#E2E8F0]">
                                    LINE UP RATING
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={`text-[clamp(11px,1cqw,18px)] leading-none ${
                                        redRatingWins ? 'text-[#22C55E]' : 'text-transparent'
                                    }`}
                                >
                                    &#9654;
                                </span>
                                <span className="tabular text-[clamp(13px,1.28cqw,24px)] font-extrabold text-[#F8FAFC]">
                                    <AnimatedNumber
                                        value={redAnalysis.lineup_rating}
                                        decimals={1}
                                        delayMs={enterDelayMs + 480}
                                    />
                                </span>
                            </div>
                        </div>

                        <div className="flex aspect-square w-[5.3cqw] min-w-[52px] flex-col items-center justify-center border border-[#EF4444]/45 bg-[#0A1A28] p-1 text-center">
                            <TeamCrestBadge
                                src={logos.red}
                                teamName={match.red_team_name}
                                teamTag={match.red_tag}
                                side="red"
                                className="h-[2.6cqw] w-[2.6cqw] min-h-[26px] min-w-[26px]"
                                textClassName="text-[clamp(14px,1.35cqw,24px)]"
                            />
                            <span className="mt-0.5 w-full truncate text-[clamp(10px,0.88cqw,16px)] font-extrabold uppercase text-[#F8FAFC]">
                                {match.red_team_name}
                            </span>
                        </div>
                    </div>

                    <div
                        className="anim-analysis-slide-right grid grid-cols-[1.35fr_0.65fr] items-center gap-[0.8cqw] border border-[#1E3A5F]/75 bg-[#061C24]/90 p-[0.9cqw] shadow-lg"
                        style={{ animationDelay: `${enterDelayMs + 480}ms` }}
                    >
                        <div className="min-w-0">
                            <div className="text-[clamp(8px,0.68cqw,13px)] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                DRAFT IDENTITY
                            </div>
                            <div className="mt-0.5 truncate text-[clamp(11px,1.02cqw,19px)] font-extrabold uppercase text-[#F8FAFC]">
                                {redAnalysis.draft_identity}
                            </div>
                        </div>

                        <div className="flex flex-col gap-[0.35cqw] border-l border-[#1E3A5F]/60 pl-[0.75cqw]">
                            <div>
                                <div className="text-[clamp(8px,0.62cqw,12px)] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                    TOTAL USED
                                </div>
                                <div className="tabular text-[clamp(12px,1.1cqw,21px)] font-extrabold leading-tight text-[#F8FAFC]">
                                    {redAnalysis.total_used}
                                </div>
                            </div>
                            <div>
                                <div className="text-[clamp(8px,0.62cqw,12px)] font-semibold uppercase tracking-wider text-[#94A3B8]">
                                    WINRATE
                                </div>
                                <div className="tabular text-[clamp(12px,1.1cqw,21px)] font-extrabold leading-tight text-[#F8FAFC]">
                                    {redAnalysis.winrate}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Row: 5 Red Team Picks (Slide Up) */}
            <div className="grid h-full w-full grid-cols-5 divide-x divide-[#1E293B]/90 overflow-hidden border-t border-[#1E3A5F]/70">
                {redPicks.map((heroId, idx) => {
                    const hero = heroId ? heroMap.get(Number(heroId)) : null;

                    return (
                        <HeroStripCard
                            key={`analysis-red-${idx}`}
                            team="red"
                            hero={hero}
                            artworkUrl={resolveArtwork(heroId)}
                            playerName={redPlayers[idx]}
                            lane={redAnalysis.lanes[idx] || 'EXP'}
                            spell={redAnalysis.spells[idx] || 'flicker'}
                            index={idx}
                            direction="up"
                            delayMs={enterDelayMs + idx * 90}
                        />
                    );
                })}
            </div>
        </div>
    );
}
