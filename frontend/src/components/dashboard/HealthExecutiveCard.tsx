import { Smile, Meh, Frown } from 'lucide-react';
import { clsx } from 'clsx';
import type { HealthTone, StatusMeta } from './types';

const accentByTone: Record<HealthTone, string> = {
    emerald: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    green: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    yellow: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    orange: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    red: 'bg-[var(--card-bg)] border-[var(--card-border)]',
    slate: 'bg-[var(--card-bg)] border-[var(--card-border)]',
};

const iconClassByTone: Record<HealthTone, string> = {
    emerald: 'text-emerald-500',
    red: 'text-rose-500',
    orange: 'text-orange-500',
    yellow: 'text-amber-500',
    green: 'text-green-500',
    slate: 'text-slate-400',
};

const iconMap = {
    happy: Smile,
    serious: Meh,
    sad: Frown,
};

interface HealthExecutiveCardProps {
    label: string;
    icon: StatusMeta['icon'];
    status: string;
    tone: HealthTone;
    subValue?: string;
    className?: string;
    compact?: boolean;
}

export function HealthExecutiveCard({
    label,
    icon,
    status,
    tone,
    subValue,
    className,
    compact = false,
}: HealthExecutiveCardProps) {
    const StatusIcon = iconMap[icon];
    const showSubValue = Boolean(subValue);

    return (
        <div className={clsx(
            "rounded-2xl h-full border backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:brightness-110 flex flex-col",
            compact ? "px-2 py-1 min-h-[48px]" : "px-2 py-1.5 min-h-[56px]",
            accentByTone[tone],
            className
        )}>
            <p className={clsx("font-semibold text-[var(--text-secondary)]/95 tracking-wide uppercase leading-tight text-center w-full", compact ? "text-[10px] mb-0.5" : "text-[12px] mb-1")}>{label}</p>
            <div className="flex-1 flex flex-col items-center justify-center">
                <StatusIcon className={clsx(compact ? 'w-5 h-5' : 'w-28 h-28', iconClassByTone[tone])} strokeWidth={2.1} />
                {showSubValue && (
                    <p
                        className={clsx(
                            "kpi-value-glow font-black text-[var(--text-primary)] leading-none mt-1",
                            compact ? "text-xs" : "text-2xl xl:text-3xl"
                        )}
                        title={subValue}
                    >
                        {subValue}
                    </p>
                )}
                {!compact ? (
                    <p className="text-base xl:text-lg uppercase font-black text-[var(--text-primary)] truncate mt-1 tracking-wide" title={status}>
                        {status}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
