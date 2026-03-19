import { clsx } from 'clsx';

const accentClass: Record<string, string> = {
    slate: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    sky: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    indigo: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    emerald: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    amber: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    rose: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    cyan: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    violet: 'bg-[var(--card-bg)] border-[var(--card-border)]',
};

interface ExecutiveKpiCardProps {
    label: string;
    value: string;
    subValue?: string;
    valueClass?: string;
    visual?: React.ReactNode;
    className?: string;
    accent?: 'slate' | 'sky' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'violet';
    emphasis?: 'default' | 'xl';
    numericOnly?: boolean;
    compact?: boolean;
}

export function ExecutiveKpiCard({
    label,
    value,
    subValue,
    valueClass,
    visual,
    className,
    accent = 'slate',
    emphasis = 'default',
    numericOnly = false,
    compact = false,
}: ExecutiveKpiCardProps) {
    const valueSize = emphasis === 'xl'
        ? 'text-4xl xl:text-5xl 2xl:text-6xl'
        : numericOnly
            ? compact
                ? 'text-2xl xl:text-3xl 2xl:text-3xl'
                : 'text-3xl xl:text-4xl 2xl:text-5xl'
            : 'text-3xl xl:text-4xl 2xl:text-5xl';
    const valueOffsetClass = numericOnly ? (compact ? 'mt-1' : 'mt-2') : 'mt-1';

    return (
        <div className={clsx(
            "rounded-2xl h-full flex items-center justify-between overflow-hidden border transition-all",
            "shadow-[0_4px_12px_rgba(2,6,23,0.16)] hover:shadow-[0_6px_14px_rgba(2,6,23,0.18)]",
            compact ? "px-3 py-3 min-h-[90px] gap-1.5" : "px-4 py-3 min-h-[98px] gap-2",
            accentClass[accent],
            className
        )}>
            <div className={clsx("min-w-0 flex-1 overflow-hidden h-full flex flex-col justify-center", compact && numericOnly ? "items-center text-center" : "")}>
                <p className={clsx(
                    "font-semibold text-[var(--text-secondary)] tracking-wide uppercase leading-snug w-full",
                    compact ? "text-[10px] line-clamp-2" : "text-[11px] line-clamp-2"
                )}>{label}</p>
                <p className={clsx(
                    'w-full truncate tabular-nums font-extrabold text-[var(--text-primary)] leading-none',
                    compact && numericOnly ? "text-center" : "",
                    valueOffsetClass, valueSize, valueClass
                )} title={value}>{value}</p>
                {subValue ? <p className={clsx("w-full truncate text-[var(--text-secondary)] leading-tight mt-1", compact ? "text-[9px]" : "text-[11px]")} title={subValue}>{subValue}</p> : null}
            </div>
            {visual ? <div className="shrink-0">{visual}</div> : null}
        </div>
    );
}
