import LogoImage from './LogoImage';
import TeamCrestBadge from './TeamCrestBadge';

export default function StandbyOverlayCanvas({
    match,
    backdrop = 'studio',
    transparent = false,
}) {
    const logos = match.logos || {};
    const schedule =
        Array.isArray(match.event_schedule) && match.event_schedule.length > 0
            ? match.event_schedule
            : [
                  {
                      id: match.id,
                      label: match.label || 'Live Match',
                      series_format: match.series_format,
                      game_number: match.game_number,
                      status: match.status,
                      is_active: true,
                      is_finished: Boolean(match.is_series_finished),
                      blue_team_name: match.blue_team_name,
                      red_team_name: match.red_team_name,
                      blue_tag: match.blue_tag,
                      red_tag: match.red_tag,
                      blue_logo_url: logos.blue,
                      red_logo_url: logos.red,
                      blue_series_score: match.blue_series_score,
                      red_series_score: match.red_series_score,
                  },
              ];

    const canvasBgStyle = transparent
        ? { backgroundColor: 'transparent' }
        : backdrop === 'chroma'
          ? { backgroundColor: 'var(--chroma)' }
          : backdrop === 'arena'
            ? { backgroundColor: 'var(--arena-bg)' }
            : { backgroundColor: '#040B18' };

    return (
        <div
            className="relative flex aspect-video w-full min-w-[780px] flex-col justify-between overflow-hidden px-[2.8cqw] py-[2cqw] text-[#F8FAFC] [container-type:inline-size]"
            style={canvasBgStyle}
        >
            {/* Atmospheric Broadcast Backdrop */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{
                    background:
                        'radial-gradient(ellipse at 25% 30%, rgba(37, 99, 235, 0.25) 0%, transparent 55%), radial-gradient(ellipse at 78% 70%, rgba(220, 38, 38, 0.22) 0%, transparent 55%), linear-gradient(135deg, #040B18 0%, #071932 50%, #040D18 100%)',
                }}
            >
                <div className="anim-cloud-cw absolute left-1/2 top-1/2 aspect-square w-[170%]">
                    <div
                        className="absolute left-[15%] top-[10%] h-[50%] w-[50%] rounded-full opacity-35 blur-3xl"
                        style={{
                            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, transparent 70%)',
                        }}
                    />
                    <div
                        className="absolute bottom-[12%] right-[12%] h-[48%] w-[48%] rounded-full opacity-35 blur-3xl"
                        style={{
                            background: 'radial-gradient(circle, rgba(94, 234, 212, 0.35) 0%, transparent 70%)',
                        }}
                    />
                </div>
            </div>

            {/* Top Header with Centered Event Logo */}
            <div className="anim-analysis-slide-down relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#5EEAD4]/50 bg-[#061826]/85 px-[0.9cqw] py-[0.25cqw] text-[clamp(9px,0.78cqw,14px)] font-extrabold uppercase tracking-[0.18em] text-[#5EEAD4]">
                        <span className="h-[0.55cqw] w-[0.55cqw] animate-pulse rounded-full bg-[#5EEAD4]" />
                        PRE-MATCH SCHEDULE
                    </span>
                </div>

                <div className="flex flex-col items-center text-center">
                    {logos.event ? (
                        <LogoImage
                            src={logos.event}
                            alt={match.tournament_name}
                            className="anim-event-logo h-[6.2cqw] w-auto max-w-[22cqw] min-h-[50px]"
                            imgClassName="h-full w-auto max-w-full object-contain"
                        />
                    ) : (
                        <div className="text-[clamp(16px,1.8cqw,34px)] font-black uppercase tracking-wider text-[#5EEAD4]">
                            {match.tournament_name}
                        </div>
                    )}
                </div>

                <div className="flex justify-end">
                    <LogoImage
                        src={logos.sponsor}
                        alt="Official Partner"
                        className="h-[3cqw] w-auto max-w-[14cqw] min-h-[26px]"
                        imgClassName="h-full w-auto max-w-full object-contain"
                        placeholderClassName="hidden"
                    />
                </div>
            </div>

            {/* Main Content: Left Active Match Spotlight + Right Event Schedule */}
            <div className="relative z-10 my-auto grid grid-cols-[1.08fr_0.92fr] items-stretch gap-[2cqw]">
                {/* Left: Currently Ongoing / Active Match */}
                <div className="anim-analysis-slide-left relative flex flex-col justify-between overflow-hidden rounded-lg border border-[#2DD4BF]/45 bg-[#061826]/90 p-[1.8cqw] shadow-2xl">
                    <div
                        aria-hidden="true"
                        className="anim-pick-ambient-sheen pointer-events-none absolute inset-y-0 left-0 z-0 w-[45%]"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(94, 234, 212, 0.12) 50%, transparent 100%)',
                        }}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded bg-[#EF4444]/20 px-2.5 py-1 text-[clamp(9px,0.78cqw,14px)] font-black uppercase tracking-widest text-[#FCA5A5] ring-1 ring-[#EF4444]/50">
                            <span className="h-2 w-2 animate-ping rounded-full bg-[#EF4444]" />
                            {match.is_series_finished ? 'HASIL AKHIR MATCH' : 'SEDANG BERLANGSUNG'}
                        </span>
                        <span className="text-[clamp(10px,0.85cqw,16px)] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                            {match.label || 'LIVE MATCH'} • {match.series_format} • GAME {match.game_number}
                        </span>
                    </div>

                    <div className="relative z-10 my-auto grid grid-cols-[1fr_auto_1fr] items-center gap-[1.2cqw] py-[1.4cqw] text-center">
                        <div className="flex flex-col items-center gap-[0.6cqw]">
                            <TeamCrestBadge
                                src={logos.blue}
                                teamName={match.blue_team_name}
                                teamTag={match.blue_tag}
                                side="blue"
                                className="h-[6.4cqw] w-[6.4cqw] min-h-[56px] min-w-[56px] rounded-lg p-1.5"
                                textClassName="text-[clamp(20px,2.2cqw,40px)]"
                            />
                            <div className="text-[clamp(14px,1.5cqw,28px)] font-black uppercase leading-tight text-[#93C5FD]">
                                {match.blue_team_name}
                            </div>
                        </div>

                        <div className="flex flex-col items-center">
                            <div className="tabular flex items-center gap-[0.7cqw] rounded-lg border border-[#2DD4BF]/40 bg-[#0A2236] px-[1.4cqw] py-[0.55cqw] shadow-lg">
                                <span className="text-[clamp(24px,3cqw,56px)] font-black leading-none text-[#60A5FA]">
                                    {match.blue_series_score}
                                </span>
                                <span className="text-[clamp(14px,1.6cqw,30px)] font-bold text-[#64748B]">:</span>
                                <span className="text-[clamp(24px,3cqw,56px)] font-black leading-none text-[#F87171]">
                                    {match.red_series_score}
                                </span>
                            </div>
                            <span className="mt-[0.45cqw] text-[clamp(9px,0.75cqw,13px)] font-bold uppercase tracking-[0.2em] text-[#FBBF24]">
                                SKOR SEMENTARA
                            </span>
                        </div>

                        <div className="flex flex-col items-center gap-[0.6cqw]">
                            <TeamCrestBadge
                                src={logos.red}
                                teamName={match.red_team_name}
                                teamTag={match.red_tag}
                                side="red"
                                className="h-[6.4cqw] w-[6.4cqw] min-h-[56px] min-w-[56px] rounded-lg p-1.5"
                                textClassName="text-[clamp(20px,2.2cqw,40px)]"
                            />
                            <div className="text-[clamp(14px,1.5cqw,28px)] font-black uppercase leading-tight text-[#FCA5A5]">
                                {match.red_team_name}
                            </div>
                        </div>
                    </div>

                    <div className="relative z-10 border-t border-white/10 pt-[0.65cqw] text-center text-[clamp(10px,0.85cqw,16px)] font-bold uppercase tracking-[0.18em] text-[#CBD5E1]">
                        {match.is_series_finished
                            ? 'PERTANDINGAN TELAH SELESAI'
                            : 'DRAFT PICK AKAN SEGERA DIMULAI'}
                    </div>
                </div>

                {/* Right: Match Schedule & Interim Results */}
                <div className="anim-analysis-slide-right flex flex-col gap-[0.65cqw] rounded-lg border border-[#2DD4BF]/35 bg-[#061826]/90 p-[1.4cqw] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/10 pb-[0.5cqw]">
                        <span className="text-[clamp(11px,1.05cqw,20px)] font-black uppercase tracking-wider text-[#5EEAD4]">
                            JADWAL &amp; HASIL SEMENTARA
                        </span>
                        <span className="text-[clamp(9px,0.75cqw,13px)] font-bold uppercase text-[#94A3B8]">
                            {schedule.length} MATCH
                        </span>
                    </div>

                    <div className="flex flex-col gap-[0.55cqw] overflow-hidden">
                        {schedule.slice(0, 6).map((item, idx) => {
                            const isLive = Boolean(item.is_active) && !item.is_finished;
                            const isDone = Boolean(item.is_finished) || item.status === 'finished';

                            return (
                                <div
                                    key={`sched-${item.id}-${idx}`}
                                    style={{ animationDelay: `${120 + idx * 75}ms` }}
                                    className={`anim-analysis-metric-row flex flex-col gap-[0.3cqw] rounded border px-[0.9cqw] py-[0.55cqw] ${
                                        isLive
                                            ? 'border-[#FBBF24]/75 bg-[#FBBF24]/10 shadow-[0_0_16px_rgba(251,191,36,0.18)]'
                                            : 'border-white/10 bg-[#0A2236]/75'
                                    }`}
                                >
                                    <div className="flex items-center justify-between text-[clamp(8px,0.68cqw,12px)] font-extrabold uppercase tracking-wider">
                                        <span className="text-[#94A3B8]">
                                            {item.label} • {item.series_format}
                                        </span>
                                        <span
                                            className={
                                                isLive
                                                    ? 'text-[#FBBF24]'
                                                    : isDone
                                                      ? 'text-[#4ADE80]'
                                                      : 'text-[#38BDF8]'
                                            }
                                        >
                                            {isLive ? '● SEDANG BERLANGSUNG' : isDone ? 'SELESAI' : 'BERIKUTNYA'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-[0.6cqw]">
                                        <div className="flex min-w-0 items-center gap-[0.45cqw]">
                                            <TeamCrestBadge
                                                src={item.blue_logo_url}
                                                teamName={item.blue_team_name}
                                                teamTag={item.blue_tag}
                                                side="blue"
                                                className="h-[1.8cqw] w-[1.8cqw] min-h-[18px] min-w-[18px]"
                                                textClassName="text-[clamp(8px,0.7cqw,12px)]"
                                            />
                                            <span className="truncate text-[clamp(10px,0.92cqw,17px)] font-extrabold text-[#93C5FD]">
                                                {item.blue_team_name}
                                            </span>
                                        </div>

                                        <span className="tabular rounded bg-[#040B18] px-2 py-[1px] text-[clamp(11px,1cqw,18px)] font-black text-white">
                                            {item.blue_series_score} - {item.red_series_score}
                                        </span>

                                        <div className="flex min-w-0 items-center justify-end gap-[0.45cqw]">
                                            <span className="truncate text-[clamp(10px,0.92cqw,17px)] font-extrabold text-[#FCA5A5]">
                                                {item.red_team_name}
                                            </span>
                                            <TeamCrestBadge
                                                src={item.red_logo_url}
                                                teamName={item.red_team_name}
                                                teamTag={item.red_tag}
                                                side="red"
                                                className="h-[1.8cqw] w-[1.8cqw] min-h-[18px] min-w-[18px]"
                                                textClassName="text-[clamp(8px,0.7cqw,12px)]"
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Bottom Ticker Strip */}
            <div className="anim-analysis-slide-up relative z-10 flex items-center justify-between border-t border-white/10 pt-[0.55cqw] text-[clamp(9px,0.75cqw,14px)] font-bold uppercase tracking-[0.15em] text-[#94A3B8]">
                <span>{match.tournament_name}</span>
                <span className="text-[#5EEAD4]">OFFICIAL TOURNAMENT BROADCAST</span>
            </div>
        </div>
    );
}
