import { Calendar, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DateRangeValue {
    start: string;
    end: string;
}

interface DateRangeDropdownProps {
    value: DateRangeValue;
    onChange: (value: DateRangeValue) => void;
}

export function DateRangeDropdown({ value, onChange }: DateRangeDropdownProps) {
    const { t } = useTranslation();

    const applyLastThirtyDays = () => {
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);
        onChange({
            start: thirtyDaysAgo.toISOString().split('T')[0],
            end: today.toISOString().split('T')[0],
        });
    };

    return (
        <div className="relative group">
            <div className="flex items-center gap-2 bg-[var(--input-bg)]/30 border border-[var(--input-border)] rounded-xl px-3 py-1.5 cursor-pointer hover:border-purple-500/50 transition-all">
                <Calendar size={16} className="text-purple-500" />
                <span className="text-sm font-medium text-[var(--text-primary)] pr-2">
                    {value.start && value.end
                        ? `${new Date(value.start).toLocaleDateString('pt-BR')} - ${new Date(value.end).toLocaleDateString('pt-BR')}`
                        : t('multi_project_filter.select_period')}
                </span>
                <ChevronDown size={14} className="text-[var(--text-secondary)]" />
            </div>

            <div className="ui-dropdown-panel absolute top-full right-0 mt-2 w-80 p-4 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="space-y-3">
                    <div>
                        <label className="text-xs text-[var(--text-secondary)] mb-1 block">
                            {t('multi_project_filter.start_date')}
                        </label>
                        <input
                            type="date"
                            value={value.start}
                            onChange={(e) => onChange({ ...value, start: e.target.value })}
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-purple-500/50"
                        />
                    </div>
                    <div>
                        <label className="text-xs text-[var(--text-secondary)] mb-1 block">
                            {t('multi_project_filter.end_date')}
                        </label>
                        <input
                            type="date"
                            value={value.end}
                            onChange={(e) => onChange({ ...value, end: e.target.value })}
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-purple-500/50"
                        />
                    </div>
                    <div className="flex gap-2 pt-2">
                        <button
                            onClick={applyLastThirtyDays}
                            className="flex-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 border border-purple-500/20 transition-all"
                        >
                            {t('common.period_last_30_days')}
                        </button>
                        <button
                            onClick={() => onChange({ start: '', end: '' })}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--input-bg)] transition-all"
                        >
                            {t('multi_project_filter.clear')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
