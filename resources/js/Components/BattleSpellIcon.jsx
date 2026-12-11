const VALID_SPELLS = new Set([
    'flicker',
    'retribution',
    'revitalize',
    'purify',
    'vengeance',
    'sprint',
    'petrify',
    'flameshot',
    'execute',
    'inspire',
    'aegis',
    'arrival',
]);

export default function BattleSpellIcon({
    spell,
    className = 'h-[2.8cqw] w-[2.8cqw] min-h-[28px] min-w-[28px] shrink-0',
}) {
    const normalized = String(spell || 'flicker').toLowerCase();
    const safeSpell = VALID_SPELLS.has(normalized) ? normalized : 'flicker';

    return (
        <div
            title={safeSpell}
            className={`overflow-hidden rounded-full border border-[#EAB308]/85 bg-[#060E1A] p-[1px] shadow-md ${className}`}
        >
            <img
                src={`/images/spells/${safeSpell}.png`}
                alt={safeSpell}
                className="h-full w-full rounded-full object-cover"
            />
        </div>
    );
}
