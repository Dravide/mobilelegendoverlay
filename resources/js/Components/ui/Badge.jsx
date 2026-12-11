export function Badge({ variant = 'default', className = '', children }) {
    const variantClasses = {
        default: 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]',
        live: 'border-[var(--emerald)]/45 bg-[var(--emerald)]/15 text-[var(--emerald)]',
        blue: 'border-[var(--blue)]/45 bg-[var(--blue-solid)]/15 text-[var(--blue)]',
        red: 'border-[var(--red)]/45 bg-[var(--red-solid)]/15 text-[var(--red)]',
        amber: 'border-[var(--gold)]/45 bg-[var(--gold-solid)]/15 text-[var(--gold)]',
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-snug ${variantClasses[variant] || variantClasses.default} ${className}`}
        >
            {children}
        </span>
    );
}
