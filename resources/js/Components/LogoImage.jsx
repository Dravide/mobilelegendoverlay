export default function LogoImage({
    src,
    alt = 'Logo',
    placeholder = '[LOGO]',
    className = 'h-[1.9cqw] w-[1.9cqw] min-h-[20px] min-w-[20px]',
    imgClassName = 'h-full w-full object-contain',
    placeholderClassName = 'rounded border border-dashed border-[#64748B] bg-[#0A2236] px-1.5 py-0.5 text-[clamp(9px,0.75cqw,14px)] font-bold text-[#CBD5E1]',
}) {
    if (src) {
        return (
            <div className={`flex shrink-0 items-center justify-center overflow-hidden ${className}`}>
                <img src={src} alt={alt} className={imgClassName} />
            </div>
        );
    }

    return <span className={`shrink-0 ${placeholderClassName}`}>{placeholder}</span>;
}
