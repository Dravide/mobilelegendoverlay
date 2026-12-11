export default function LaneIcon({
    lane,
    className = 'h-[1.35cqw] w-[1.35cqw] min-h-[15px] min-w-[15px] shrink-0',
    color = '#EAB308',
}) {
    switch (lane) {
        case 'EXP':
            return (
                <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
                    <path
                        d="M19.5 4.2H11.5C6.8 4.2 3.8 7.2 3.8 11.7V13.8L6.6 11.8V11.5C6.6 8.8 8.5 7.2 11.5 7.2H19.5V4.2Z"
                        fill={color}
                    />
                    <path d="M8.6 10.6H19.5V13.4H8.6V10.6Z" fill={color} />
                    <path
                        d="M6.6 13.6L3.8 15.6C4.7 18.4 7.5 20 11.5 20H19.5V16.8H11.5C9.1 16.8 7.3 15.6 6.6 13.6Z"
                        fill={color}
                    />
                </svg>
            );
        case 'JGL':
            return (
                <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
                    <path
                        d="M10.4 4.2H18.4L19.6 7.8L18.1 9.6C19.8 11.1 20.5 13.5 19.6 16.1C18.7 18.5 16.4 19.9 13.4 20L15.1 17.1C16.2 16.3 16.6 14.9 16.1 13.6C15.5 12.1 13.9 11.4 12.2 11.8C10.8 12.1 9.7 13.2 9.4 14.7L11.8 15.5L9.4 17.5L11.6 19.8C8.3 20.1 5.4 18.7 4.2 16.2L7.3 14.9L4.7 13.3C5.1 11.4 6.1 9.7 7.6 8.5L5.5 7.4C6.8 5.6 8.5 4.5 10.4 4.2Z"
                        fill={color}
                    />
                </svg>
            );
        case 'MID':
            return (
                <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
                    <path d="M4 4H12.2L9.2 7H7V9.2L4 12.2V4Z" fill={color} fillOpacity="0.65" />
                    <path d="M16.2 4H20V7.8L7.8 20H4V16.2L16.2 4Z" fill={color} />
                    <path d="M20 20H11.8L14.8 17H17V14.8L20 11.8V20Z" fill={color} fillOpacity="0.65" />
                </svg>
            );
        case 'ROAM':
            return (
                <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
                    <path d="M4 4H9.4L7.2 7.2H7V11.2L4 14.8V4Z" fill={color} fillOpacity="0.65" />
                    <path
                        d="M11.6 4H20V7.2L10.6 16.8H16.6L14.6 20H4V16.8L13.4 7.2H9.6L11.6 4Z"
                        fill={color}
                    />
                    <path d="M20 20H14.6L16.8 16.8H17V12.8L20 9.2V20Z" fill={color} fillOpacity="0.65" />
                </svg>
            );
        case 'GOLD':
        default:
            return (
                <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
                    <path d="M10.6 2.5H13.4V5.6H10.6V2.5Z" fill={color} />
                    <path d="M10.6 18.4H13.4V21.5H10.6V18.4Z" fill={color} />
                    <path
                        d="M18.6 8.3L16.2 10.1C15.2 9.1 13.8 8.5 12.1 8.5C10.4 8.5 9.3 9.1 9.3 9.9C9.3 10.6 10.1 11 12.5 11.4C16.2 12 18.7 13.1 18.7 15.6C18.7 18.1 16.1 19.6 12.1 19.6C8.9 19.6 6.5 18.5 5.1 16.7L7.5 14.8C8.6 15.9 10.2 16.6 12.1 16.6C14 16.6 15.2 16 15.2 15.1C15.2 14.3 14.3 13.9 11.7 13.4C8.1 12.8 5.8 11.7 5.8 9.4C5.8 7 8.4 5.4 12.1 5.4C14.9 5.4 17.2 6.4 18.6 8.3Z"
                        fill={color}
                    />
                </svg>
            );
    }
}
