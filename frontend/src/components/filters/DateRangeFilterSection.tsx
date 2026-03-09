import { useTranslation } from 'react-i18next';

interface DateRange {
    start: string;
    end: string;
}

interface DateRangeFilterSectionProps {
    value: DateRange;
    onChange: (value: DateRange) => void;
}

export function DateRangeFilterSection({ value, onChange }: DateRangeFilterSectionProps) {
    const { t } = useTranslation();

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <span className="w-1 h-4 bg-emerald-500 rounded-full" />
                    {t('advanced_filters.date_range')}
                </h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <label className="text-[10px] tracking-wide text-[var(--text-secondary)] font-semibold">
                        {t('quick_filter.from')}
                    </label>
                    <input
                        type="date"
                        value={value.start}
                        onChange={(e) => onChange({ ...value, start: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/50 focus:bg-white/10 transition-all"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] tracking-wide text-[var(--text-secondary)] font-semibold">
                        {t('quick_filter.to')}
                    </label>
                    <input
                        type="date"
                        value={value.end}
                        onChange={(e) => onChange({ ...value, end: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/50 focus:bg-white/10 transition-all"
                    />
                </div>
            </div>
        </div>
    );
}
