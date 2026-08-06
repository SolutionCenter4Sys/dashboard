import { Smile, Meh, Frown } from 'lucide-react';
import { clsx } from 'clsx';
import type { HealthTone, StatusMeta } from './types';

const toneClass: Record<HealthTone, string> = {
    emerald: 'text-emerald-700 dark:text-emerald-300',
    red: 'text-rose-700 dark:text-rose-300',
    orange: 'text-orange-700 dark:text-orange-300',
    yellow: 'text-amber-700 dark:text-amber-300',
    green: 'text-green-700 dark:text-green-300',
    slate: 'text-slate-600 dark:text-slate-300',
};

const iconMap = {
    happy: Smile,
    serious: Meh,
    sad: Frown,
};

export function StatusBadge({ status }: { status: StatusMeta }) {
    const Icon = iconMap[status.icon];
    return (
        <span className={clsx('inline-flex items-center gap-1 text-[11px] font-bold', toneClass[status.tone])}>
            <Icon className="w-[13px] h-[13px]" strokeWidth={2.2} />
            <span>{status.label}</span>
        </span>
    );
}
