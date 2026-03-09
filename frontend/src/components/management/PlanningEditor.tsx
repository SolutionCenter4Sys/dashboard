import { Save, RefreshCw, AlertTriangle, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { DateInput } from '../ui/DateInput';
import type { TestSuite, DailyPlan } from '../../types';

interface PlanningEditorProps {
    isOpen: boolean;
    selectedSuiteId: string | null;
    formData: Partial<TestSuite>;
    distribution: DailyPlan[];
    showDistribution: boolean;
    isDistributionValid: boolean;
    distributionDiff: number;
    totalPlanned: number;
    onFormChange: (data: Partial<TestSuite>) => void;
    onDistributionChange: (plans: DailyPlan[]) => void;
    onRedistribute: () => void;
    onSave: () => void;
    onClose: () => void;
    onHideDistribution: () => void;
}

export function PlanningEditor({
    isOpen,
    selectedSuiteId,
    formData,
    distribution,
    showDistribution,
    isDistributionValid,
    distributionDiff,
    totalPlanned,
    onFormChange,
    onDistributionChange,
    onRedistribute,
    onSave,
    onClose,
    onHideDistribution,
}: PlanningEditorProps) {
    const { t } = useTranslation();

    if (!isOpen) return null;

    return (
        <div className="glass-panel p-8 rounded-2xl flex flex-col gap-8 shrink-0 border border-white/5">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">
                        {selectedSuiteId ? t('management_page.edit_suite_planning') : t('management_page.new_suite_planning')}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                        {t('management_page.fill_and_redistribute_before_save')}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onSave}
                        disabled={distribution.length > 0 && !isDistributionValid}
                        className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg ${
                            distribution.length > 0 && !isDistributionValid
                                ? 'bg-gray-500 cursor-not-allowed opacity-50'
                                : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
                        } text-white`}
                    >
                        <Save size={16} />
                        {t('management_page.save_plan')}
                    </button>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg border border-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors"
                        title={t('management_page.close_window')}
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Header Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                    <label className="text-sm text-[var(--text-secondary)]">{t('management_page.suite_title')}</label>
                    <input
                        type="text"
                        className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] rounded-lg px-4 py-2 mt-1 focus:border-blue-500/50 focus:outline-none"
                        value={formData.nome}
                        onChange={(e) => onFormChange({ ...formData, nome: e.target.value })}
                    />
                </div>
                <div>
                    <label className="text-sm text-[var(--text-secondary)]">{t('management_page.total_cts')}</label>
                    <input
                        type="number"
                        className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] rounded-lg px-4 py-2 mt-1 focus:border-blue-500/50 focus:outline-none"
                        value={formData.total_cts}
                        onChange={(e) => onFormChange({ ...formData, total_cts: parseInt(e.target.value) || 0 })}
                    />
                </div>
                <div className="flex items-end gap-2">
                    <button
                        onClick={onRedistribute}
                        className="flex-1 ui-btn-primary px-4 py-2 rounded-lg flex items-center justify-center gap-2 font-semibold"
                        title={(() => {
                            const totalExecuted = distribution.reduce((acc, p) => acc + (p.executado || 0), 0);
                            return totalExecuted > 0
                                ? `Redistribuir ${totalExecuted} CTs executados pelos dias úteis do período`
                                : `Redistribuir ${formData.total_cts} CTs planejados pelos dias úteis do período`;
                        })()}
                    >
                        <RefreshCw size={16} />
                        {t('management_page.auto_distribute')}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-1">
                    <DateInput
                        label={t('management_page.start_date')}
                        value={formData.data_inicio}
                        onChange={(e) => onFormChange({ ...formData, data_inicio: e.target.value })}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <DateInput
                        label={t('management_page.end_date')}
                        value={formData.data_fim}
                        onChange={(e) => onFormChange({ ...formData, data_fim: e.target.value })}
                    />
                </div>
            </div>

            {/* Distribution Grid */}
            {showDistribution && distribution.length > 0 && (
                <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
                    <div className="flex justify-between items-center">
                        <h4 className="font-medium flex items-center gap-2">
                            <span>{t('management_page.daily_dist')}</span>
                            <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-gray-400">
                                {distribution.length} dias
                            </span>
                        </h4>
                        <div className="flex items-center gap-3">
                            <div className={`text-xs font-semibold px-3 py-1.5 rounded-lg border ${
                                isDistributionValid
                                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                                    : 'text-rose-400 bg-rose-500/10 border-rose-500/30 animate-pulse'
                            }`}>
                                {(() => {
                                    const totalExecuted = distribution.reduce((acc, curr) => acc + (curr.executado || 0), 0);
                                    const expectedTotal = totalExecuted > 0 ? totalExecuted : (formData.total_cts || 0);
                                    const referenceLabel = totalExecuted > 0 ? 'Executados' : 'Planejados';
                                    return (
                                        <>
                                            Distribuído: <strong>{totalPlanned}</strong> / {expectedTotal} CTs {referenceLabel}
                                            {!isDistributionValid && (
                                                <span className="ml-2 font-bold">
                                                    ({distributionDiff > 0 ? '+' : ''}{distributionDiff})
                                                </span>
                                            )}
                                        </>
                                    );
                                })()}
                            </div>
                            <button
                                type="button"
                                onClick={onHideDistribution}
                                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                            >
                                {t('management_page.hide')}
                            </button>
                        </div>
                    </div>

                    {!isDistributionValid && (
                        <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 flex items-start gap-3">
                            <AlertTriangle size={18} className="text-rose-400 shrink-0 mt-0.5" />
                            <div className="flex-1">
                                <p className="text-xs text-rose-400 font-semibold mb-1">
                                    ⚠️ Total incompatível - Salvamento bloqueado
                                </p>
                                <p className="text-xs text-rose-300">
                                    {(() => {
                                        const totalExecuted = distribution.reduce((acc, curr) => acc + (curr.executado || 0), 0);
                                        const expectedTotal = totalExecuted > 0 ? totalExecuted : (formData.total_cts || 0);
                                        const referenceLabel = totalExecuted > 0 ? 'executados' : 'planejados';
                                        return `Ajuste os valores para que o total distribuído (${totalPlanned} CTs) seja igual ao total de CTs ${referenceLabel} (${expectedTotal} CTs). Diferença: ${distributionDiff > 0 ? '+' : ''}${distributionDiff} CTs`;
                                    })()}
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {distribution.map((plan, i) => {
                                const hasValue = plan.planejado > 0;
                                return (
                                    <div
                                        key={i}
                                        className={`flex flex-col gap-2 rounded-lg p-3 border transition-all ${
                                            hasValue
                                                ? 'bg-white/5 border-[var(--card-border)]'
                                                : 'bg-white/5 border-[var(--card-border)] opacity-60'
                                        }`}
                                    >
                                        <label className="text-[10px] text-[var(--text-secondary)] font-semibold">
                                            {plan.data ? format(parseISO(plan.data), 'dd/MM/yyyy') : `Dia ${i + 1}`}
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            className={`bg-[var(--input-bg)] border text-[var(--text-primary)] rounded-md p-2 text-center text-lg font-bold focus:outline-none transition-all ${
                                                !isDistributionValid && hasValue
                                                    ? 'border-amber-500/50 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'
                                                    : 'border-[var(--input-border)] focus:border-blue-500/50'
                                            }`}
                                            value={plan.planejado}
                                            onChange={(e) => {
                                                const val = Math.max(0, parseInt(e.target.value) || 0);
                                                const newDist = [...distribution];
                                                newDist[i] = { ...newDist[i], planejado: val };
                                                onDistributionChange(newDist);
                                            }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
