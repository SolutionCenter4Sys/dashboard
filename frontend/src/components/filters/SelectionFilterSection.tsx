import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';

interface SelectionOption {
    id: string;
    label: string;
    subtitle?: string;
    dotColorClass?: string;
}

interface SelectionFilterSectionProps {
    title: string;
    accentClass: string;
    selectedCount: number;
    options: SelectionOption[];
    selectedIds: string[];
    onToggle: (id: string) => void;
    checkboxAccentClass: string;
    activePanelClass: string;
    inactivePanelClass?: string;
    columns?: 1 | 2;
    scrollable?: boolean;
}

export function SelectionFilterSection({
    title,
    accentClass,
    selectedCount,
    options,
    selectedIds,
    onToggle,
    checkboxAccentClass,
    activePanelClass,
    inactivePanelClass = 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10',
    columns = 2,
    scrollable = false,
}: SelectionFilterSectionProps) {
    const { t } = useTranslation();

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <span className={clsx('w-1 h-4 rounded-full', accentClass)} />
                    {title}
                </h3>
                <span className="text-xs text-[var(--text-secondary)] bg-white/5 px-2 py-1 rounded-lg">
                    {t('advanced_filters.selected_count', { count: selectedCount })}
                </span>
            </div>
            <div
                className={clsx(
                    columns === 2 ? 'grid grid-cols-2 gap-2' : 'space-y-2',
                    scrollable && 'max-h-64 overflow-y-auto pr-2 custom-scrollbar'
                )}
            >
                {options.map((option) => {
                    const selected = selectedIds.includes(option.id);
                    return (
                        <label
                            key={option.id}
                            className={clsx(
                                'flex items-start gap-2 p-3 rounded-xl border cursor-pointer transition-all group',
                                selected ? activePanelClass : inactivePanelClass
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => onToggle(option.id)}
                                className={clsx(
                                    'w-4 h-4 rounded border-2 border-white/20 bg-transparent transition-all cursor-pointer',
                                    checkboxAccentClass,
                                    columns === 1 && 'mt-0.5'
                                )}
                            />
                            {option.dotColorClass ? (
                                <div className={clsx('w-2 h-2 rounded-full mt-1', option.dotColorClass)} />
                            ) : null}
                            <div className="flex-1 min-w-0">
                                <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                                    {option.label}
                                </div>
                                {option.subtitle ? (
                                    <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                        {option.subtitle}
                                    </div>
                                ) : null}
                            </div>
                        </label>
                    );
                })}
            </div>
        </div>
    );
}
