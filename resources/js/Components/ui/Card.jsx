export function Card({ className = '', children }) {
    return (
        <section className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] ${className}`}>
            {children}
        </section>
    );
}

export function CardHeader({ className = '', children }) {
    return (
        <div
            className={`flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4 ${className}`}
        >
            {children}
        </div>
    );
}

export function CardTitle({ className = '', children }) {
    return <h2 className={`m-0 text-[15px] font-semibold tracking-tight text-[var(--text)] ${className}`}>{children}</h2>;
}

export function CardDescription({ className = '', children }) {
    return <p className={`m-0 mt-0.5 text-[13px] text-[var(--text-muted)] ${className}`}>{children}</p>;
}

export function CardContent({ className = '', children }) {
    return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}
