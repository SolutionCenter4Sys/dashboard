import { X, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FilterDrawerHeaderProps {
    onClose: () => void;
}

export function FilterDrawerHeader({ onClose }: FilterDrawerHeaderProps) {
    const { t } = useTranslation();

    return (
        <div className="flex items-center justify-between p-6 border-b border-[var(--sidebar-border)] shrink-0">
            <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-orange-500 to-pink-600 shadow-lg shadow-orange-500/20">
                    <Filter size={20} className="text-white" />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                        {t('advanced_filters.title')}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                        {t('advanced_filters.subtitle')}
                    </p>
                </div>
            </div>
            <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-white/5 transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
                <X size={20} />
            </button>
        </div>
    );
}
