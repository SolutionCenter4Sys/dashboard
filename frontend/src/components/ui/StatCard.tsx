import type { ComponentType, SVGProps } from 'react';
import { twMerge } from 'tailwind-merge';

interface StatCardProps {
    label: string;
    value: string | number;
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    trend?: string;
    trendUp?: boolean;
    className?: string;
}

export function StatCard({ label, value, icon: Icon, trend, trendUp, className }: StatCardProps) {
    return (
        <div className={twMerge("glass-panel p-3 sm:p-4 rounded-2xl flex flex-col justify-between min-h-24 relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300", className)}>
            <div className="flex justify-between items-start gap-2 z-10">
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <p className="text-[var(--text-secondary)] text-[10px] sm:text-xs font-semibold leading-tight break-words">
                        {label}
                    </p>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight leading-none truncate">
                        {value}
                    </h3>
                </div>
                <div className="shrink-0 p-1 transition-all duration-300">
                    <Icon className="text-blue-500 w-4 h-4 sm:w-5 sm:h-5" />
                </div>
            </div>

            {trend && (
                <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold z-10">
                    <span className={twMerge("px-1.5 py-0.5 rounded-md font-semibold", trendUp ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400")}>
                        {trendUp ? "↑" : "↓"} {trend}
                    </span>
                    <span className="hidden sm:inline text-[var(--text-secondary)] opacity-70">vs prev</span>
                </div>
            )}
        </div>
    );
}
