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
                ? 'text-base xl:text-lg 2xl:text-xl'
                : 'text-2xl xl:text-3xl 2xl:text-4xl'
            : 'text-3xl xl:text-4xl 2xl:text-5xl';
    const valueOffsetClass = numericOnly ? (compact ? 'mt-0.5' : 'mt-auto') : 'mt-0.5';

    return (
        <div className={clsx(
            "rounded-2xl h-full flex items-center justify-between overflow-hidden border backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:brightness-110",
            compact ? "px-1.5 py-0.5 min-h-[40px] gap-1" : "px-2 py-1.5 min-h-[56px] gap-1.5",
            accentClass[accent],
            className
        )}>
            <div className={clsx("min-w-0 flex-1 h-full flex flex-col", compact && numericOnly ? "items-center justify-center text-center" : "")}>
                <p className={clsx("font-semibold text-[var(--text-secondary)]/95 tracking-wide uppercase leading-tight truncate", compact ? "text-[10px]" : "text-[12px]")}>{label}</p>
                <p className={clsx('kpi-value-glow max-w-full truncate tabular-nums font-black text-[var(--text-primary)] leading-none', compact && numericOnly ? "text-center" : "", valueOffsetClass, valueSize, valueClass)} title={value}>{value}</p>
                {subValue ? <p className={clsx("max-w-full truncate text-[var(--text-secondary)]/95 leading-tight", compact ? "text-[8px]" : "text-[12px]")} title={subValue}>{subValue}</p> : null}
            </div>
            {visual ? <div className="shrink-0">{visual}</div> : null}
        </div>
    );
}
