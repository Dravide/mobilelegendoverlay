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
    const heroMap = useMemo(() => {
        const map = new Map();
        for (const hero of heroes || []) {
            map.set(Number(hero.id), hero);
        }
        return map;
    }, [heroes]);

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
            {/* Atmospheric Broadcast Backdrop */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{
                    background: isRed
                        ? 'radial-gradient(ellipse at 50% 35%, rgba(220, 38, 38, 0.34) 0%, rgba(6, 24, 38, 0.94) 62%, #040D18 100%)'
                        : 'radial-gradient(ellipse at 50% 35%, rgba(37, 99, 235, 0.34) 0%, rgba(6, 24, 38, 0.94) 62%, #040D18 100%)',
                }}
            >
                <div
                    className="anim-cloud-cw absolute left-1/2 top-[34%] h-[42cqw] w-[42cqw] rounded-full opacity-35 blur-3xl"
                    style={{
                        background: isRed
                            ? 'conic-gradient(from 0deg, rgba(248, 113, 113, 0.6), rgba(251, 191, 36, 0.35), rgba(220, 38, 38, 0.5), rgba(248, 113, 113, 0.6))'
                            : 'conic-gradient(from 0deg, rgba(96, 165, 250, 0.6), rgba(94, 234, 212, 0.4), rgba(37, 99, 235, 0.5), rgba(96, 165, 250, 0.6))',
                    }}
                />
            </div>

            {/* Top Header Bar */}
            <div className="anim-analysis-slide-down relative z-10 flex items-center justify-between gap-4 rounded border border-[#2DD4BF]/40 bg-[#061826]/88 px-[1.4cqw] py-[0.65cqw] shadow-lg">
                <div className="flex items-center gap-[0.7cqw]">
                    <LogoImage
                        src={logos.event}
                        alt={match.tournament_name}
                        className="h-[2.2cqw] w-[2.2cqw] min-h-[24px] min-w-[24px] object-contain"
                        placeholder="[EVENT]"
                        placeholderClassName="rounded border border-dashed border-[#64748B] px-1.5 py-0.5 text-[clamp(9px,0.75cqw,13px)] font-bold text-[#CBD5E1]"
                    />
                    <div>
                        <div className="text-[clamp(11px,1cqw,19px)] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                            {match.tournament_name}
                        </div>
                        <div className="text-[clamp(10px,0.82cqw,15px)] font-semibold text-[#CBD5E1]">
                            {seriesFormat} - GAME {victoryGameNumber} RESULT
                        </div>
                    </div>
                </div>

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

                <LogoImage
                    src={logos.sponsor}
                    alt="Official Partner"
                    className="h-[2.2cqw] max-w-[130px] min-h-[22px] object-contain"
                    placeholder="[SPONSOR]"
                    placeholderClassName="rounded border border-dashed border-[#64748B] px-2 py-0.5 text-[clamp(10px,0.8cqw,14px)] font-bold text-[#CBD5E1]"
                />
            </div>

            {/* Center Victory Crest */}
            <div className="anim-analysis-slide-down relative z-10 my-auto flex flex-col items-center text-center">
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

                <div className="mt-[0.8cqw] flex items-center gap-[1.1cqw] rounded-lg border border-[#2DD4BF]/45 bg-[#061826]/88 px-[1.8cqw] py-[0.75cqw] shadow-2xl">
                    <TeamCrestBadge
                        src={winnerLogoUrl}
                        teamName={winnerTeamName}
                        teamTag={isRed ? match.red_tag : match.blue_tag}
                        side={isRed ? 'red' : 'blue'}
                        className="h-[4.2cqw] w-[4.2cqw] min-h-[44px] min-w-[44px] rounded-md p-1"
                        textClassName="text-[clamp(20px,2cqw,38px)]"
                    />
                    <div className="text-left">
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

            {/* Bottom 5 Winning Heroes */}
            <div className="anim-analysis-slide-up relative z-10 grid grid-cols-5 gap-[0.9cqw]">
                {[0, 1, 2, 3, 4].map((idx) => {
                    const heroId = winnerPicks[idx];
                    const hero = heroId ? heroMap.get(Number(heroId)) : null;
                    const artSrc = (heroId && artworkMap[heroId]) || hero?.wallpaper_url || hero?.portrait_url || null;
                    const playerName = winnerPlayers[idx] || `[Player ${idx + 1}]`;

                    return (
                        <div
                            key={`victory-hero-${idx}`}
                            className={`relative flex h-[14.5cqw] min-h-[120px] flex-col justify-end overflow-hidden rounded border bg-[#061826]/92 shadow-xl ${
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
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040D18] via-[#040D18]/45 to-transparent"
                            />

                            <div className="relative z-10 px-[0.75cqw] py-[0.55cqw] text-center">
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
    );
}
