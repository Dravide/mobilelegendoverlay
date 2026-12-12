import { useMemo } from 'react';
import { getHeroMonogram } from '../lib/overlayHelpers';
import LogoImage from './LogoImage';
import TeamCrestBadge from './TeamCrestBadge';

export default function VictoryOverlayCanvas({
    match,
    heroes,
    artworkMap = {},
    backdrop = 'studio',
    transparent = false,
}) {
    const { heroMap, heroExternalMap } = useMemo(() => {
        const byId = new Map();
        const byExt = new Map();
        for (const hero of heroes || []) {
            byId.set(Number(hero.id), hero);
            if (hero.external_id) {
                byExt.set(Number(hero.external_id), hero);
            }
        }
        return { heroMap: byId, heroExternalMap: byExt };
    }, [heroes]);

    const selectedGameNumber = match.victory_game_number ? Number(match.victory_game_number) : null;
    const selectedSeriesGame = useMemo(() => {
        if (!selectedGameNumber) {
            return null;
        }
        return (match.series_games || []).find((g) => Number(g.game_number) === selectedGameNumber) || null;
    }, [match.series_games, selectedGameNumber]);
    const postMatch = selectedSeriesGame?.post_match_data || null;

    const lastAction = match.last_action;
    const isVictoryPayload = lastAction?.kind === 'game_victory';
    const logos = match.logos || {};

    const winnerSide = isVictoryPayload
        ? lastAction.winner_side
        : Number(match.red_series_score) > Number(match.blue_series_score)
          ? 'red'
          : 'blue';

    const isRed = winnerSide === 'red';
    const winnerTeamName = isVictoryPayload
        ? lastAction.winner_team_name
        : isRed
          ? match.red_team_name
          : match.blue_team_name;
    const winnerLogoUrl = isVictoryPayload ? lastAction.winner_logo_url : isRed ? logos.red : logos.blue;
    const winnerPlayers = isVictoryPayload
        ? lastAction.winner_players || []
        : isRed
          ? match.red_players || []
          : match.blue_players || [];
    const winnerPicks = isVictoryPayload
        ? lastAction.winner_picks || []
        : isRed
          ? match.draft_state?.red_picks || []
          : match.draft_state?.blue_picks || [];

    const victoryGameNumber = isVictoryPayload ? lastAction.game_number : match.game_number;
    const blueTeamName = isVictoryPayload ? lastAction.blue_team_name : match.blue_team_name;
    const redTeamName = isVictoryPayload ? lastAction.red_team_name : match.red_team_name;
    const blueScore = isVictoryPayload ? lastAction.blue_series_score : match.blue_series_score;
    const redScore = isVictoryPayload ? lastAction.red_series_score : match.red_series_score;
    const seriesFormat = isVictoryPayload ? lastAction.series_format : match.series_format;
    const isSeriesFinished = Boolean(
        isVictoryPayload ? lastAction.series_finished : match.is_series_finished,
    );

    const canvasBgStyle = transparent
        ? { backgroundColor: 'transparent' }
        : backdrop === 'chroma'
          ? { backgroundColor: 'var(--chroma)' }
          : backdrop === 'arena'
            ? { backgroundColor: 'var(--arena-bg)' }
            : { backgroundColor: 'var(--bg)' };

    return (
        <div
            className="relative flex aspect-video w-full min-w-[780px] flex-col justify-between overflow-hidden px-[2.4cqw] py-[1.8cqw] text-[#F1F5F9] [container-type:inline-size]"
            style={canvasBgStyle}
        >
            {/* Atmospheric Broadcast Backdrop (Draft-style dual rotating clouds) */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{
                    background: isRed
                        ? 'radial-gradient(ellipse at 50% 35%, rgba(220, 38, 38, 0.34) 0%, rgba(6, 24, 38, 0.94) 62%, #040D18 100%)'
                        : 'radial-gradient(ellipse at 50% 35%, rgba(37, 99, 235, 0.34) 0%, rgba(6, 24, 38, 0.94) 62%, #040D18 100%)',
                }}
            >
                <div className="anim-cloud-cw absolute left-1/2 top-1/2 aspect-square w-[170%]">
                    <div
                        className="absolute left-[18%] top-[8%] h-[54%] w-[54%] rounded-full opacity-45 blur-3xl"
                        style={{
                            background: isRed
                                ? 'radial-gradient(circle, rgba(248, 113, 113, 0.55) 0%, transparent 70%)'
                                : 'radial-gradient(circle, rgba(96, 165, 250, 0.55) 0%, transparent 70%)',
                        }}
                    />
                    <div
                        className="absolute bottom-[12%] right-[10%] h-[50%] w-[50%] rounded-full opacity-40 blur-3xl"
                        style={{
                            background: 'radial-gradient(circle, rgba(94, 234, 212, 0.42) 0%, transparent 70%)',
                        }}
                    />
                </div>
                <div className="anim-cloud-ccw absolute left-1/2 top-1/2 aspect-square w-[135%]">
                    <div
                        className="absolute right-[16%] top-[14%] h-[48%] w-[48%] rounded-full opacity-35 blur-2xl"
                        style={{
                            background: 'radial-gradient(circle, rgba(251, 191, 36, 0.38) 0%, transparent 70%)',
                        }}
                    />
                    <div
                        className="absolute bottom-[16%] left-[14%] h-[46%] w-[46%] rounded-full opacity-40 blur-2xl"
                        style={{
                            background: isRed
                                ? 'radial-gradient(circle, rgba(220, 38, 38, 0.45) 0%, transparent 72%)'
                                : 'radial-gradient(circle, rgba(37, 99, 235, 0.45) 0%, transparent 72%)',
                        }}
                    />
                </div>
            </div>

            {/* Top Header Bar */}
            <div className="anim-analysis-slide-down relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 rounded border border-[#2DD4BF]/40 bg-[#061826]/88 px-[1.4cqw] py-[0.65cqw] shadow-lg">
                <div className="flex items-center gap-[0.6cqw]">
                    <span className="text-[clamp(10px,0.85cqw,16px)] font-extrabold uppercase tracking-wider text-[#CBD5E1]">
                        {postMatch
                            ? `${seriesFormat} • GAME ${selectedGameNumber} POST-MATCH`
                            : `${seriesFormat} • GAME ${victoryGameNumber} RESULT`}
                    </span>
                </div>

                <div className="flex flex-col items-center gap-[0.35cqw]">
                    <LogoImage
                        src={logos.event}
                        alt={match.tournament_name}
                        className="anim-event-logo h-[5.2cqw] w-auto max-w-[18cqw] min-h-[44px]"
                        imgClassName="h-full w-auto max-w-full object-contain"
                        placeholder="[EVENT]"
                        placeholderClassName="rounded border border-dashed border-[#64748B] px-1.5 py-0.5 text-[clamp(9px,0.75cqw,13px)] font-bold text-[#CBD5E1]"
                    />
                    <div className="flex items-center gap-[0.8cqw] rounded border border-[#2DD4BF]/35 bg-[#0A2236] px-[1cqw] py-[0.35cqw]">
                        <span className="max-w-[14cqw] truncate text-[clamp(11px,0.95cqw,18px)] font-bold text-[#93C5FD]">
                            {blueTeamName}
                        </span>
                        <span className="tabular rounded bg-[#061826] px-2 py-0.5 text-[clamp(13px,1.25cqw,24px)] font-extrabold text-[#F8FAFC]">
                            {blueScore} - {redScore}
                        </span>
                        <span className="max-w-[14cqw] truncate text-[clamp(11px,0.95cqw,18px)] font-bold text-[#FCA5A5]">
                            {redTeamName}
                        </span>
                    </div>
                </div>

                <div className="flex justify-end">
                    <LogoImage
                        src={logos.sponsor}
                        alt="Official Partner"
                        className="h-[2.2cqw] max-w-[130px] min-h-[22px] object-contain"
                        placeholder="[SPONSOR]"
                        placeholderClassName="rounded border border-dashed border-[#64748B] px-2 py-0.5 text-[clamp(10px,0.8cqw,14px)] font-bold text-[#CBD5E1]"
                    />
                </div>
            </div>

            {postMatch ? (
                <div
                    key={`post-match-game-${selectedGameNumber}`}
                    className="relative z-10 my-auto flex flex-col gap-[1cqw]"
                >
                    {/* Dota 2 Style Top Kills / Duration / Victory Header */}
                    <div className="anim-analysis-slide-down relative grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-[0.5cqw]">
                        <div className="flex items-center justify-end gap-[0.9cqw]">
                            <span className="truncate text-[clamp(13px,1.35cqw,26px)] font-extrabold uppercase tracking-wide text-[#93C5FD]">
                                {selectedSeriesGame?.blue_team_name || blueTeamName}
                            </span>
                            <span className="tabular text-[clamp(26px,3.2cqw,60px)] font-light leading-none text-[#4ADE80] drop-shadow-[0_0_16px_rgba(74,222,128,0.45)]">
                                {postMatch.blue_kills ?? 0}
                            </span>
                        </div>

                        <div className="flex flex-col items-center text-center">
                            <span className="text-[clamp(9px,0.75cqw,14px)] font-extrabold uppercase tracking-[0.2em] text-[#CBD5E1]">
                                GAME {selectedGameNumber} • {seriesFormat}
                            </span>
                            <span className="text-[clamp(8px,0.65cqw,12px)] font-bold uppercase tracking-[0.18em] text-[#94A3B8]">
                                DURATION
                            </span>
                            <span className="tabular text-[clamp(14px,1.5cqw,28px)] font-bold leading-tight text-[#F8FAFC]">
                                {String(Math.floor(Number(postMatch.game_time || 0) / 60)).padStart(2, '0')}:
                                {String(Number(postMatch.game_time || 0) % 60).padStart(2, '0')}
                            </span>
                        </div>

                        <div className="flex items-center justify-between gap-[0.9cqw]">
                            <div className="flex items-center gap-[0.9cqw]">
                                <span className="tabular text-[clamp(26px,3.2cqw,60px)] font-light leading-none text-[#F87171] drop-shadow-[0_0_16px_rgba(248,113,113,0.45)]">
                                    {postMatch.red_kills ?? 0}
                                </span>
                                <span className="truncate text-[clamp(13px,1.35cqw,26px)] font-extrabold uppercase tracking-wide text-[#FCA5A5]">
                                    {selectedSeriesGame?.red_team_name || redTeamName}
                                </span>
                            </div>

                            <div
                                className={`hidden rounded px-3 py-1 text-[clamp(12px,1.35cqw,24px)] font-light tracking-wider sm:block ${
                                    postMatch.winner_side === 'red'
                                        ? 'bg-gradient-to-r from-[#DC2626]/25 to-transparent text-[#FCA5A5]'
                                        : 'bg-gradient-to-r from-[#2563EB]/25 to-transparent text-[#93C5FD]'
                                }`}
                            >
                                {postMatch.winner_side === 'red'
                                    ? `${selectedSeriesGame?.red_team_name || redTeamName} Victory`
                                    : `${selectedSeriesGame?.blue_team_name || blueTeamName} Victory`}
                            </div>
                        </div>
                    </div>

                    {/* 10-Column Vertical Hero Cards (5 Blue + Gap + 5 Red) */}
                    <div className="grid grid-cols-[1fr_1.4cqw_1fr] items-stretch">
                        {[
                            {
                                side: 'blue',
                                players: postMatch.blue_players || [],
                                slideClass: 'anim-analysis-slide-left',
                            },
                            null,
                            {
                                side: 'red',
                                players: postMatch.red_players || [],
                                slideClass: 'anim-analysis-slide-right',
                            },
                        ].map((group, groupIdx) => {
                            if (!group) {
                                return <div key="pm-spacer" aria-hidden="true" />;
                            }

                            const isRedSide = group.side === 'red';

                            return (
                                <div
                                    key={`pm-wing-${group.side}-${groupIdx}`}
                                    className={`${group.slideClass} grid grid-cols-5 gap-[0.45cqw]`}
                                >
                                    {[0, 1, 2, 3, 4].map((idx) => {
                                        const player = group.players[idx];
                                        if (!player) {
                                            return (
                                                <div
                                                    key={`pm-empty-${group.side}-${idx}`}
                                                    className="h-[27cqw] min-h-[210px] rounded-[0.2cqw] border border-white/10 bg-[#061826]/60"
                                                />
                                            );
                                        }

                                        const hero =
                                            (player.local_hero_id && heroMap.get(Number(player.local_hero_id))) ||
                                            (player.heroid && heroExternalMap.get(Number(player.heroid))) ||
                                            null;
                                        const artSrc =
                                            (hero?.id && artworkMap[hero.id]) ||
                                            hero?.wallpaper_url ||
                                            hero?.portrait_url ||
                                            null;
                                        const dmgRate = Math.max(0, Math.min(100, Number(player.hero_hurt_rate || 0)));

                                        return (
                                            <div
                                                key={`pm-card-${group.side}-${idx}`}
                                                style={{ animationDelay: `${idx * 75}ms` }}
                                                className={`anim-pick-lock-reveal relative flex h-[27cqw] min-h-[210px] flex-col justify-between overflow-hidden bg-[#06101E] shadow-2xl ${
                                                    player.is_mvp
                                                        ? 'border-t-2 border-t-[#FBBF24] shadow-[0_0_24px_rgba(251,191,36,0.38)]'
                                                        : isRedSide
                                                          ? 'border-t-2 border-t-[#EF4444]/75'
                                                          : 'border-t-2 border-t-[#3B82F6]/75'
                                                }`}
                                            >
                                                {/* Full Vertical Hero Art */}
                                                {artSrc ? (
                                                    <img
                                                        src={artSrc}
                                                        alt={hero?.name || 'Hero'}
                                                        style={{ animationDelay: `${idx * 0.45}s` }}
                                                        className="anim-pick-idle-zoom absolute inset-0 h-full w-full object-cover object-top"
                                                    />
                                                ) : (
                                                    <div className="absolute inset-0 flex items-center justify-center bg-[#0A2236] text-[clamp(16px,1.6cqw,28px)] font-extrabold text-[#CBD5E1]/50">
                                                        {hero ? getHeroMonogram(hero.name) : `#${player.heroid}`}
                                                    </div>
                                                )}

                                                {/* Draft-style Ambient Aura & Sheen */}
                                                <div
                                                    aria-hidden="true"
                                                    className="anim-pick-ambient-aura pointer-events-none absolute inset-0 z-10"
                                                    style={{
                                                        animationDelay: `${idx * 0.5}s`,
                                                        background: isRedSide
                                                            ? 'linear-gradient(180deg, rgba(239,68,68,0.12) 0%, transparent 40%, rgba(127,29,29,0.5) 100%)'
                                                            : 'linear-gradient(180deg, rgba(56,189,248,0.12) 0%, transparent 40%, rgba(30,58,138,0.5) 100%)',
                                                    }}
                                                />
                                                <div
                                                    aria-hidden="true"
                                                    className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-[55%]"
                                                    style={{
                                                        animationDelay: `${idx * 0.85}s`,
                                                        background: player.is_mvp
                                                            ? 'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.22) 50%, transparent 100%)'
                                                            : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.14) 50%, transparent 100%)',
                                                    }}
                                                />

                                                {/* Top & Bottom Readability Gradients */}
                                                <div
                                                    aria-hidden="true"
                                                    className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#040812]/90 via-transparent to-[#040812]/95"
                                                />

                                                {/* Top Player IGN */}
                                                <div className="relative z-20 px-[0.45cqw] pt-[0.45cqw] text-center">
                                                    <div className="truncate text-[clamp(10px,0.95cqw,17px)] font-bold text-[#F8FAFC] drop-shadow">
                                                        {player.name}
                                                    </div>
                                                    <div className="truncate text-[clamp(8px,0.7cqw,12px)] font-bold uppercase tracking-wider text-[#94A3B8]">
                                                        {hero ? hero.name : `Hero #${player.heroid}`}
                                                    </div>
                                                </div>

                                                {/* Bottom Stats Stack (Level / MVP / Gold / KDA / DMG) */}
                                                <div className="relative z-20 flex flex-col items-center gap-[0.22cqw] px-[0.4cqw] pb-[0.55cqw] text-center">
                                                    <div className="flex items-center gap-1">
                                                        <span className="rounded border border-white/25 bg-[#0A1628]/90 px-1.5 py-[1px] text-[clamp(8px,0.72cqw,13px)] font-extrabold text-[#F8FAFC]">
                                                            Lv.{player.max_level}
                                                        </span>
                                                        {player.is_mvp && (
                                                            <span className="rounded bg-[#FBBF24] px-1.5 py-[1px] text-[clamp(8px,0.72cqw,13px)] font-black text-[#040D18] shadow-[0_0_12px_rgba(251,191,36,0.65)]">
                                                                MVP
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="tabular text-[clamp(10px,0.9cqw,16px)] font-extrabold text-[#FBBF24]">
                                                        {Number(player.gold_total || 0).toLocaleString('en-US')}
                                                    </div>

                                                    <div className="tabular text-[clamp(11px,1.02cqw,18px)] font-black tracking-wide text-[#FFFFFF]">
                                                        {player.kill_num} / {player.dead_num} / {player.assist_num}
                                                    </div>

                                                    <div className="text-[clamp(8px,0.68cqw,12px)] font-bold text-[#CBD5E1]">
                                                        DMG {dmgRate}% • TF {player.fight_rate}%
                                                    </div>

                                                    <div className="mt-[0.15cqw] h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                                                        <div
                                                            className="anim-analysis-bar-grow h-full origin-left"
                                                            style={{
                                                                width: `${dmgRate}%`,
                                                                animationDelay: `${220 + idx * 75}ms`,
                                                                background: player.is_mvp
                                                                    ? '#FBBF24'
                                                                    : isRedSide
                                                                      ? '#FB7185'
                                                                      : '#38BDF8',
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div key="victory-main" className="relative z-10 my-auto flex flex-col gap-[1.4cqw]">
                    {/* Center Victory Crest */}
                    <div className="anim-analysis-slide-down relative flex flex-col items-center text-center">
                        <div
                            className={`rounded-full border px-[1.2cqw] py-[0.25cqw] text-[clamp(10px,0.85cqw,16px)] font-extrabold uppercase tracking-[0.22em] ${
                                isRed
                                    ? 'border-[#FB7185]/60 bg-[#DC2626]/20 text-[#FCA5A5]'
                                    : 'border-[#60A5FA]/60 bg-[#2563EB]/20 text-[#93C5FD]'
                            }`}
                        >
                            {isSeriesFinished
                                ? isRed
                                    ? 'RED SIDE SERIES WINNER'
                                    : 'BLUE SIDE SERIES WINNER'
                                : isRed
                                  ? 'RED SIDE VICTORY'
                                  : 'BLUE SIDE VICTORY'}
                        </div>

                        <div className="mt-[0.4cqw] text-[clamp(36px,4.8cqw,92px)] font-black uppercase leading-none tracking-[0.14em] text-[#FBBF24] drop-shadow-[0_6px_28px_rgba(251,191,36,0.42)]">
                            VICTORY
                        </div>

                        <div className="relative mt-[0.8cqw] flex items-center gap-[1.1cqw] overflow-hidden rounded-lg border border-[#2DD4BF]/45 bg-[#061826]/88 px-[1.8cqw] py-[0.75cqw] shadow-2xl">
                            <div
                                aria-hidden="true"
                                className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 z-0 w-[55%]"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(251, 191, 36, 0.16) 50%, transparent 100%)',
                                }}
                            />
                            <TeamCrestBadge
                                src={winnerLogoUrl}
                                teamName={winnerTeamName}
                                teamTag={isRed ? match.red_tag : match.blue_tag}
                                side={isRed ? 'red' : 'blue'}
                                className="relative z-10 h-[4.2cqw] w-[4.2cqw] min-h-[44px] min-w-[44px] rounded-md p-1"
                                textClassName="text-[clamp(20px,2cqw,38px)]"
                            />
                            <div className="relative z-10 text-left">
                                <div className="text-[clamp(20px,2.25cqw,42px)] font-extrabold uppercase leading-tight tracking-wide text-[#F8FAFC]">
                                    {winnerTeamName}
                                </div>
                                <div className="text-[clamp(11px,0.95cqw,18px)] font-bold uppercase tracking-wider text-[#5EEAD4]">
                                    {isSeriesFinished
                                        ? `MEMENANGKAN SERIES ${seriesFormat} (${blueScore} - ${redScore})`
                                        : `MEMENANGKAN GAME ${victoryGameNumber}`}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom 5 Winning Heroes with Draft-style Aura & Sheen */}
                    <div className="anim-analysis-slide-up grid grid-cols-5 gap-[0.9cqw]">
                        {[0, 1, 2, 3, 4].map((idx) => {
                            const heroId = winnerPicks[idx];
                            const hero = heroId ? heroMap.get(Number(heroId)) : null;
                            const artSrc =
                                (heroId && artworkMap[heroId]) || hero?.wallpaper_url || hero?.portrait_url || null;
                            const playerName = winnerPlayers[idx] || `[Player ${idx + 1}]`;

                            return (
                                <div
                                    key={`victory-hero-${idx}`}
                                    style={{ animationDelay: `${idx * 90}ms` }}
                                    className={`anim-pick-lock-reveal relative flex h-[14.5cqw] min-h-[120px] flex-col justify-end overflow-hidden rounded border bg-[#061826]/92 shadow-xl ${
                                        isRed ? 'border-[#EF4444]/65' : 'border-[#3B82F6]/65'
                                    }`}
                                >
                                    {hero && artSrc ? (
                                        <img
                                            src={artSrc}
                                            alt={hero.name}
                                            style={{ animationDelay: `${idx * 0.5}s` }}
                                            className="anim-pick-idle-zoom absolute inset-0 h-full w-full object-cover object-top"
                                        />
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center bg-[#0A2236] text-[clamp(18px,1.8cqw,32px)] font-extrabold text-[#CBD5E1]">
                                            {hero ? getHeroMonogram(hero.name) : `P${idx + 1}`}
                                        </div>
                                    )}

                                    <div
                                        aria-hidden="true"
                                        className="anim-pick-ambient-aura pointer-events-none absolute inset-0 z-10"
                                        style={{
                                            animationDelay: `${idx * 0.5}s`,
                                            background: isRed
                                                ? 'linear-gradient(180deg, rgba(239, 68, 68, 0.14) 0%, transparent 34%, transparent 62%, rgba(220, 38, 38, 0.42) 100%)'
                                                : 'linear-gradient(180deg, rgba(45, 212, 191, 0.14) 0%, transparent 34%, transparent 62%, rgba(37, 99, 235, 0.42) 100%)',
                                            boxShadow: isRed
                                                ? 'inset 0 0 18px rgba(251, 113, 133, 0.28)'
                                                : 'inset 0 0 18px rgba(94, 234, 212, 0.28)',
                                        }}
                                    />
                                    <div
                                        aria-hidden="true"
                                        className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 z-10 w-[55%]"
                                        style={{
                                            animationDelay: `${idx * 0.85}s`,
                                            background: isRed
                                                ? 'linear-gradient(90deg, transparent 0%, rgba(251, 113, 133, 0.18) 50%, transparent 100%)'
                                                : 'linear-gradient(90deg, transparent 0%, rgba(94, 234, 212, 0.18) 50%, transparent 100%)',
                                        }}
                                    />

                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#040D18] via-[#040D18]/45 to-transparent"
                                    />

                                    <div
                                        style={{ animationDelay: `${140 + idx * 90}ms` }}
                                        className="anim-pick-label-drop relative z-20 px-[0.75cqw] py-[0.55cqw] text-center"
                                    >
                                        <div className="truncate text-[clamp(10px,0.85cqw,16px)] font-bold uppercase tracking-wider text-[#FBBF24]">
                                            {hero ? hero.name : 'HERO'}
                                        </div>
                                        <div className="truncate text-[clamp(12px,1.15cqw,22px)] font-extrabold text-[#F8FAFC]">
                                            {playerName}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
