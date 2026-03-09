import { Filter } from 'lucide-react';
import { clsx } from 'clsx';

interface StandardFilterButtonProps {
    onClick: () => void;
    activeCount?: number;
    label?: string;
    className?: string;
}

export function StandardFilterButton({
    onClick,
    activeCount = 0,
    label = 'Filtros',
    className = '',
}: StandardFilterButtonProps) {
    return (
        <button
            onClick={onClick}
            className={clsx(
                'relative inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all border',
                activeCount > 0
                    ? 'bg-blue-500/15 text-blue-400 border-blue-500/40'
                    : 'bg-white/5 text-[var(--text-secondary)] border-white/10 hover:bg-white/10 hover:text-[var(--text-primary)]',
                className
            )}
        >
            <Filter size={16} />
            <span>{label}</span>
            {activeCount > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-blue-500 text-white text-[10px] rounded-full flex items-center justify-center">
                    {activeCount}
                </span>
            ) : null}
        </button>
    );
}
