import { useState, useMemo, useEffect } from 'react';
import {
    Save,
    AlertTriangle,
    Calendar,
    Check,
    Pencil,
    FileText,
    AlertCircle,
    Target,
    Frown,
    Bug as BugIcon,
    Trash2,
    X,
    ChevronDown,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useData } from '../contexts/DataContext';
import { format, isToday } from 'date-fns';
import { useTranslation } from 'react-i18next';
import type { DailyPlan } from '../types';
import { exportToPDF } from '../services/ExportService';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { PaginationBar } from '../components/ui/PaginationBar';
import { useNotifications } from '../contexts/NotificationContext';
import { toast } from 'sonner';
import { QuickBugModal } from '../components/execution/QuickBugModal';
import { PopupInputField } from '../components/ui/PopupInputField';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { generateUUID } from '../utils/generateUUID';

interface ExecutionProps {
    onOpenBugsTab?: () => void;
}

export default function Execution({ onOpenBugsTab = () => {} }: ExecutionProps) {
    const { t } = useTranslation();
    const {
        suites,
        dailyPlans,
        saveDailyPlans,
        deleteSuite,
        activeDate,
        setActiveDate,
        activeProjectId,
        projects
    } = useData();
    const { addNotification } = useNotifications();

    const [selectedSuiteId, setSelectedSuiteId] = useState<string>('');
    const [plan, setPlan] = useState<DailyPlan | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showQuickBugModal, setShowQuickBugModal] = useState(false);
    const [confirmDeleteSuiteId, setConfirmDeleteSuiteId] = useState<string | null>(null);
    const [todayOpen, setTodayOpen] = useState(true);
    const [allSuitesOpen, setAllSuitesOpen] = useState(true);

    const [todayLimit, setTodayLimit] = useState(6);
    const [todayPage, setTodayPage] = useState(1);
    const [otherLimit, setOtherLimit] = useState(10);
    const [otherPage, setOtherPage] = useState(1);

    // Active project and client info
    const activeProject = projects.find(p => p.id === activeProjectId);

    // Filter suites by project — apenas suítes publicadas aparecem na execução
    const projectSuites = useMemo(() => {
        let filtered = suites;

        if (activeProjectId) {
            filtered = filtered.filter(suite => suite.projeto_id === activeProjectId);
        }

        // Apenas suítes com planejamento publicado estão prontas para execução
        filtered = filtered.filter(suite => (suite.status_publicacao ?? 'draft') === 'published');

        if (searchTerm) {
            filtered = filtered.filter(suite => suite.nome.toLowerCase().includes(searchTerm.toLowerCase()));
        }

        return filtered;
    }, [suites, activeProjectId, searchTerm]);

    // Separate Today's Suites (suites with plan for today) from Others
    const { todaysSuites, otherSuites } = useMemo(() => {
        const today = projectSuites.map(suite => {
            const plan = dailyPlans.find(p => p.suite_id === suite.id && p.data === activeDate);
            const executed = plan?.executado || 0;
            const planned = plan?.planejado || 0;
            const progress = planned > 0 ? Math.round((executed / planned) * 100) : 0;
            const hasPlannedToday = planned > 0;

            return {
                ...suite,
                plan,
                executed,
                planned,
                progress,
                hasPlannedToday
            };
        });

        return {
            todaysSuites: today.filter(s => s.hasPlannedToday),
            otherSuites: today.filter(s => !s.hasPlannedToday)
        };
    }, [projectSuites, dailyPlans, activeDate]);

    const suiteTotals = useMemo(() => {
        return projectSuites.reduce((acc, suite) => {
            const plans = dailyPlans.filter((p) => p.suite_id === suite.id);
            acc[suite.id] = {
                planned: plans.reduce((sum, p) => sum + (p.planejado || 0), 0),
                executed: plans.reduce((sum, p) => sum + (p.executado || 0), 0),
                passed: plans.reduce((sum, p) => sum + (p.passado || 0), 0),
                na: plans.reduce((sum, p) => sum + (p.na || 0), 0),
                canceled: plans.reduce((sum, p) => sum + (p.cancelado || 0), 0),
                failed: plans.reduce((sum, p) => sum + (p.falha || 0), 0),
                blocked: plans.reduce((sum, p) => sum + (p.bloqueado || 0), 0),
                inExec: plans.reduce((sum, p) => sum + (p.em_execucao || 0), 0),
                released: plans.reduce((sum, p) => sum + (p.liberado || 0), 0),
                notReleased: plans.reduce((sum, p) => sum + (p.nao_liberado || 0), 0),
            };
            return acc;
        }, {} as Record<string, {
            planned: number;
            executed: number;
            passed: number;
            na: number;
            canceled: number;
            failed: number;
            blocked: number;
            inExec: number;
            released: number;
            notReleased: number;
        }>);
    }, [projectSuites, dailyPlans]);

    // Load Plan for Selected Suite and Active Date
    useEffect(() => {
        if (!selectedSuiteId) {
            setPlan(null);
            return;
        }

        const existingPlan = dailyPlans.find(p => p.suite_id === selectedSuiteId && p.data === activeDate);

        if (existingPlan) {
            const looksAutoInitialized =
                (existingPlan.executado || 0) === (existingPlan.planejado || 0) &&
                (existingPlan.na || 0) === (existingPlan.planejado || 0) &&
                (existingPlan.passado || 0) === 0 &&
                (existingPlan.falha || 0) === 0 &&
                (existingPlan.bloqueado || 0) === 0 &&
                (existingPlan.cancelado || 0) === 0 &&
                (existingPlan.em_execucao || 0) === 0 &&
                (existingPlan.liberado || 0) === 0 &&
                (existingPlan.nao_liberado || 0) === 0;

            // If the plan was auto-initialized, open the execution editor with empty fields.
            setPlan(looksAutoInitialized ? {
                ...existingPlan,
                executado: 0,
                passado: 0,
                falha: 0,
                bloqueado: 0,
                na: 0,
                cancelado: 0,
                em_execucao: 0,
                liberado: 0,
                nao_liberado: 0,
            } : { ...existingPlan });
        } else {
            // Create new plan
            setPlan({
                id: generateUUID(),
                suite_id: selectedSuiteId,
                data: activeDate,
                planejado: 0, // Will be populated when Management saves the plan
                executado: 0,
                passado: 0,
                falha: 0,
                bloqueado: 0,
                na: 0,
                cancelado: 0,
                em_execucao: 0,
                liberado: 0,
                nao_liberado: 0
            });
        }
    }, [selectedSuiteId, activeDate, dailyPlans, projectSuites]);

    // Validation Rules
    const canSave = Boolean(plan);

    // Check for Critical Status (Falha or Bloqueado)
    const hasCriticalIssues = plan ? (plan.falha > 0 || plan.bloqueado > 0) : false;

    // Performance Percentage for Circle
    // RN-EXE-01: soma do breakdown do dia deve igualar o planejado do dia
    // (Passado+Falha+Bloqueado+N/A+Cancelado+Em Execução). Liberado/Não Liberado = estoque.
    const { isDistributionValid, statusBreakdownSum } = useMemo(() => {
        if (!plan) return { isDistributionValid: true, statusBreakdownSum: 0 };

        const statusBreakdownSum =
            (plan.passado || 0) +
            (plan.falha || 0) +
            (plan.bloqueado || 0) +
            (plan.na || 0) +
            (plan.cancelado || 0) +
            (plan.em_execucao || 0);

        const planned = plan.planejado || 0;
        const isValid = planned === 0 ? statusBreakdownSum === 0 : statusBreakdownSum === planned;
        return { isDistributionValid: isValid, statusBreakdownSum };
    }, [plan]);

    // Get Suite Health Icon
    const getSuiteHealthIcon = (suite: typeof todaysSuites[0]) => {
        if (!suite.plan) return null;
        
        const hasFails = (suite.plan.falha || 0) > 0;
        const hasBlocked = (suite.plan.bloqueado || 0) > 0;

        if (hasFails || hasBlocked) {
            return (
                <div className="flex items-center gap-1 text-rose-500">
                    <Frown size={18} className="animate-pulse" />
                    <Target size={18} className="text-rose-600" />
                </div>
            );
        }

        return null;
    };

    // Trigger notification when Falha or Bloqueado is updated
    useEffect(() => {
        if (!plan || !selectedSuiteId) return;

        const hasNewIssues = (plan.falha || 0) > 0 || (plan.bloqueado || 0) > 0;
        
        if (hasNewIssues) {
            const suite = projectSuites.find(s => s.id === selectedSuiteId);
            if (!suite) return;
            void addNotification({
                dedupeKey: `EXEC_ISSUE:${selectedSuiteId}:${activeDate}`,
                projectId: activeProjectId || suite.projeto_id,
                type: 'SISTEMA',
                severity: plan.falha > 0 || plan.bloqueado > 0 ? 'HIGH' : 'MEDIUM',
                title: t('execution_page.notification_execution_issue_title'),
                message: t('execution_page.notification_execution_issue_message', {
                    suite: suite.nome,
                    failed: plan.falha || 0,
                    blocked: plan.bloqueado || 0,
                }),
                sourceTab: 'execution',
                metadata: {
                    suiteId: selectedSuiteId,
                    date: activeDate,
                    failed: plan.falha || 0,
                    blocked: plan.bloqueado || 0,
                },
            });
        }
    }, [plan?.falha, plan?.bloqueado, selectedSuiteId, activeDate, addNotification, activeProjectId, projectSuites, t]);

    const handleSave = async () => {
        if (!plan || !canSave) return;
        if (!isDistributionValid) {
            toast.error(
                `Breakdown do dia (${statusBreakdownSum}) deve igualar o planejado (${plan.planejado || 0}).`
            );
            return;
        }
        setIsSaving(true);
        try {
            // Compatibilidade com constraint do banco: executado = breakdown + estoque
            const stock = (plan.liberado || 0) + (plan.nao_liberado || 0);
            const planToSave = {
                ...plan,
                executado: statusBreakdownSum + stock,
            };
            await saveDailyPlans([planToSave]);
            const selectedSuite = projectSuites.find((s) => s.id === selectedSuiteId);
            if (selectedSuite && activeProjectId && (plan.executado || 0) < (plan.planejado || 0)) {
                await addNotification({
                    dedupeKey: `EXEC_DELAY:${selectedSuiteId}:${activeDate}`,
                    projectId: activeProjectId,
                    type: 'ATRASO',
                    severity: 'MEDIUM',
                    title: t('execution_page.notification_below_plan_title'),
                    message: t('execution_page.notification_below_plan_message', {
                        suite: selectedSuite.nome,
                        executed: plan.executado || 0,
                        planned: plan.planejado || 0,
                    }),
                    sourceTab: 'execution',
                    metadata: {
                        suiteId: selectedSuiteId,
                        date: activeDate,
                        planned: plan.planejado || 0,
                        executed: plan.executado || 0,
                    },
                });
            }
            
            // Update Suite Status if Critical Issues detected
            if (hasCriticalIssues) {
                const suite = projectSuites.find(s => s.id === selectedSuiteId);
                if (suite) {
                    // Don't change status manually if there are errors - just log it
                    console.warn(`⚠️ Suite "${suite.nome}" has critical issues: ${plan.falha} failures, ${plan.bloqueado} blocked`);
                }
            }

            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 2000);

            if ((plan.falha || 0) > 0 && onOpenBugsTab) {
                const suiteName = projectSuites.find((s) => s.id === selectedSuiteId)?.nome || '';
                sessionStorage.setItem(
                    'pending-bug-draft',
                    JSON.stringify({
                        suiteId: selectedSuiteId,
                        suiteName,
                        projectId: activeProjectId,
                    })
                );
                onOpenBugsTab();
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteSuite = async (suiteId: string) => {
        const suite = projectSuites.find((s) => s.id === suiteId);
        if (!suite) return;
        setConfirmDeleteSuiteId(suiteId);
    };

    const doDeleteSuite = async () => {
        if (!confirmDeleteSuiteId) return;
        const suiteId = confirmDeleteSuiteId;
        setConfirmDeleteSuiteId(null);
        await deleteSuite(suiteId);
        if (selectedSuiteId === suiteId) {
            setSelectedSuiteId('');
            setPlan(null);
        }
    };

    type DailyPlanNumericField =
        | 'passado'
        | 'falha'
        | 'bloqueado'
        | 'na'
        | 'cancelado'
        | 'em_execucao'
        | 'liberado'
        | 'nao_liberado';

    const StatusInput = ({ label, field }: { label: string, field: DailyPlanNumericField }) => {
        const isCritical = field === 'falha' || field === 'bloqueado';
        const value = plan?.[field] || 0;

        return (
            <div className={clsx(
                "flex flex-col gap-2 group p-4 rounded-xl border-2 transition-all shadow-sm",
                isCritical && value > 0 
                    ? "border-orange-400 bg-orange-50 dark:bg-orange-500/5 ring-2 ring-orange-500/20" 
                    : "border-[var(--card-border)] bg-white dark:bg-white/5 hover:border-blue-300 dark:hover:border-white/10"
            )}>
                <label className={clsx(
                    "text-[10px] font-bold tracking-wide uppercase group-focus-within:text-[var(--text-primary)] transition-colors",
                    isCritical && value > 0 ? "text-orange-600 dark:text-orange-400" : "text-[var(--text-secondary)]"
                )}>
                    {label}
                    {isCritical && value > 0 && (
                        <span className="ml-1">
                            <AlertCircle size={10} className="inline animate-pulse" />
                        </span>
                    )}
                </label>
                <PopupInputField
                    label={label}
                    type="number"
                    min={0}
                    value={value}
                    onChange={(raw) => setPlan(prev => prev ? ({
                        ...prev,
                        [field]: parseInt(raw) || 0
                    }) : null)}
                />
            </div>
        );
    };

    // Dados paginados
    const todayTotalPages = Math.max(1, Math.ceil(todaysSuites.length / todayLimit));
    const pagedTodaySuites = todaysSuites.slice((todayPage - 1) * todayLimit, todayPage * todayLimit);

    const otherTotalPages = Math.max(1, Math.ceil(otherSuites.length / otherLimit));
    const pagedOtherSuites = otherSuites.slice((otherPage - 1) * otherLimit, otherPage * otherLimit);

    return (
        <div id="execution-content" className="ui-page ui-flat-shell animate-fade-in">

            {/* Header with Date Selector and actions */}
            <div className="ui-page-header">
                    <div className="min-w-0">
                        <h1 className="ui-page-title">{t('execution_page.execution_menu')}</h1>
                        <p className="ui-page-subtitle">
                            {t('execution_page.manage_daily_executions')}
                        </p>
                    </div>

                    <div className="ui-toolbar">
                        <StandardSearchInput
                            value={searchTerm}
                            onChange={setSearchTerm}
                            placeholder={t('execution_page.search_suite_placeholder')}
                            className="w-[280px] shrink-0"
                        />

                        {/* Report Button Stub */}
                        <button
                            onClick={() => {
                                const filename = `Execucao-${activeProject?.nome_projeto || 'Projeto'}-${activeDate}.pdf`;
                                exportToPDF('execution-content', filename);
                            }}
                            className="shrink-0 ui-btn-secondary px-4 py-2 rounded-lg inline-flex items-center gap-2 text-sm font-semibold"
                        >
                            <FileText size={18} />
                            <span>{t('execution_page.daily_report')}</span>
                        </button>

                        {/* Date Picker */}
                        <label className="relative group shrink-0 flex items-center gap-2 bg-[var(--input-bg)] border border-[var(--input-border)] hover:border-orange-500/50 rounded-lg px-3 py-2 cursor-pointer transition-colors min-w-[200px]">
                            <Calendar size={16} className="text-[var(--text-secondary)] group-hover:text-orange-400 transition-colors shrink-0" />
                            <span className="text-xs text-[var(--text-secondary)] font-medium shrink-0">Data:</span>
                            <input
                                type="date"
                                value={activeDate}
                                onChange={(e) => setActiveDate(e.target.value)}
                                className="flex-1 bg-transparent text-[var(--text-primary)] text-sm font-semibold focus:outline-none cursor-pointer min-w-0"
                            />
                        </label>
                    </div>
            </div>

            {/* TODAY'S SUITES - HIGHLIGHTED SECTION */}
            {todaysSuites.length > 0 && (
                    <div className="ui-card overflow-hidden p-0">
                        <button
                            type="button"
                            onClick={() => setTodayOpen(o => !o)}
                            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                        >
                            <div>
                                <span className="text-base font-bold text-[var(--text-primary)]">
                                    {t('execution_page.planned_executions_today')}
                                </span>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                    {isToday(new Date(activeDate)) ? t('execution_page.current_date') : format(new Date(activeDate), 'dd/MM/yyyy')} · {todaysSuites.length} suíte{todaysSuites.length > 1 ? 's' : ''}
                                </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                                <span className="text-xs font-bold text-[var(--brand-accent)] bg-[var(--brand-accent)]/10 border border-[var(--brand-accent)]/20 px-3 py-1 rounded-full">
                                    {t('execution_page.priority')}
                                </span>
                                <ChevronDown size={18} className={`text-[var(--text-secondary)] transition-transform duration-200 ${todayOpen ? 'rotate-180' : ''}`} />
                            </div>
                        </button>
                        {todayOpen && (
                        <div className="border-t border-[var(--card-border)] p-5 flex flex-col gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {pagedTodaySuites.map((suite) => (
                                <div
                                    key={suite.id}
                                    className={clsx(
                                        "relative group cursor-pointer transition-all duration-300",
                                        "bg-white/5 hover:bg-white/10 rounded-2xl p-4 border-2",
                                        selectedSuiteId === suite.id 
                                            ? "border-blue-500 ring-4 ring-blue-500/20 bg-blue-500/10" 
                                            : "border-white/10 hover:border-blue-500/50"
                                    )}
                                    onClick={() => setSelectedSuiteId(suite.id)}
                                >
                                    {/* Health Icon Badge */}
                                    {getSuiteHealthIcon(suite) && (
                                        <div className="absolute top-2 right-2">
                                            {getSuiteHealthIcon(suite)}
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-3">
                                        <div>
                                            <h4 className="font-bold text-[var(--text-primary)] mb-1 pr-12">
                                                {suite.nome}
                                            </h4>
                                            <div className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)]">
                                                <span className={clsx(
                                                    "w-2 h-2 rounded-full",
                                                    suite.status === 'Em Progresso' ? 'bg-blue-500' : 'bg-gray-500'
                                                )} />
                                                {suite.status}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[var(--text-secondary)]">{t('execution_page.goal')}:</span>
                                            <span className="font-bold text-[var(--text-primary)]">{suite.planned} CTs</span>
                                        </div>

                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[var(--text-secondary)]">{t('execution_page.executed')}:</span>
                                            <span className={clsx(
                                                "font-bold",
                                                suite.executed >= suite.planned ? "text-emerald-400" : "text-amber-400"
                                            )}>
                                                {suite.executed} CTs ({suite.progress}%)
                                            </span>
                                        </div>

                                        <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                                            <div
                                                className={clsx(
                                                    "h-full rounded-full transition-all duration-500",
                                                    suite.progress >= 100 ? "bg-emerald-500" : "bg-blue-500"
                                                )}
                                                style={{ width: `${Math.min(suite.progress, 100)}%` }}
                                            />
                                        </div>

                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedSuiteId(suite.id);
                                            }}
                                            className={clsx(
                                                "w-full mt-2 px-4 py-2 rounded-xl font-semibold text-xs tracking-wide transition-all",
                                                selectedSuiteId === suite.id
                                                    ? "bg-blue-500 text-white shadow-lg shadow-blue-500/30"
                                                    : "bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white"
                                            )}
                                        >
                                            <Pencil size={14} className="inline mr-2" />
                                            {selectedSuiteId === suite.id ? t('execution_page.editing') : t('execution_page.edit_execution')}
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                void handleDeleteSuite(suite.id);
                                            }}
                                            className="w-full mt-2 px-4 py-2 rounded-xl font-semibold text-xs tracking-wide transition-all bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white"
                                        >
                                            <Trash2 size={14} className="inline mr-2" />
                                            {t('execution_page.delete_suite')}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <PaginationBar
                            currentPage={todayPage}
                            totalPages={todayTotalPages}
                            totalItems={todaysSuites.length}
                            pageSize={todayLimit}
                            pageSizeOptions={[6, 12, 24]}
                            onPageChange={setTodayPage}
                            onPageSizeChange={setTodayLimit}
                            itemLabel="suíte"
                            className="px-0 border-t-0 pt-2 border-t border-[var(--card-border)]"
                        />
                        </div>
                        )}
                    </div>
                )}

            {/* Other Suites List View */}
            {otherSuites.length > 0 && (
                    <div className="ui-card overflow-hidden p-0">
                        <button
                            type="button"
                            onClick={() => setAllSuitesOpen(o => !o)}
                            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-base font-bold text-[var(--text-primary)]">{t('execution_page.other_project_suites')}</span>
                                <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">
                                    {otherSuites.length} suíte{otherSuites.length > 1 ? 's' : ''}
                                </span>
                            </div>
                            <ChevronDown size={18} className={`text-[var(--text-secondary)] transition-transform duration-200 ${allSuitesOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {allSuitesOpen && (
                        <div className="border-t border-[var(--card-border)] flex flex-col">

                        {!activeProjectId ? (
                            <div className="flex flex-col items-center justify-center text-center p-12 gap-4">
                                <div className="w-24 h-24 rounded-full bg-orange-500/10 flex items-center justify-center">
                                    <AlertTriangle size={48} className="text-orange-500" />
                                </div>
                                <div>
                                    <h4 className="text-xl font-bold text-[var(--text-primary)] mb-2">
                                        {t('dashboard_page.empty_title')}
                                    </h4>
                                    <p className="text-sm text-[var(--text-secondary)]">
                                        {t('execution_page.select_project_for_execution')}
                                    </p>
                                </div>
                            </div>
                        ) : projectSuites.length === 0 ? (
                            <div className="flex flex-col items-center justify-center text-center p-12 gap-4">
                                <div className="w-24 h-24 rounded-full bg-teal-500/10 flex items-center justify-center">
                                    <AlertTriangle size={48} className="text-teal-500/60" />
                                </div>
                                <div>
                                    <h4 className="text-base font-bold text-[var(--text-primary)] mb-1">
                                        {t('execution_page.no_published_suites_title')}
                                    </h4>
                                    <p className="text-sm text-[var(--text-secondary)] max-w-sm">
                                        {t('execution_page.no_published_suites_message')}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="border-b border-white/5 text-[var(--text-secondary)] text-[11px] tracking-wide">
                                            <th className="px-4 py-3 font-medium">Suíte de Teste</th>
                                            <th className="px-4 py-3 font-medium text-center">Período</th>
                                            <th className="px-4 py-3 font-medium text-center">Total CTs</th>
                                            <th className="px-4 py-3 font-medium text-center">Planejado</th>
                                            <th className="px-4 py-3 font-medium text-center">Executado</th>
                                            <th className="px-4 py-3 font-medium text-center">Passado</th>
                                            <th className="px-4 py-3 font-medium text-center">N/A</th>
                                            <th className="px-4 py-3 font-medium text-center">Cancelado</th>
                                            <th className="px-4 py-3 font-medium text-center">Falha</th>
                                            <th className="px-4 py-3 font-medium text-center">Bloq</th>
                                            <th className="px-4 py-3 font-medium text-center">Em Exec</th>
                                            <th className="px-4 py-3 font-medium text-center">Liberado</th>
                                            <th className="px-4 py-3 font-medium text-center">Não Lib</th>
                                            <th className="px-4 py-3 font-medium text-center">{t('bugs_page.table_actions')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {pagedOtherSuites.map((suite) => (
                                            <tr
                                                key={suite.id}
                                                className="transition-all group hover:bg-white/5"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-sm text-[var(--text-primary)]">{suite.nome}</span>
                                                        <span className="text-[10px] text-[var(--text-secondary)] tracking-wide flex items-center gap-2">
                                                            <span className={clsx(
                                                                "w-1.5 h-1.5 rounded-full",
                                                                suite.status === 'Em Progresso' ? 'bg-blue-500' : 'bg-gray-500'
                                                            )} />
                                                            {suite.status}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center text-[10px] text-[var(--text-secondary)]">
                                                    {format(new Date(suite.data_inicio), 'dd/MM')} - {format(new Date(suite.data_fim), 'dd/MM')}
                                                </td>
                                                <td className="px-4 py-3 text-center font-bold text-[var(--text-secondary)]">
                                                    {suite.total_cts}
                                                </td>
                                                <td className="px-4 py-3 text-center font-semibold text-[var(--text-primary)]">
                                                    {suiteTotals[suite.id]?.planned ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center font-semibold text-[var(--text-primary)]">
                                                    {suiteTotals[suite.id]?.executed ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center text-emerald-400">{suiteTotals[suite.id]?.passed ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-amber-300">{suiteTotals[suite.id]?.na ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-slate-300">{suiteTotals[suite.id]?.canceled ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-rose-400">{suiteTotals[suite.id]?.failed ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-orange-400">{suiteTotals[suite.id]?.blocked ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-blue-400">{suiteTotals[suite.id]?.inExec ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-green-400">{suiteTotals[suite.id]?.released ?? 0}</td>
                                                <td className="px-4 py-3 text-center text-indigo-400">{suiteTotals[suite.id]?.notReleased ?? 0}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => setSelectedSuiteId(suite.id)}
                                                            className="p-2 rounded-xl bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-all"
                                                            title="Editar"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => void handleDeleteSuite(suite.id)}
                                                            className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                                                            title="Excluir"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {activeProjectId && (
                            <PaginationBar
                                currentPage={otherPage}
                                totalPages={otherTotalPages}
                                totalItems={otherSuites.length}
                                pageSize={otherLimit}
                                pageSizeOptions={[10, 20, 50]}
                                onPageChange={setOtherPage}
                                onPageSizeChange={setOtherLimit}
                                itemLabel="suíte"
                            />
                        )}
                        </div>
                        )}
                    </div>
                )}

            {/* Legend Section */}
            <div className="mt-auto pt-6 border-t border-white/5">
                <div className="glass-panel rounded-2xl p-4 border border-white/5">
                    <div className="flex items-start gap-3">
                        <div className="shrink-0 mt-0.5">
                            <AlertCircle size={16} className="text-[var(--text-secondary)]" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-[var(--text-primary)] mb-1">
                                📊 {t('execution_page.evolution_legend')}
                            </p>
                            <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                                Os ícones de status (<Frown size={12} className="inline text-rose-500" /> <Target size={12} className="inline text-rose-600" />) são atualizados automaticamente com base na severidade dos bugs e falhas reportadas nos CTs. 
                                Quando CTs falham ou são bloqueados, notificações são disparadas para que você possa agendar reteste quando o ambiente estiver normalizado.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Execution Input Modal */}
            {selectedSuiteId && plan && (
                <div
                    className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setSelectedSuiteId('')}
                >
                    <div
                        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-t-2xl p-5 shadow-lg">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4 text-white">
                                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                                        <Pencil size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold">{t('execution_page.editing_execution')}</h3>
                                        <div className="flex items-center gap-2 text-xs text-blue-100 mt-0.5">
                                            <span className="font-semibold">{projectSuites.find(s => s.id === selectedSuiteId)?.nome}</span>
                                            <span className="w-1 h-1 rounded-full bg-blue-200" />
                                            <span>{format(new Date(activeDate), 'dd/MM/yyyy')}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setShowQuickBugModal(true)}
                                        className="flex items-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold transition-all backdrop-blur-sm border border-white/20"
                                    >
                                        <BugIcon size={16} />
                                        {t('bugs_page.report_bug')}
                                    </button>
                                    <button
                                        onClick={() => setSelectedSuiteId('')}
                                        className="w-9 h-9 hover:bg-white/20 rounded-xl transition-all flex items-center justify-center text-white"
                                        title={t('execution_page.close_panel')}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Body */}
                        <div className={clsx(
                            "rounded-b-2xl p-6 border-x border-b relative shadow-xl transition-all",
                            hasCriticalIssues
                                ? "bg-[var(--card-bg)] border-orange-500/40 shadow-orange-500/10"
                                : "bg-[var(--card-bg)] border-[var(--card-border)]"
                        )}>
                            {hasCriticalIssues && (
                                <div className="absolute top-5 right-5 flex items-center gap-2 text-orange-500 text-xs font-bold bg-orange-50 dark:bg-orange-500/10 px-3 py-1.5 rounded-full border border-orange-500/30 shadow-sm">
                                    <AlertCircle size={14} className="animate-pulse" />
                                    {t('execution_page.issues_detected')}
                                </div>
                            )}

                            <div className="mb-6">
                                <label className="text-xs font-bold text-[var(--text-secondary)] tracking-wide mb-2 block uppercase">
                                    {t('execution_page.total_executed')}
                                </label>
                                <PopupInputField
                                    label={t('execution_page.total_executed')}
                                    type="number"
                                    min={0}
                                    value={plan.executado}
                                    onChange={(raw) => setPlan(prev => prev ? ({
                                        ...prev,
                                        executado: parseInt(raw) || 0
                                    }) : null)}
                                />
                            </div>

                            {/* Divider */}
                            <div className="relative my-6">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-[var(--card-border)]"></div>
                                </div>
                                <div className="relative flex justify-center text-xs">
                                    <span className="bg-[var(--card-bg)] px-3 py-1 text-[var(--text-secondary)] font-semibold rounded-full border border-[var(--card-border)]">
                                        {t('execution_page.status_distribution')}
                                    </span>
                                </div>
                            </div>

                            {/* Status Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <StatusInput label={t('execution_page.status_pass')} field="passado" />
                                <StatusInput label={t('execution_page.status_fail')} field="falha" />
                                <StatusInput label={t('execution_page.status_blocked')} field="bloqueado" />
                                <StatusInput label={t('execution_page.status_na')} field="na" />
                                <StatusInput label={t('execution_page.status_canceled')} field="cancelado" />
                                <StatusInput label={t('execution_page.in_execution')} field="em_execucao" />
                                <StatusInput label={t('execution_page.released')} field="liberado" />
                                <StatusInput label={t('execution_page.not_released')} field="nao_liberado" />
                            </div>
                            {!isDistributionValid && plan ? (
                                <p className="mt-3 text-xs text-rose-400 font-semibold">
                                    Breakdown ({statusBreakdownSum}) deve igualar o planejado do dia ({plan.planejado || 0}).
                                </p>
                            ) : null}

                            {/* Footer Actions */}
                            <div className="mt-6 pt-6 border-t border-[var(--card-border)] flex justify-end gap-3">
                                <button
                                    onClick={() => setSelectedSuiteId('')}
                                    className="px-6 py-3 rounded-xl font-semibold text-sm tracking-wide transition-all border-2 border-[var(--card-border)] text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    disabled={isSaving || showSuccess || !isDistributionValid}
                                    onClick={handleSave}
                                    className={clsx(
                                        "px-8 py-3 rounded-xl font-bold text-sm tracking-wide transition-all flex items-center gap-2 shadow-lg",
                                        !isDistributionValid
                                            ? "bg-gray-300 dark:bg-gray-500 cursor-not-allowed opacity-60 text-gray-500 dark:text-white"
                                            : showSuccess
                                                ? "bg-emerald-500 text-white shadow-emerald-500/30"
                                                : "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30"
                                    )}
                                >
                                    {isSaving ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : showSuccess ? (
                                        <Check size={16} />
                                    ) : (
                                        <Save size={16} />
                                    )}
                                    {showSuccess ? (t('common.saved') || 'Salvo!') : t('common.save')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <QuickBugModal
                isOpen={showQuickBugModal}
                selectedSuiteId={selectedSuiteId}
                projectSuites={projectSuites}
                activeDate={activeDate}
                activeProjectId={activeProjectId}
                onClose={() => setShowQuickBugModal(false)}
            />

            <ConfirmDialog
                isOpen={!!confirmDeleteSuiteId}
                title="Excluir suíte"
                message={`Tem certeza que deseja excluir "${projectSuites.find(s => s.id === confirmDeleteSuiteId)?.nome}"? Esta ação não pode ser desfeita.`}
                confirmLabel="Excluir"
                onConfirm={doDeleteSuite}
                onCancel={() => setConfirmDeleteSuiteId(null)}
            />
        </div>
    );
}
