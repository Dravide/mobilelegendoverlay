export function Button({
    type = 'button',
    variant = 'default',
    size = 'md',
    className = '',
    children,
    ...props
}) {
    const variantClasses = {
        default: 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]',
        primary:
            'border-[var(--primary-bg)] bg-[var(--primary-bg)] text-[var(--primary-fg)] font-semibold hover:opacity-90',
        blue: 'border-[var(--blue-solid)] bg-[var(--blue-solid)] text-white font-semibold hover:brightness-110',
        red: 'border-[var(--red-solid)] bg-[var(--red-solid)] text-white font-semibold hover:brightness-110',
        ghost: 'border-transparent bg-transparent text-[var(--text)] hover:bg-[var(--surface-2)]',
        danger: 'border-[var(--red)]/50 bg-[var(--red-solid)]/15 text-[var(--red)] font-semibold hover:bg-[var(--red-solid)]/25',
    };

    const sizeClasses = {
        sm: 'min-h-[30px] px-2.5 text-xs gap-1.5',
        md: 'min-h-[36px] px-3.5 text-[13px] gap-2',
    };

    return (
        <button
            type={type}
            className={`inline-flex items-center justify-center whitespace-nowrap rounded-md border font-medium transition-colors ${sizeClasses[size] || sizeClasses.md} ${variantClasses[variant] || variantClasses.default} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
}
