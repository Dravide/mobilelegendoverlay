export function TabsList({ className = '', label, children }) {
    return (
        <div
            role="tablist"
            aria-label={label}
            className={`inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-1 ${className}`}
        >
            {children}
        </div>
    );
}

export function TabsTrigger({ active, onClick, className = '', children }) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onClick}
            className={`min-h-[30px] rounded-md border px-3 text-xs transition-colors ${
                active
                    ? 'border-[var(--border)] bg-[var(--surface)] font-semibold text-[var(--text)]'
                    : 'border-transparent bg-transparent font-medium text-[var(--text-muted)] hover:text-[var(--text)]'
            } ${className}`}
        >
            {children}
        </button>
    );
}
