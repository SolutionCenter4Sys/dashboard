import { useState } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import { StandardFilterButton } from './ui/StandardFilterButton';
import { useTranslation } from 'react-i18next';

interface QuickFilterProps {
    onFilterChange: (filters: QuickFilterState) => void;
    availableStatuses?: { id: string; label: string; color: string }[];
    showDateFilter?: boolean;
    showStatusFilter?: boolean;
}

export interface QuickFilterState {
    statuses: string[];
    dateRange: { start: string; end: string };
    searchTerm: string;
}

export default function QuickFilter({
    onFilterChange,
    availableStatuses = [],
    showDateFilter = true,
    showStatusFilter = true
}: QuickFilterProps) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [filters, setFilters] = useState<QuickFilterState>({
        statuses: [],
        dateRange: { start: '', end: '' },
        searchTerm: ''
    });

    const handleStatusToggle = (statusId: string) => {
        const newStatuses = filters.statuses.includes(statusId)
            ? filters.statuses.filter(s => s !== statusId)
            : [...filters.statuses, statusId];

        const newFilters = { ...filters, statuses: newStatuses };
        setFilters(newFilters);
        onFilterChange(newFilters);
    };

    const handleDateChange = (field: 'start' | 'end', value: string) => {
        const newFilters = {
            ...filters,
            dateRange: { ...filters.dateRange, [field]: value }
        };
        setFilters(newFilters);
        onFilterChange(newFilters);
    };

    const clearFilters = () => {
        const emptyFilters = {
            statuses: [],
            dateRange: { start: '', end: '' },
            searchTerm: ''
        };
        setFilters(emptyFilters);
        onFilterChange(emptyFilters);
    };

    const activeCount = filters.statuses.length + (filters.dateRange.start ? 1 : 0);

    return (
        <div className="relative">
            <StandardFilterButton
                onClick={() => setIsOpen(!isOpen)}
                activeCount={activeCount}
                label={t('quick_filter.button')}
            />

            {isOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Dropdown */}
                    <div className="absolute right-0 mt-2 w-80 bg-[var(--sidebar-bg)] border border-[var(--sidebar-border)] rounded-xl shadow-2xl z-50 p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 backdrop-blur-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-[var(--text-primary)]">{t('quick_filter.title')}</h3>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Status Filter */}
                        {showStatusFilter && availableStatuses.length > 0 && (
                            <div className="space-y-2">
                                <label className="text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                                    Status
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {availableStatuses.map(status => (
                                        <label
                                            key={status.id}
                                            className={clsx(
                                                "flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all text-xs",
                                                filters.statuses.includes(status.id)
                                                    ? "bg-blue-500/20 border-blue-500/50"
                                                    : "bg-white/5 border-white/10 hover:bg-white/10"
                                            )}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={filters.statuses.includes(status.id)}
                                                onChange={() => handleStatusToggle(status.id)}
                                                className="w-3 h-3 rounded"
                                            />
                                            <div className={`w-2 h-2 rounded-full ${status.color}`}></div>
                                            <span className="text-[var(--text-primary)] font-medium truncate flex-1">
                                                {status.label}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Date Range Filter */}
                        {showDateFilter && (
                            <div className="space-y-2">
                                <label className="text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                                    {t('quick_filter.period')}
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-[10px] text-[var(--text-secondary)] mb-1 block">
                                            {t('quick_filter.from')}
                                        </label>
                                        <input
                                            type="date"
                                            value={filters.dateRange.start}
                                            onChange={(e) => handleDateChange('start', e.target.value)}
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500/50"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-[var(--text-secondary)] mb-1 block">
                                            {t('quick_filter.to')}
                                        </label>
                                        <input
                                            type="date"
                                            value={filters.dateRange.end}
                                            onChange={(e) => handleDateChange('end', e.target.value)}
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500/50"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Clear Button */}
                        {activeCount > 0 && (
                            <button
                                onClick={clearFilters}
                                className="w-full py-2 bg-white/5 hover:bg-white/10 text-[var(--text-secondary)] text-xs font-medium rounded-lg transition-all border border-white/10"
                            >
                                {t('quick_filter.clear_filters')}
                            </button>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
