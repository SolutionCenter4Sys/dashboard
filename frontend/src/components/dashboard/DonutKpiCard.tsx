import { clsx } from 'clsx';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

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

interface DonutKpiCardProps {
    label: string;
    centerValue: string;
    data: Array<{ name: string; value: number; color: string }>;
    accent?: 'slate' | 'sky' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'violet';
    className?: string;
    compact?: boolean;
    featured?: boolean;
}

export function DonutKpiCard({
    label,
    centerValue,
    data,
    accent = 'slate',
    className,
    compact = false,
    featured = false,
}: DonutKpiCardProps) {
    const safeData = data.length > 0 ? data : [{ name: '-', value: 1, color: '#CBD5E1' }];
    const chartHeightClass = compact ? "h-[24px]" : featured ? "h-[176px]" : "h-[112px]";
    const innerRadius = compact ? 8 : featured ? 56 : 36;
    const outerRadius = compact ? 14 : featured ? 66 : 46;
    const centerValueClass = compact
        ? "text-xs w-[44px]"
        : featured
            ? "text-2xl xl:text-3xl w-[110px]"
            : "text-base xl:text-lg w-[72px]";

    return (
        <div className={clsx(
            "group relative rounded-2xl h-full border transition-all hover:-translate-y-0.5 hover:brightness-110 flex flex-col",
            compact ? "px-2 py-1 min-h-[48px]" : "px-2 py-1 min-h-[138px]",
            accentClass[accent],
            className
        )}>
            <p className={clsx("font-semibold text-[var(--text-secondary)]/95 tracking-wide uppercase leading-tight text-center line-clamp-2 shrink-0", compact ? "text-[10px] min-h-[12px]" : "text-[12px] min-h-[28px]")}>{label}</p>
            <div className={clsx("relative flex-1 min-h-0", chartHeightClass)}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={safeData} dataKey="value" nameKey="name" innerRadius={innerRadius} outerRadius={outerRadius} paddingAngle={2}>
                            {safeData.map((entry, idx) => (
                                <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className={clsx("kpi-value-glow text-center font-black text-[var(--text-primary)] leading-none break-all overflow-hidden", centerValueClass)}>{centerValue}</span>
                </div>
            </div>
            {!compact ? (
                <div className="grid grid-cols-1 gap-0.5">
                    {safeData.slice(0, 3).map((entry, idx) => (
                        <div key={`${entry.name}-${idx}`} className="flex items-center gap-1.5 text-[10px]">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="truncate text-[var(--text-secondary)]">{entry.name}</span>
                            <span className="ml-auto font-bold text-[var(--text-primary)]">{entry.value}</span>
                        </div>
                    ))}
                </div>
            ) : null}
            {featured ? (
                <div className="pointer-events-none absolute right-2 top-10 w-[180px] rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-1.5 shadow-lg opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
                    <p className="text-[10px] font-bold text-[var(--text-primary)] mb-1">Detalhes</p>
                    <div className="space-y-1">
                        {safeData.slice(0, 4).map((entry, idx) => (
                            <div key={`${entry.name}-hover-${idx}`} className="flex items-center gap-1.5 text-[10px]">
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                <span className="truncate text-[var(--text-secondary)]">{entry.name}</span>
                                <span className="ml-auto font-bold text-[var(--text-primary)]">{entry.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
