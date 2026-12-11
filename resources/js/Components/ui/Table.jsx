export function TableWrapper({ className = '', children }) {
    return <div className={`w-full overflow-x-auto ${className}`}>{children}</div>;
}

export function Table({ className = '', children }) {
    return <table className={`w-full border-collapse text-left text-[13px] ${className}`}>{children}</table>;
}

export function TableHead({ className = '', children }) {
    return (
        <th
            className={`whitespace-nowrap border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] ${className}`}
        >
            {children}
        </th>
    );
}

export function TableCell({ className = '', children }) {
    return (
        <td className={`border-b border-[var(--border-subtle)] px-3.5 py-2.5 align-middle ${className}`}>
            {children}
        </td>
    );
}
