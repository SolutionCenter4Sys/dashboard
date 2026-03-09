import { Trash2, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FilterDrawerFooterProps {
    selectedCount: number;
    onClear: () => void;
    onApply: () => void;
}

export function FilterDrawerFooter({ selectedCount, onClear, onApply }: FilterDrawerFooterProps) {
    const { t } = useTranslation();

    return (
        <div className="p-6 border-t border-[var(--sidebar-border)] space-y-3 shrink-0">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-3">
                <span>{t('advanced_filters.active_filters')}</span>
                <span className="font-bold text-[var(--text-primary)]">{selectedCount}</span>
            </div>
            <div className="flex gap-3">
                <button
                    onClick={onClear}
                    className="flex-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-4 py-3 rounded-xl transition-all border border-white/10 font-medium"
                >
                    <Trash2 size={16} />
                    {t('multi_project_filter.clear')}
                </button>
                <button
                    onClick={onApply}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 text-white px-4 py-3 rounded-xl transition-all shadow-lg shadow-orange-500/20 font-bold"
                >
                    <Filter size={16} />
                    {t('advanced_filters.apply_filters')}
                </button>
            </div>
        </div>
    );
}
