import { getTeamMonogram } from '../lib/overlayHelpers';

export default function TeamCrestBadge({
    src,
    teamName,
    teamTag = null,
    className = 'h-[1.8cqw] w-[1.8cqw] min-h-[20px] min-w-[20px]',
    imgClassName = 'h-full w-full object-contain p-0.5',
    textClassName = 'text-[clamp(11px,1.05cqw,20px)]',
}) {
    if (src) {
        return (
            <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded bg-[#0A2236] ${className}`}>
                <img src={src} alt={teamName || 'Team'} className={imgClassName} />
            </div>
        );
    }

    const monogram = getTeamMonogram(teamName, teamTag);

    return (
        <span
            aria-label={teamName || monogram}
            className={`inline-flex shrink-0 items-center justify-center px-1 font-black uppercase leading-none tracking-wider text-[#F8FAFC] select-none ${textClassName}`}
        >
            {monogram}
        </span>
    );
}
