export function Label({ htmlFor, className = '', children }) {
    return (
        <label htmlFor={htmlFor} className={`mb-1.5 block text-xs font-medium text-[var(--text)] ${className}`}>
            {children}
        </label>
    );
}

export function Input({ className = '', small = false, ...props }) {
    return (
        <input
            className={`w-full rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-muted)] ${
                small ? 'min-h-[32px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3 py-1.5 text-[13px]'
            } ${className}`}
            {...props}
        />
    );
}

export function Select({ className = '', small = false, children, ...props }) {
    return (
        <select
            className={`w-full rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] ${
                small ? 'min-h-[32px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3 py-1.5 text-[13px]'
            } ${className}`}
            {...props}
        >
            {children}
        </select>
    );
}
