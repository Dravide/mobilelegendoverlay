import { useEffect, useRef, useState } from 'react';
import { playInGameEventSfx } from '../lib/draftSfx';
import { computeMatchClock, formatClock } from '../lib/overlayHelpers';
import LogoImage from './LogoImage';
import TeamCrestBadge from './TeamCrestBadge';
import VideoCaptureLayer from './VideoCaptureLayer';

export default function InGameOverlayCanvas({
    match,
    backdrop = 'studio',
    transparent = false,
    onClearEvent = null,
    enableSfx = false,
    allowCapture = false,
    muteCaptureAudio = false,
}) {
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [hasCaptureStream, setHasCaptureStream] = useState(false);

    const ingame = match.ingame_state || {};

    useEffect(() => {
        if (!ingame.clock_running) {
            return undefined;
        }
        const id = setInterval(() => setNowMs(Date.now()), 250);
        return () => clearInterval(id);
    }, [ingame.clock_running]);

    const clockSeconds = computeMatchClock(ingame, nowMs);
    const activeEvent = ingame.active_event;
    const prevEventIdRef = useRef(activeEvent?.id ?? null);

    useEffect(() => {
        if (!enableSfx || !activeEvent?.id) {
            prevEventIdRef.current = activeEvent?.id ?? null;
            return;
        }
        if (prevEventIdRef.current !== activeEvent.id) {
            prevEventIdRef.current = activeEvent.id;
            playInGameEventSfx(activeEvent.title);
        }
    }, [enableSfx, activeEvent?.id, activeEvent?.title]);
    const logos = match.logos || {};

    const seriesFormat = String(match.series_format || 'BO3').toUpperCase();
    const seriesPipCount = seriesFormat.includes('7')
        ? 4
        : seriesFormat.includes('5')
          ? 3
          : seriesFormat.includes('1')
            ? 1
            : 2;

    const canvasBgStyle = transparent
        ? { backgroundColor: 'transparent' }
        : backdrop === 'chroma'
          ? { backgroundColor: 'var(--chroma)' }
          : backdrop === 'arena'
            ? { backgroundColor: 'var(--arena-bg)' }
            : { backgroundColor: 'var(--bg)' };

    return (
        <div
            className="relative aspect-video w-full min-w-[780px] overflow-hidden text-[#F8FAFC] [container-type:inline-size]"
            style={canvasBgStyle}
        >
            <VideoCaptureLayer
                enabled={allowCapture}
                mutedOverride={muteCaptureAudio}
                onStreamChange={setHasCaptureStream}
            />

            {/* Safe-Area Guides Only in Arena Preview Mode (Hidden when Live Capture Card is active) */}
            {!transparent && backdrop === 'arena' && !hasCaptureStream && (
                <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
                    <div className="absolute left-0 top-0 flex aspect-square w-[16.8%] items-center justify-center rounded-br border-2 border-dashed border-[#64748B]/70 bg-[#071628]/70 p-2 text-center text-xs font-bold text-[#CBD5E1]">
                        Area Minimap MLBB (Aman)
                    </div>
                    <div className="absolute bottom-0 left-[11.5%] flex h-[17%] w-[21%] items-center justify-center rounded-t border-2 border-dashed border-[#64748B]/60 bg-[#071628]/65 p-1 text-center text-[11px] font-bold text-[#CBD5E1]">
                        Kamera Tim Blue
                    </div>
                    <div className="absolute bottom-0 right-[11.5%] flex h-[17%] w-[21%] items-center justify-center rounded-t border-2 border-dashed border-[#64748B]/60 bg-[#071628]/65 p-1 text-center text-[11px] font-bold text-[#CBD5E1]">
                        Kamera Tim Red
                    </div>
                </div>
            )}

            {/* Top Broadcast Match Header (Positioned to the right of Minimap) */}
            <header className="anim-analysis-slide-down relative z-20 ml-[17.5%] w-[82.5%] pr-1.5 pt-0.5">
                <div className="relative grid grid-cols-[1fr_auto_1fr_auto] items-stretch overflow-hidden rounded-b border border-t-0 border-[#2DD4BF]/45 bg-[#050C16]/94 shadow-xl">
                    <div
                        aria-hidden="true"
                        className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 z-0 w-[35%]"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(94, 234, 212, 0.1) 50%, transparent 100%)',
                        }}
                    />
                    {/* Blue Team Wing */}
                    <div className="flex items-center justify-between gap-[1cqw] border-b-2 border-b-[#10B981]/80 bg-gradient-to-r from-[#0A2922]/90 via-[#071420]/95 to-[#06121C] px-[1.1cqw] py-[0.42cqw]">
                        <div className="flex min-w-0 items-center gap-[0.6cqw]">
                            <TeamCrestBadge
                                src={logos.blue}
                                teamName={match.blue_team_name}
                                teamTag={match.blue_tag}
                                side="blue"
                                className="h-[1.85cqw] w-[1.85cqw] min-h-[20px] min-w-[20px]"
                                textClassName="text-[clamp(11px,1.05cqw,20px)]"
                            />
                            <span className="truncate text-[clamp(12px,1.15cqw,22px)] font-extrabold uppercase tracking-wide text-[#F8FAFC]">
                                {match.blue_team_name}
                            </span>
                        </div>

                        <div className="flex shrink-0 flex-row-reverse items-center gap-[3px]">
                            {Array.from({ length: seriesPipCount }).map((_, idx) => (
                                <span
                                    key={`blue-pip-${idx}`}
                                    className={`h-[0.65cqw] w-[1.05cqw] min-h-[7px] min-w-[11px] rounded-[1px] border ${
                                        idx < Number(match.blue_series_score || 0)
                                            ? 'border-[#FDE68A] bg-[#F59E0B]'
                                            : 'border-[#475569] bg-[#0F172A]'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Center Match Clock & Tournament Crest */}
                    <div className="relative z-10 flex min-w-[13cqw] flex-col items-center justify-center border-x border-[#2DD4BF]/35 bg-[#081322] px-[1.1cqw] py-[0.32cqw]">
                        {logos.event && (
                            <LogoImage
                                src={logos.event}
                                alt={match.tournament_name}
                                className="anim-event-logo mb-[0.2cqw] h-[3.2cqw] w-auto max-w-[12cqw] min-h-[30px]"
                                imgClassName="h-full w-auto max-w-full object-contain"
                            />
                        )}
                        <div className="tabular text-[clamp(11px,0.98cqw,18px)] font-extrabold leading-none tracking-wider text-[#F1F5F9]">
                            {formatClock(clockSeconds)}
                        </div>
                        {!logos.event && (
                            <div className="mt-[0.2cqw] flex max-w-[13cqw] items-center justify-center rounded border border-[#D4AF37]/50 bg-[#050B14] px-2 py-[1px]">
                                <span className="truncate text-[clamp(8px,0.72cqw,13px)] font-extrabold uppercase tracking-wider text-[#FBBF24]">
                                    {match.tournament_name}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Red Team Wing (Mirrored) */}
                    <div className="flex items-center justify-between gap-[1cqw] border-b-2 border-b-[#3B82F6]/80 bg-gradient-to-l from-[#0B2244]/90 via-[#071420]/95 to-[#06121C] px-[1.1cqw] py-[0.42cqw]">
                        <div className="flex shrink-0 items-center gap-[3px]">
                            {Array.from({ length: seriesPipCount }).map((_, idx) => (
                                <span
                                    key={`red-pip-${idx}`}
                                    className={`h-[0.65cqw] w-[1.05cqw] min-h-[7px] min-w-[11px] rounded-[1px] border ${
                                        idx < Number(match.red_series_score || 0)
                                            ? 'border-[#FDE68A] bg-[#F59E0B]'
                                            : 'border-[#475569] bg-[#0F172A]'
                                    }`}
                                />
                            ))}
                        </div>

                        <div className="flex min-w-0 items-center justify-end gap-[0.6cqw]">
                            <span className="truncate text-[clamp(12px,1.15cqw,22px)] font-extrabold uppercase tracking-wide text-[#F8FAFC]">
                                {match.red_team_name}
                            </span>
                            <TeamCrestBadge
                                src={logos.red}
                                teamName={match.red_team_name}
                                teamTag={match.red_tag}
                                side="red"
                                className="h-[1.85cqw] w-[1.85cqw] min-h-[20px] min-w-[20px]"
                                textClassName="text-[clamp(11px,1.05cqw,20px)]"
                            />
                        </div>
                    </div>

                    {/* Top-Right Match & Series Info Badge */}
                    <div className="flex flex-col items-end justify-center border-l border-[#2DD4BF]/35 bg-[#040B16] px-[0.9cqw] py-[0.28cqw] text-right">
                        <span className="text-[clamp(8px,0.68cqw,12px)] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                            GAME {match.game_number}
                        </span>
                        <span className="text-[clamp(10px,0.88cqw,16px)] font-extrabold uppercase leading-tight text-[#F8FAFC]">
                            {match.series_format}
                        </span>
                    </div>
                </div>
            </header>

            {/* Lower-Third Event Banner (Centered Bottom) */}
            {activeEvent && (
                <div className="pointer-events-none absolute inset-x-0 bottom-[3.5%] z-30 flex justify-center">
                    <div
                        key={activeEvent.id}
                        role="status"
                        aria-live="polite"
                        className={`anim-event pointer-events-auto flex items-center gap-4 rounded border-2 bg-[#050D19]/95 px-5 py-2 shadow-2xl ${
                            activeEvent.team === 'blue' ? 'border-[#10B981]' : 'border-[#3B82F6]'
                        }`}
                    >
                        <div>
                            <div className="text-[clamp(16px,1.55cqw,30px)] font-extrabold uppercase leading-tight text-[#FBBF24]">
                                {activeEvent.title}
                            </div>
                            <div className="text-[clamp(11px,0.95cqw,18px)] font-bold uppercase tracking-wide text-[#E2E8F0]">
                                {activeEvent.team.toUpperCase()} SIDE -{' '}
                                {activeEvent.team === 'blue' ? match.blue_team_name : match.red_team_name}
                            </div>
                        </div>
                        {onClearEvent && (
                            <button
                                type="button"
                                onClick={onClearEvent}
                                className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] hover:border-[var(--text)]"
                            >
                                Tutup
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
