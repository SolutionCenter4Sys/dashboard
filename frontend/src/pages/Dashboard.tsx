import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
    ResponsiveContainer,
    Line,
    CartesianGrid,
    XAxis,
    YAxis,
    BarChart,
    Bar,
    Legend,
    AreaChart,
    Area,
    Tooltip,
} from 'recharts';
import { Download, Edit3, Save, ChevronDown } from 'lucide-react';
import { PaginationBar } from '../components/ui/PaginationBar';
import { useData } from '../contexts/DataContext';
import { exportToPDF } from '../services/ExportService';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { MarkdownToolbar } from '../components/ui/MarkdownToolbar';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '../components/dashboard/StatusBadge';
import { ExecutiveKpiCard } from '../components/dashboard/ExecutiveKpiCard';
import { DonutKpiCard } from '../components/dashboard/DonutKpiCard';
import { HealthExecutiveCard } from '../components/dashboard/HealthExecutiveCard';
import { ChartCard } from '../components/dashboard/ChartCard';
import { PieWithLegend } from '../components/dashboard/PieWithLegend';
import { DailyStatusBoard } from '../components/dashboard/DailyStatusBoard';
import { getSuiteOwnershipMap } from '../utils/qaInputs';
import {
    SEVERITY_COLORS,
    EXEC_STATUS_COLORS,
    calculateKpiBase,
    resolveStatus,
    groupBugsPie,
} from '../components/dashboard/dashboardUtils';
import type { StatusCode, StatusMeta } from '../components/dashboard/types';

type ImportantPointsPayload = Record<
    string,
    { text: string; updatedAt: string; updatedBy: string }
>;

const IMPORTANT_POINTS_KEY = 'qa_nexus_important_points_v1';
const KPI_LAYOUT_KEY = 'qa_nexus_kpi_layout_v1';
const EXECUTED_HISTORY_KEY = 'qa_executed_today_history_v1';
const STATUS_OVERRIDE_KEY = 'qa_nexus_status_override_v1';
const KPI_PRIORITY_KEYS = ['gap', 'bugs_dev'] as const;
const KPI_OPTIONAL_KEYS = ['realizado', 'total_cts', 'finalizado'] as const;
const KPI_KEYS = [...KPI_PRIORITY_KEYS, ...KPI_OPTIONAL_KEYS] as const;
type KpiKey = (typeof KPI_KEYS)[number];

const normalizeKpiOrder = (rawOrder: string[] | null | undefined): KpiKey[] => {
    const priority = [...KPI_PRIORITY_KEYS] as KpiKey[];
    const source = Array.isArray(rawOrder) ? rawOrder : [];
    const sanitized = source.filter((key): key is KpiKey => KPI_KEYS.includes(key as KpiKey));
    const rest = [...sanitized, ...KPI_OPTIONAL_KEYS]
        .filter((key): key is KpiKey => !KPI_PRIORITY_KEYS.includes(key as (typeof KPI_PRIORITY_KEYS)[number]))
        .filter((key, index, arr) => arr.indexOf(key) === index)
        .slice(0, 2);
    return [...priority, ...rest];
};

const isCriticalBug = (bug: { severidade?: string }) => bug.severidade === 'Crítico';
const formatInt = (value: number, locale: string) => value.toLocaleString(locale);
const isPublishedForExecution = (status?: 'draft' | 'published') => (status ?? 'published') === 'published';

interface DashboardProps {
    subTab?: string;
}

type KpiIllustration = 'total_cts' | 'finalizado' | 'realizado' | 'gap' | 'bugs_dev';

function Kpi2dIllustration({ kind }: { kind: KpiIllustration }) {
    if (kind === 'gap') {
        return (
            <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none">
                <path d="M4 18h16" stroke="#8FA0BE" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M5 7h14" stroke="#8FA0BE" strokeWidth="1.2" strokeDasharray="2 2" strokeLinecap="round" />
                <path d="M5.5 14.5 9.5 11 12.5 13.5 17.5 8.5" stroke="#FF5315" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="17.5" cy="8.5" r="1.5" fill="#FF5315" />
            </svg>
        );
    }
    if (kind === 'bugs_dev') {
        return (
            <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none">
                <circle cx="12" cy="12" r="8" fill="#89BAB1" fillOpacity="0.14" />
                <circle cx="12" cy="12" r="4.2" stroke="#89BAB1" strokeWidth="1.8" />
                <path d="M12 7.8V5.5M12 18.5v-2.3M7.8 12H5.5M18.5 12h-2.3M8.9 8.9 7.2 7.2M16.8 16.8l-1.7-1.7M15.1 8.9l1.7-1.7M8.9 15.1l-1.7 1.7" stroke="#89BAB1" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="12" cy="12" r="1.3" fill="#89BAB1" />
            </svg>
        );
    }
    if (kind === 'realizado') {
        return (
            <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none">
                <path d="M4 18h16" stroke="#8FA0BE" strokeWidth="1.4" strokeLinecap="round" />
                <rect x="6" y="13" width="2.8" height="5" rx="1" fill="#89BAB1" fillOpacity="0.55" />
                <rect x="10.6" y="10.5" width="2.8" height="7.5" rx="1" fill="#89BAB1" fillOpacity="0.75" />
                <rect x="15.2" y="8" width="2.8" height="10" rx="1" fill="#89BAB1" />
                <path d="M6.2 10.7 10 8.3l2.4 1.7 5.2-4.4" stroke="#FFE2A9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }
    if (kind === 'finalizado') {
        return (
            <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none">
                <path d="M12 3.8 18.2 6.2v5.7c0 3.4-2.3 6.5-6.2 8.3-3.9-1.8-6.2-4.9-6.2-8.3V6.2L12 3.8Z" fill="#89BAB1" fillOpacity="0.18" stroke="#89BAB1" strokeWidth="1.5" />
                <path d="m8.2 12.2 2.4 2.4 5-5" stroke="#89BAB1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none">
            <rect x="6.2" y="5.2" width="10.8" height="13.6" rx="2" fill="#FFE2A9" fillOpacity="0.16" stroke="#FFE2A9" strokeWidth="1.4" />
            <path d="M9 9h5.2M9 12h5.2M9 15h3.2" stroke="#FFE2A9" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M8.3 5.2V3.8h6.2v1.4" stroke="#FFE2A9" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
    );
}

export default function Dashboard({ subTab = 'overview' }: DashboardProps) {
    const { t, i18n } = useTranslation();
    const {
        projects,
        suites,
        dailyPlans,
        selectedProjectIds,
        dateRange,
        statusFilter,
        clients,
        bugs,
        viewMode,
    } = useData();
    const { user } = useAuth();
    const { addNotification } = useNotifications();

    const [isEditingPoints, setIsEditingPoints] = useState(false);
    const [isEditingKpis, setIsEditingKpis] = useState(false);
    const [isEditingStatus, setIsEditingStatus] = useState(false);
    const [importantPoints, setImportantPoints] = useState('');
    const [importantMeta, setImportantMeta] = useState<{ updatedAt: string; updatedBy: string } | null>(null);
    const [suitePage, setSuitePage] = useState(1);
    const [suitePageSize, setSuitePageSize] = useState(5);
    const [statusOverride, setStatusOverride] = useState<StatusCode | null>(() => {
        try {
            const raw = localStorage.getItem(STATUS_OVERRIDE_KEY);
            if (!raw) return null;
            return JSON.parse(raw) as StatusCode | null;
        } catch {
            return null;
        }
    });
    const pointsRef = useRef<HTMLTextAreaElement>(null);
    const suiteOwnershipMap = useMemo(() => getSuiteOwnershipMap(), []);
    // Seções colapsáveis
    const [kpiOpen, setKpiOpen] = useState(true);
    const [suiteTableOpen, setSuiteTableOpen] = useState(true);
    const [chartsOpen, setChartsOpen] = useState(true);
    const [dailyStatusOpen, setDailyStatusOpen] = useState(true);

    const [kpiOrder, setKpiOrder] = useState<KpiKey[]>(() => {
        try {
            const raw = localStorage.getItem(KPI_LAYOUT_KEY);
            if (!raw) return normalizeKpiOrder(undefined);
            const parsed = JSON.parse(raw) as string[];
            return normalizeKpiOrder(parsed);
        } catch {
            return normalizeKpiOrder(undefined);
        }
    });
    const statusByCode = useMemo<Record<StatusCode, StatusMeta>>(() => ({
        concluido: { code: 'concluido', icon: 'happy', label: t('dashboard_page.status_concluded'), tone: 'emerald' },
        impedido: { code: 'impedido', icon: 'sad', label: t('dashboard_page.status_blocked'), tone: 'red' },
        critico: { code: 'critico', icon: 'sad', label: t('dashboard_page.status_critical'), tone: 'red' },
        risco: { code: 'risco', icon: 'serious', label: t('dashboard_page.status_at_risk'), tone: 'yellow' },
        prazo: { code: 'prazo', icon: 'happy', label: t('dashboard_page.status_on_track'), tone: 'green' },
    }), [t]);
    const execStatusLabels = useMemo<Record<string, string>>(() => ({
        Passado: t('dashboard_page.exec_status_passed'),
        Falha: t('dashboard_page.exec_status_failed'),
        Bloqueado: t('dashboard_page.exec_status_blocked'),
        'N/A': t('dashboard_page.exec_status_na'),
        Cancelado: t('dashboard_page.exec_status_canceled'),
        'Em Exec': t('dashboard_page.exec_status_in_execution'),
        Liberado: t('dashboard_page.exec_status_released'),
        'Não Lib': t('dashboard_page.exec_status_not_released'),
    }), [t]);
    const severityLabels = useMemo<Record<string, string>>(() => ({
        Crítico: t('dashboard_page.severity_critical'),
        Alto: t('dashboard_page.severity_high'),
        Médio: t('dashboard_page.severity_medium'),
        Baixo: t('dashboard_page.severity_low'),
    }), [t]);
    const bugFrontLabels = useMemo<Record<string, string>>(() => ({
        'Desenvolvimento': t('dashboard_page.front_development'),
        'QA': t('dashboard_page.front_qa'),
        'Infraestrutura / Ambiente': t('dashboard_page.front_infrastructure'),
        'Massa de Dados': t('dashboard_page.front_test_data'),
        'Design / UX': t('dashboard_page.front_design'),
        'Cliente': t('dashboard_page.front_client'),
    }), [t]);
    const bugStatusLabels = useMemo<Record<string, string>>(() => ({
        'Novo': t('dashboard_page.bug_status_new'),
        'Em Correção': t('dashboard_page.bug_status_in_fix'),
        'Dúvida': t('dashboard_page.bug_status_question'),
        'Re-teste': t('dashboard_page.bug_status_retest'),
        'Fechado': t('dashboard_page.bug_status_closed'),
        'Não é Defeito': t('dashboard_page.bug_status_not_defect'),
        'Duplicado': t('dashboard_page.bug_status_duplicated'),
        'Aberto': t('dashboard_page.bug_status_open'),
        'Validar': t('dashboard_page.bug_status_validate'),
        'Reaberto': t('dashboard_page.bug_status_reopened'),
        'Concluído': t('dashboard_page.bug_status_done'),
        'Cancelado': t('dashboard_page.bug_status_canceled'),
    }), [t]);
    const techCategoryLabels = useMemo<Record<string, string>>(() => ({
        Backend: t('dashboard_page.tech_backend'),
        backend: t('dashboard_page.tech_backend'),
        Frontend: t('dashboard_page.tech_frontend'),
        frontend: t('dashboard_page.tech_frontend'),
        Mobile: t('dashboard_page.tech_mobile'),
        mobile: t('dashboard_page.tech_mobile'),
        'Documentação': t('dashboard_page.tech_documentation'),
        documentacao: t('dashboard_page.tech_documentation'),
        documentação: t('dashboard_page.tech_documentation'),
        Performance: t('dashboard_page.tech_performance'),
        performance: t('dashboard_page.tech_performance'),
        Biometria: t('dashboard_page.tech_biometry'),
        biometria: t('dashboard_page.tech_biometry'),
        'Validação': t('dashboard_page.tech_validation'),
        validacao: t('dashboard_page.tech_validation'),
        validação: t('dashboard_page.tech_validation'),
        'Integração': t('dashboard_page.tech_integration'),
        integracao: t('dashboard_page.tech_integration'),
        integração: t('dashboard_page.tech_integration'),
        'UX/Segurança': t('dashboard_page.tech_ux_security'),
        'ux/segurança': t('dashboard_page.tech_ux_security'),
        'ux/seguranca': t('dashboard_page.tech_ux_security'),
        'UX/UI': t('dashboard_page.tech_ux_ui'),
        'ux/ui': t('dashboard_page.tech_ux_ui'),
    }), [t]);
    const dateLocale = useMemo(() => {
        if (i18n.language?.startsWith('en')) return 'en-US';
        if (i18n.language?.startsWith('es')) return 'es-ES';
        return 'pt-BR';
    }, [i18n.language]);

    const effectiveProjectIds = useMemo(() => {
        if (selectedProjectIds.length > 0) return selectedProjectIds;
        return [];
    }, [selectedProjectIds]);

    const filteredProjects = useMemo(() => {
        let filtered = projects;

        if (effectiveProjectIds.length > 0) {
            filtered = filtered.filter((p) => effectiveProjectIds.includes(p.id));
        }

        if (statusFilter !== 'all') {
            const statusMap: Record<string, string> = {
                planning: 'Planejamento',
                execution: 'Execução',
                finished: 'Concluído',
            };
            filtered = filtered.filter((p) => p.fase === statusMap[statusFilter]);
        }

        return filtered;
    }, [projects, effectiveProjectIds, statusFilter]);

    const focusedProject = filteredProjects.length > 0 ? filteredProjects[0] : null;

    const filteredSuites = useMemo(
        () => suites.filter((s) => {
            const matchesProject = filteredProjects.some((p) => p.id === s.projeto_id);
            return matchesProject;
        }),
        [suites, filteredProjects]
    );

    const filteredDailyPlans = useMemo(() => {
        let filtered = dailyPlans.filter((p) => filteredSuites.some((s) => s.id === p.suite_id));

        if (dateRange.start && dateRange.end) {
            const start = new Date(dateRange.start);
            const end = new Date(dateRange.end);
            filtered = filtered.filter((p) => {
                const d = new Date(p.data);
                return d >= start && d <= end;
            });
        }

        return filtered;
    }, [dailyPlans, filteredSuites, dateRange]);

    const filteredBugs = useMemo(
        () => bugs.filter((b) => {
            const matchesProject = filteredProjects.some((p) => p.id === b.projeto_id);
            return matchesProject;
        }),
        [bugs, filteredProjects]
    );

    useEffect(() => {
        setSuitePage(1);
    }, [filteredSuites.length, focusedProject?.id]);

    useEffect(() => {
        if (!focusedProject) {
            setImportantPoints('');
            setImportantMeta(null);
            return;
        }
        const raw = localStorage.getItem(IMPORTANT_POINTS_KEY);
        let parsed: ImportantPointsPayload = {};
        try {
            parsed = raw ? (JSON.parse(raw) as ImportantPointsPayload) : {};
        } catch {
            parsed = {};
        }

        const current = parsed[focusedProject.id];
        if (current) {
            setImportantPoints(current.text);
            setImportantMeta({ updatedAt: current.updatedAt, updatedBy: current.updatedBy });
        } else {
            setImportantPoints(t('dashboard_page.important_points_default'));
            setImportantMeta(null);
        }
        setIsEditingPoints(false);
    }, [focusedProject?.id, t]);

    const saveImportantPoints = () => {
        if (!focusedProject) return;
        const raw = localStorage.getItem(IMPORTANT_POINTS_KEY);
        let parsed: ImportantPointsPayload = {};
        try {
            parsed = raw ? (JSON.parse(raw) as ImportantPointsPayload) : {};
        } catch {
            parsed = {};
        }
        const payload = {
            text: importantPoints,
            updatedAt: new Date().toISOString(),
            updatedBy: user?.email || t('dashboard_page.qa_user_fallback'),
        };
        parsed[focusedProject.id] = payload;
        localStorage.setItem(IMPORTANT_POINTS_KEY, JSON.stringify(parsed));
        setImportantMeta({ updatedAt: payload.updatedAt, updatedBy: payload.updatedBy });
        setIsEditingPoints(false);
    };

    const metrics = useMemo(() => {
        const totalCTs = filteredSuites.reduce((acc, s) => acc + (s.total_cts || 0), 0);
        const totalPlanned = filteredDailyPlans.reduce((acc, p) => acc + (p.planejado || 0), 0);
        const totalPassed = filteredDailyPlans.reduce((acc, p) => acc + (p.passado || 0), 0);
        const totalNa = filteredDailyPlans.reduce((acc, p) => acc + (p.na || 0), 0);
        const totalCanceled = filteredDailyPlans.reduce((acc, p) => acc + (p.cancelado || 0), 0);
        const totalFailed = filteredDailyPlans.reduce((acc, p) => acc + (p.falha || 0), 0);
        const totalBlocked = filteredDailyPlans.reduce((acc, p) => acc + (p.bloqueado || 0), 0);
        const totalInExec = filteredDailyPlans.reduce((acc, p) => acc + (p.em_execucao || 0), 0);
        const totalReleased = filteredDailyPlans.reduce((acc, p) => acc + (p.liberado || 0), 0);
        const totalNotReleased = filteredDailyPlans.reduce((acc, p) => acc + (p.nao_liberado || 0), 0);

        const totalBugs = filteredBugs.length;
        const criticalBugs = filteredBugs.filter((b) => isCriticalBug(b)).length;
        const highBugs = filteredBugs.filter((b) => b.severidade === 'Alto').length;

        const calc = calculateKpiBase({
            totalCTs,
            ctsPlanned: totalPlanned,
            ctsPassed: totalPassed,
            ctsFailed: totalFailed,
            ctsBlocked: totalBlocked,
        });
        const totalFinished = totalPassed + totalNa + totalCanceled;
        const realPercentGlobal = totalCTs > 0 ? (totalFinished / totalCTs) * 100 : 0;
        const bugsDevPercent = totalCTs > 0 ? (totalBugs / totalCTs) * 100 : 0;
        const impactingBugs = criticalBugs + highBugs;
        const impactPercent = totalBugs > 0 ? (impactingBugs / totalBugs) * 100 : 0;
        const replan = filteredProjects.reduce((acc, p) => acc + (p.qtd_replanejamento || 0), 0);

        return {
            totalCTs,
            totalPlanned,
            totalExecuted: totalFinished,
            totalFinished,
            totalPassed,
            totalNa,
            totalCanceled,
            totalFailed,
            totalBlocked,
            totalInExec,
            totalReleased,
            totalNotReleased,
            totalBugs,
            criticalBugs,
            highBugs,
            healthScore: calc.healthScore,
            bugsDevPercent,
            impactPercent,
            planPercent: calc.planPercent,
            realPercent: realPercentGlobal,
            gapPercent: calc.planPercent - realPercentGlobal,
            gapCount: Math.max(totalPlanned - totalFinished, 0),
            replan,
        };
    }, [filteredSuites, filteredDailyPlans, filteredBugs, filteredProjects, t]);

    const title = filteredProjects.length === 1
        ? `${clients.find((c) => c.id === filteredProjects[0].cliente_id)?.nome || ''} - ${filteredProjects[0].nome_projeto}`
        : `${t('dashboard_page.title_dashboard')} - ${filteredProjects.length} ${t('dashboard_page.projects_label')}`;

    useEffect(() => {
        localStorage.setItem(KPI_LAYOUT_KEY, JSON.stringify(kpiOrder));
    }, [kpiOrder]);

    const moveKpi = (fromIndex: number, direction: -1 | 1) => {
        if (fromIndex < KPI_PRIORITY_KEYS.length) return;
        const toIndex = fromIndex + direction;
        if (toIndex < KPI_PRIORITY_KEYS.length || toIndex >= kpiOrder.length) return;
        setKpiOrder((prev) => {
            const next = [...prev];
            const temp = next[fromIndex];
            next[fromIndex] = next[toIndex];
            next[toIndex] = temp;
            return next;
        });
    };

    const topKpiMap = useMemo(() => ({
        total_cts: {
            label: t('dashboard_page.stat_total_cts'),
            value: formatInt(metrics.totalCTs, dateLocale),
            accent: 'violet' as const,
            illustration: 'total_cts' as const,
        },
        finalizado: {
            label: t('dashboard_page.kpi_finished'),
            value: formatInt(metrics.totalFinished, dateLocale),
            accent: 'emerald' as const,
            illustration: 'finalizado' as const,
        },
        realizado: {
            label: t('dashboard_page.kpi_real_percent'),
            value: `${metrics.realPercent.toFixed(1)}%`,
            accent: 'sky' as const,
            illustration: 'realizado' as const,
        },
        gap: {
            label: t('dashboard_page.kpi_gap'),
            value: `${formatInt(metrics.gapCount, dateLocale)} CTs`,
            accent: metrics.gapCount > 0 ? 'amber' as const : 'emerald' as const,
            illustration: 'gap' as const,
        },
        bugs_dev: {
            label: t('dashboard_page.kpi_bugs_dev_percent'),
            value: `${metrics.bugsDevPercent.toFixed(1)}%`,
            accent: metrics.bugsDevPercent > 10 ? 'rose' as const : 'amber' as const,
            illustration: 'bugs_dev' as const,
        },
    }), [dateLocale, metrics.bugsDevPercent, metrics.gapCount, metrics.gapPercent, metrics.realPercent, metrics.totalCTs, metrics.totalFinished, t]);

    const burnupData = useMemo(() => {
        if (filteredDailyPlans.length === 0) return [];
        const totalCTs = filteredSuites.reduce((acc, suite) => acc + (suite.total_cts || 0), 0);
        const suitesReadyForExecution = new Set(
            filteredSuites
                .filter((suite) => isPublishedForExecution(suite.status_publicacao))
                .map((suite) => suite.id)
        );
        const perDay = new Map<string, { planned: number; realized: number }>();
        filteredDailyPlans.forEach((p) => {
            const row = perDay.get(p.data) || { planned: 0, realized: 0 };
            const plannedForExecution = suitesReadyForExecution.has(p.suite_id) ? (p.planejado || 0) : 0;
            perDay.set(p.data, {
                planned: row.planned + plannedForExecution,
                realized: row.realized + (p.passado || 0) + (p.na || 0) + (p.cancelado || 0),
            });
        });

        const currentData = Array.from(perDay.entries())
            .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
            .map(([date, v]) => {
                const plannedPct = totalCTs > 0 ? (v.planned / totalCTs) * 100 : 0;
                const realPct = totalCTs > 0 ? (v.realized / totalCTs) * 100 : 0;
                return {
                    name: new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                    dateKey: date,
                    fullDate: new Date(date).toLocaleDateString(dateLocale, { day: '2-digit', month: '2-digit', year: '2-digit' }),
                    planejado: Number(Math.min(100, plannedPct).toFixed(1)),
                    realizado: Number(Math.min(100, realPct).toFixed(1)),
                };
            });
        let historyMap: Record<string, number> = {};
        try {
            const historyRaw = localStorage.getItem(EXECUTED_HISTORY_KEY);
            historyMap = historyRaw ? (JSON.parse(historyRaw) as Record<string, number>) : {};
        } catch {
            historyMap = {};
        }

        const merged = currentData.map((row) => {
            const key = `${focusedProject?.id || 'global'}:${row.dateKey}`;
            const historic = historyMap[key];
            if (typeof historic === 'number') {
                const historicPct = totalCTs > 0 ? (historic / totalCTs) * 100 : 0;
                return { ...row, realizado: Number(Math.min(100, historicPct).toFixed(1)) };
            }
            return row;
        });

        return merged;
    }, [filteredDailyPlans, filteredSuites, dateLocale, focusedProject?.id]);

    useEffect(() => {
        if (!focusedProject?.id) return;
        const todayKey = new Date().toISOString().slice(0, 10);
        const todayExecuted = filteredDailyPlans
            .filter((plan) => plan.data === todayKey)
            .reduce((acc, plan) => acc + (plan.passado || 0) + (plan.na || 0) + (plan.cancelado || 0), 0);

        const key = `${focusedProject.id}:${todayKey}`;
        let parsed: Record<string, number> = {};
        try {
            const raw = localStorage.getItem(EXECUTED_HISTORY_KEY);
            parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        } catch {
            parsed = {};
        }
        parsed[key] = todayExecuted;
        localStorage.setItem(EXECUTED_HISTORY_KEY, JSON.stringify(parsed));
    }, [focusedProject?.id, filteredDailyPlans]);

    const weeklyData = useMemo(() => {
        if (filteredDailyPlans.length === 0) return [];
        const weekMap = new Map<string, { total: number; finalizados: number; pendentes: number }>();
        filteredDailyPlans.forEach((p) => {
            const d = new Date(p.data);
            const dow = d.getDay();
            const mondayOffset = dow === 0 ? -6 : 1 - dow;
            d.setDate(d.getDate() + mondayOffset);
            const key = d.toISOString().slice(0, 10);
            const current = weekMap.get(key) || { total: 0, finalizados: 0, pendentes: 0 };
            current.total += p.planejado || 0;
            const realized = (p.passado || 0) + (p.na || 0) + (p.cancelado || 0);
            current.finalizados += realized;
            current.pendentes += Math.max((p.planejado || 0) - realized, 0);
            weekMap.set(key, current);
        });
        return Array.from(weekMap.entries())
            .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
            .map(([weekStart, v]) => ({
                name: new Date(weekStart).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                ...v,
            }));
    }, [filteredDailyPlans]);

    const executionStatusPieData = useMemo(() => {
        const totals = {
            Passado: 0,
            Falha: 0,
            Bloqueado: 0,
            'N/A': 0,
            Cancelado: 0,
            'Em Exec': 0,
            Liberado: 0,
            'Não Lib': 0,
        };
        filteredDailyPlans.forEach((p) => {
            totals.Passado += p.passado || 0;
            totals.Falha += p.falha || 0;
            totals.Bloqueado += p.bloqueado || 0;
            totals['N/A'] += p.na || 0;
            totals.Cancelado += p.cancelado || 0;
            totals['Em Exec'] += p.em_execucao || 0;
            totals.Liberado += p.liberado || 0;
            totals['Não Lib'] += p.nao_liberado || 0;
        });
        return Object.entries(totals)
            .map(([name, value]) => ({ name: execStatusLabels[name] || name, value, color: EXEC_STATUS_COLORS[name] }))
            .filter((r) => r.value > 0);
    }, [filteredDailyPlans, execStatusLabels]);

    const severityDonutData = useMemo(() => {
        const bySeverity = { Crítico: 0, Alto: 0, Médio: 0, Baixo: 0 };
        filteredBugs.forEach((b) => {
            if (b.severidade in bySeverity) bySeverity[b.severidade as keyof typeof bySeverity] += 1;
        });
        return (Object.keys(bySeverity) as Array<keyof typeof bySeverity>)
            .map((name) => ({ name: severityLabels[name] || name, value: bySeverity[name], color: SEVERITY_COLORS[name] }))
            .filter((x) => x.value > 0);
    }, [filteredBugs, severityLabels]);

    const bugsByFrontData = useMemo(
        () => groupBugsPie(
            filteredBugs,
            (b) => {
                const raw = String(b.ambiente || '').trim();
                return bugFrontLabels[raw] || raw || t('dashboard_page.no_front');
            },
            t('dashboard_page.not_informed')
        ),
        [filteredBugs, bugFrontLabels, t]
    );
    const bugsByStatusData = useMemo(
        () => groupBugsPie(
            filteredBugs,
            (b) => {
                const raw = String(b.status || '').trim();
                return bugStatusLabels[raw] || raw || t('dashboard_page.no_status');
            },
            t('dashboard_page.not_informed')
        ),
        [filteredBugs, bugStatusLabels, t]
    );
    const bugsByCategoryData = useMemo(
        () => groupBugsPie(
            filteredBugs,
            (b) => {
                const raw = String(b.categoria || '').trim();
                const normalized = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                return techCategoryLabels[raw] || techCategoryLabels[normalized] || raw || t('dashboard_page.no_category');
            },
            t('dashboard_page.not_informed')
        ),
        [filteredBugs, techCategoryLabels, t]
    );

    const plannedVsExecutedDonutData = useMemo(() => {
        const executed = metrics.totalExecuted;
        const remaining = Math.max(metrics.totalCTs - executed, 0);
        return [
            { name: t('dashboard_page.kpi_finished'), value: executed, color: '#3B82F6' },
            { name: t('dashboard_page.pending'), value: remaining, color: '#94A3B8' },
        ].filter((item) => item.value > 0);
    }, [metrics.totalExecuted, metrics.totalCTs, t]);

    const executionStatusCompactDonutData = useMemo(
        () => [
            { name: t('dashboard_page.stat_pass'), value: metrics.totalPassed, color: '#10B981' },
            { name: t('dashboard_page.stat_fail'), value: metrics.totalFailed, color: '#EF4444' },
            { name: t('dashboard_page.kpi_blocked_short'), value: metrics.totalBlocked, color: '#F59E0B' },
            { name: t('execution_page.status_na'), value: filteredDailyPlans.reduce((acc, p) => acc + (p.na || 0), 0), color: '#64748B' },
        ].filter((item) => item.value > 0),
        [metrics.totalPassed, metrics.totalFailed, metrics.totalBlocked, filteredDailyPlans, t]
    );

    const impactSplitDonutData = useMemo(() => {
        const impacting = metrics.criticalBugs + metrics.highBugs;
        const other = Math.max(metrics.totalBugs - impacting, 0);
        return [
            { name: `${t('dashboard_page.critical')} + ${t('dashboard_page.high')}`, value: impacting, color: '#F97316' },
            { name: t('dashboard_page.pending'), value: other, color: '#94A3B8' },
        ].filter((item) => item.value > 0);
    }, [metrics.criticalBugs, metrics.highBugs, metrics.totalBugs, t]);

    const individualPerformanceToday = useMemo(() => {
        const today = new Date().toISOString().slice(0, 10);
        const totals: Record<string, number> = {};
        filteredDailyPlans
            .filter((plan) => plan.data === today)
            .forEach((plan) => {
                const owner = suiteOwnershipMap[plan.suite_id]?.editorEmail || suiteOwnershipMap[plan.suite_id]?.creatorEmail || 'Não atribuído';
                totals[owner] = (totals[owner] || 0) + (plan.executado || 0);
            });
        return Object.entries(totals)
            .map(([name, executed]) => ({ name, executed }))
            .sort((a, b) => b.executed - a.executed);
    }, [filteredDailyPlans, suiteOwnershipMap]);

    const suiteRows = useMemo(() => {
        return filteredSuites.map((suite) => {
            const suitePlans = filteredDailyPlans.filter((p) => p.suite_id === suite.id);
            const planned = suitePlans.reduce((acc, p) => acc + (p.planejado || 0), 0);
            const passed = suitePlans.reduce((acc, p) => acc + (p.passado || 0), 0);
            const failed = suitePlans.reduce((acc, p) => acc + (p.falha || 0), 0);
            const blocked = suitePlans.reduce((acc, p) => acc + (p.bloqueado || 0), 0);
            const na = suitePlans.reduce((acc, p) => acc + (p.na || 0), 0);
            const canceled = suitePlans.reduce((acc, p) => acc + (p.cancelado || 0), 0);
            const inExec = suitePlans.reduce((acc, p) => acc + (p.em_execucao || 0), 0);
            const released = suitePlans.reduce((acc, p) => acc + (p.liberado || 0), 0);
            const notReleased = suitePlans.reduce((acc, p) => acc + (p.nao_liberado || 0), 0);
            const calc = calculateKpiBase({
                totalCTs: suite.total_cts || 0,
                ctsPlanned: planned,
                ctsPassed: passed,
                ctsFailed: failed,
                ctsBlocked: blocked,
            });
            const hasSuiteCriticalBugs = filteredBugs.some((b) => b.suite_id === suite.id && isCriticalBug(b));
            const microStatus = resolveStatus({
                realPercent: calc.realPercent,
                healthScore: calc.healthScore,
                hasCriticalBugs: hasSuiteCriticalBugs,
            }, statusByCode);

            return {
                suite,
                planned,
                executed: passed + na + canceled,
                passed,
                failed,
                blocked,
                na,
                canceled,
                inExec,
                released,
                notReleased,
                progress: calc.realPercent,
                planPercent: calc.planPercent,
                realPercent: calc.realPercent,
                gapPercent: calc.gapPercent,
                healthScore: calc.healthScore,
                criticalBugs: filteredBugs.filter((b) => b.suite_id === suite.id && isCriticalBug(b)).length,
                status: microStatus,
            };
        });
    }, [filteredSuites, filteredDailyPlans, filteredBugs, statusByCode]);

    const macroStatus = useMemo<StatusMeta>(() => {
        const totalWeight = suiteRows.reduce((acc, row) => acc + Math.max(1, row.suite.total_cts || 0), 0);
        if (totalWeight === 0) return statusByCode.prazo;

        const weightedHealth = suiteRows.reduce(
            (acc, row) => acc + row.healthScore * Math.max(1, row.suite.total_cts || 0),
            0
        ) / totalWeight;
        const weightedReal = suiteRows.reduce(
            (acc, row) => acc + row.realPercent * Math.max(1, row.suite.total_cts || 0),
            0
        ) / totalWeight;

        const totalCriticalBugs = filteredBugs.filter((bug) => isCriticalBug(bug)).length;

        if (totalCriticalBugs > 0) return statusByCode.impedido;
        if (weightedReal >= 100) return statusByCode.concluido;
        if (weightedHealth < 70) return statusByCode.critico;
        if (weightedHealth < 90) return statusByCode.risco;
        return statusByCode.prazo;
    }, [suiteRows, filteredBugs, statusByCode]);

    const effectiveStatus = useMemo<StatusMeta>(
        () => (statusOverride ? statusByCode[statusOverride] : macroStatus),
        [statusOverride, statusByCode, macroStatus]
    );

    const saveStatusOverride = (code: StatusCode | null) => {
        setStatusOverride(code);
        if (code === null) {
            localStorage.removeItem(STATUS_OVERRIDE_KEY);
        } else {
            localStorage.setItem(STATUS_OVERRIDE_KEY, JSON.stringify(code));
        }
        setIsEditingStatus(false);
    };

    useEffect(() => {
        if (filteredProjects.length !== 1) return;
        const projectId = filteredProjects[0].id;
        const periodKey = `${dateRange.start || 'all'}:${dateRange.end || 'all'}`;

        if (macroStatus.code === 'impedido') {
            void addNotification({
                dedupeKey: `DASH_STATUS:IMPEDIDO:${projectId}:${periodKey}`,
                projectId,
                type: 'BUG',
                severity: 'CRITICAL',
                title: t('dashboard_page.notification_blocked_title'),
                message: t('dashboard_page.notification_blocked_message'),
                sourceTab: 'dashboard',
                metadata: { status: macroStatus.code, periodKey },
            });
            return;
        }

        if (macroStatus.code === 'critico' || macroStatus.code === 'risco') {
            void addNotification({
                dedupeKey: `DASH_STATUS:${macroStatus.code.toUpperCase()}:${projectId}:${periodKey}`,
                projectId,
                type: 'ATRASO',
                severity: macroStatus.code === 'critico' ? 'HIGH' : 'MEDIUM',
                title: t('dashboard_page.notification_project_status_title', { status: macroStatus.label }),
                message: t('dashboard_page.notification_project_status_message', {
                    health: metrics.healthScore.toFixed(1),
                    gap: metrics.gapPercent.toFixed(1),
                }),
                sourceTab: 'dashboard',
                metadata: {
                    status: macroStatus.code,
                    healthScore: metrics.healthScore,
                    gapPercent: metrics.gapPercent,
                    periodKey,
                },
            });
        }
    }, [filteredProjects, macroStatus, metrics.healthScore, metrics.gapPercent, dateRange.start, dateRange.end, addNotification, t]);

    const totalSuitePages = Math.max(1, Math.ceil(suiteRows.length / suitePageSize));
    const paginatedSuiteRows = suiteRows.slice((suitePage - 1) * suitePageSize, suitePage * suitePageSize);

    // Dynamic tick interval: show ~10 labels regardless of data length
    const burnupTickInterval = useMemo(() => {
        const len = burnupData.length;
        if (len <= 15) return 0;
        return Math.ceil(len / 10) - 1;
    }, [burnupData.length]);

    if (viewMode === 'dashboard' && filteredProjects.length === 0) {
        return (
            <div className="flex flex-col gap-6 h-full px-4 py-6">
                <div className="glass-panel rounded-2xl p-6 text-[var(--text-secondary)]">
                    {t('dashboard_page.select_at_least_one_project')}
                </div>
            </div>
        );
    }

    return (
        <>
            <div id="dashboard-content" className="ui-page gap-4 overflow-y-auto custom-scrollbar">
            {/* Header */}
            <div className="glass-panel rounded-2xl p-4 border border-white/10 grid grid-cols-1 xl:grid-cols-4 gap-3">
                <div className="xl:col-span-3">
                    <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight break-words">
                        {t('dashboard_page.status_report_qa')}: {title}
                    </h1>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[var(--text-secondary)] text-xs mt-1">
                        <span>{t('dashboard_page.phase')} - {filteredProjects.length === 1 ? filteredProjects[0].fase : t('dashboard_page.multi_project')}</span>
                        <span>{t('dashboard_page.date')}: {new Date().toLocaleDateString(dateLocale)}</span>
                    </div>
                </div>
                <button
                    onClick={() => {
                        const file = `Dashboard-QA-${new Date().toISOString().slice(0, 10)}.pdf`;
                        exportToPDF('dashboard-content', file);
                    }}
                    className="ui-btn-primary rounded-xl px-4 py-2 h-fit self-start xl:justify-self-end flex items-center justify-center gap-2 text-xs"
                >
                    <Download size={18} />
                    {t('dashboard_page.export_pdf')}
                </button>
            </div>

            {subTab !== 'daily-status' && (
            <div className="glass-panel rounded-2xl overflow-hidden border border-white/10 p-0">
                <button
                    type="button"
                    onClick={() => setKpiOpen(o => !o)}
                    className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
                >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{t('dashboard_page.kpi_section_title') || 'Métricas & KPIs'}</span>
                    <ChevronDown size={16} className={`text-[var(--text-secondary)] transition-transform duration-200 ${kpiOpen ? 'rotate-180' : ''}`} />
                </button>
            {kpiOpen && (
            <div className="border-t border-white/10 px-4 pb-4 pt-3 flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    {kpiOrder.map((kpiKey) => {
                        const kpi = topKpiMap[kpiKey];
                        if (!kpi) return null;
                        return (
                            <ExecutiveKpiCard
                                key={kpiKey}
                                label={kpi.label}
                                value={kpi.value}
                                accent={kpi.accent}
                                className="min-h-[96px] border border-white/10"
                                visual={
                                    <div className="flex items-center justify-center">
                                        <Kpi2dIllustration kind={kpi.illustration} />
                                    </div>
                                }
                                numericOnly
                            />
                        );
                    })}
                </div>
                {/* Linha 1 - full width: 5 donut cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-10 gap-3">
                    <div className="relative h-full xl:col-span-2 min-h-[272px]">
                        <HealthExecutiveCard
                            label={t('dashboard_page.status')}
                            icon={effectiveStatus.icon}
                            status={effectiveStatus.label}
                            tone={effectiveStatus.tone}
                            subValue={`${metrics.healthScore.toFixed(1)}%`}
                            className="h-full"
                        />
                        <button
                            onClick={() => setIsEditingStatus((p) => !p)}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/20 hover:bg-white/35 text-white hover:text-white transition-all border border-white/20"
                            title="Alterar status manualmente"
                        >
                            <Edit3 size={12} />
                        </button>
                        {isEditingStatus && (
                            <>
                                <div
                                    className="fixed inset-0 z-[149]"
                                    onClick={() => setIsEditingStatus(false)}
                                />
                                <div className="absolute top-10 right-2 z-[150] rounded-xl shadow-2xl p-2 flex flex-col gap-1 min-w-[190px]"
                                    style={{ background: 'var(--surface)', border: '1px solid var(--card-border)' }}
                                >
                                    <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider px-2 pt-1 pb-2 border-b border-[var(--card-border)]">
                                        Status do Projeto
                                    </p>
                                    {([
                                        { code: 'prazo',    dot: 'bg-emerald-500' },
                                        { code: 'risco',    dot: 'bg-yellow-400' },
                                        { code: 'critico',  dot: 'bg-red-500' },
                                        { code: 'impedido', dot: 'bg-red-700' },
                                        { code: 'concluido',dot: 'bg-blue-500' },
                                    ] as { code: StatusCode; dot: string }[]).map(({ code, dot }) => {
                                        const s = statusByCode[code];
                                        const isActive = effectiveStatus.code === code;
                                        return (
                                            <button
                                                key={code}
                                                onClick={() => saveStatusOverride(code)}
                                                className={`flex items-center gap-2.5 text-sm px-3 py-2 rounded-lg text-left transition-all font-semibold w-full ${
                                                    isActive
                                                        ? 'bg-[var(--card-border)] text-[var(--text-primary)]'
                                                        : 'hover:bg-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                                }`}
                                            >
                                                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dot}`} />
                                                {s.label}
                                                {isActive && <span className="ml-auto text-[10px] opacity-60">✓</span>}
                                            </button>
                                        );
                                    })}
                                    {statusOverride && (
                                        <button
                                            onClick={() => saveStatusOverride(null)}
                                            className="flex items-center gap-2 text-[11px] text-amber-400 hover:text-amber-300 px-3 py-1.5 mt-1 border-t border-[var(--card-border)] transition-colors"
                                        >
                                            ↺ Restaurar automático
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                    <DonutKpiCard
                        label={t('dashboard_page.chart_planned_vs_realized')}
                        centerValue={`${metrics.realPercent.toFixed(1)}%`}
                        data={plannedVsExecutedDonutData}
                        accent="sky"
                        className="xl:col-span-2 min-h-[272px]"
                        featured
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.defects_by_severity')}
                        centerValue={formatInt(metrics.criticalBugs + metrics.highBugs, dateLocale)}
                        data={severityDonutData}
                        accent="rose"
                        className="xl:col-span-2 min-h-[272px]"
                        featured
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.execution_status')}
                        centerValue={formatInt(metrics.totalExecuted, dateLocale)}
                        data={executionStatusCompactDonutData}
                        accent="indigo"
                        className="xl:col-span-2 min-h-[272px]"
                        featured
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.kpi_total_impacts_percent')}
                        centerValue={`${metrics.impactPercent.toFixed(1)}%`}
                        data={impactSplitDonutData}
                        accent="amber"
                        className="xl:col-span-2 min-h-[272px]"
                        featured
                    />
                </div>

                {/* Linhas 3+4 à esquerda e Pontos Importantes à direita */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
                    <div className="xl:col-span-9 flex flex-col gap-3">
                        {/* Linha A — Indicadores percentuais */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_plan_percent')} value={`${metrics.planPercent.toFixed(1)}%`} accent="indigo" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_gap')} value={`${metrics.gapPercent.toFixed(1)}%`} valueClass={metrics.gapPercent > 0 ? 'text-rose-500' : 'text-emerald-500'} accent={metrics.gapPercent > 0 ? 'rose' : 'emerald'} className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_total_impacts_percent')} value={`${metrics.impactPercent.toFixed(1)}%`} accent="amber" className="h-full min-h-[100px]" numericOnly compact />
                        </div>

                        {/* Linha B — Escopo de execução */}
                        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_planned')} value={formatInt(metrics.totalPlanned, dateLocale)} accent="slate" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_finished')} value={formatInt(metrics.totalExecuted, dateLocale)} accent="sky" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_released')} value={formatInt(metrics.totalReleased, dateLocale)} accent="emerald" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_not_released_short')} value={formatInt(metrics.totalNotReleased, dateLocale)} accent="indigo" className="h-full min-h-[100px]" numericOnly compact />
                        </div>

                        {/* Linha C — Falhas e qualidade */}
                        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                            <ExecutiveKpiCard label={t('dashboard_page.stat_fail')} value={formatInt(metrics.totalFailed, dateLocale)} accent="rose" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_blocked_short')} value={formatInt(metrics.totalBlocked, dateLocale)} accent="amber" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_in_execution_short')} value={formatInt(metrics.totalInExec, dateLocale)} accent="cyan" className="h-full min-h-[100px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_replan')} value={formatInt(metrics.replan, dateLocale)} accent="slate" className="h-full min-h-[100px]" numericOnly compact />
                        </div>
                    </div>

                    {/* Pontos importantes alinhado com linhas 3 e 4 */}
                    <div className="xl:col-span-3 glass-panel rounded-2xl p-3 border border-white/10 flex flex-col">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-bold text-[var(--text-primary)]">{t('dashboard_page.important_points')}</h3>
                            {focusedProject ? (
                                <button
                                    onClick={() => (isEditingPoints ? saveImportantPoints() : setIsEditingPoints(true))}
                                    className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 hover:bg-white/5 text-[var(--text-primary)] transition-all flex items-center gap-1"
                                >
                                    {isEditingPoints ? <Save size={14} /> : <Edit3 size={14} />}
                                    {isEditingPoints ? t('common.save') : t('common.edit')}
                                </button>
                            ) : null}
                        </div>
                        <p className="text-[10px] text-[var(--text-secondary)] mb-2">
                            {t('dashboard_page.project')}: <strong className="text-[var(--text-primary)]">{focusedProject?.nome_projeto || 'N/A'}</strong>
                            {importantMeta ? (
                                <>
                                    {' '}• {t('dashboard_page.last_edited_at')} {new Date(importantMeta.updatedAt).toLocaleString(dateLocale)} {t('dashboard_page.by')} {importantMeta.updatedBy}
                                </>
                            ) : null}
                        </p>

                        {isEditingPoints ? (
                            <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden flex-1 min-h-0 flex flex-col">
                                <MarkdownToolbar textareaRef={pointsRef} value={importantPoints} onChange={setImportantPoints} />
                                <textarea
                                    ref={pointsRef}
                                    value={importantPoints}
                                    onChange={(e) => setImportantPoints(e.target.value)}
                                    className="w-full flex-1 min-h-[180px] p-3 bg-transparent text-xs text-[var(--text-primary)] resize-none focus:outline-none leading-relaxed"
                                />
                            </div>
                        ) : (
                            <div className="bg-white/5 rounded-xl border border-white/5 p-3 text-xs text-[var(--text-secondary)] prose prose-pink light:prose-slate max-w-none flex-1 min-h-[180px] overflow-auto custom-scrollbar">
                                <ReactMarkdown>{importantPoints}</ReactMarkdown>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            )}
            </div>
            )}

            {subTab !== 'daily-status' && (
            <div className="glass-panel rounded-2xl overflow-hidden border border-white/10 p-0">
                <button
                    type="button"
                    onClick={() => setSuiteTableOpen(o => !o)}
                    className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
                >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{t('dashboard_page.suite_evolution')}</span>
                    <ChevronDown size={16} className={`text-[var(--text-secondary)] transition-transform duration-200 ${suiteTableOpen ? 'rotate-180' : ''}`} />
                </button>
            {suiteTableOpen && (
            <div className="border-t border-white/10 p-4">
                <div className="overflow-x-auto">
                    <table className="w-full text-[12px]">
                        <thead>
                            <tr className="text-left text-[var(--text-secondary)] border-b border-white/10">
                                <th className="py-2 pr-3 min-w-[220px]">{t('dashboard_page.table_suite')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.status')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.stat_total_cts')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.stat_executed')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.stat_pass')}</th>
                                <th className="py-2 pr-3 text-center">{t('execution_page.status_na')}</th>
                                <th className="py-2 pr-3 text-center">{t('execution_page.status_canceled')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.stat_fail')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.kpi_blocked_short')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.kpi_in_execution_short')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.kpi_released')}</th>
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.kpi_not_released_short')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedSuiteRows.map((row) => {
                                return (
                                    <tr key={row.suite.id} className="border-b border-white/5">
                                        <td className="py-2 pr-3 text-[var(--text-primary)]">{row.suite.nome}</td>
                                        <td className="py-2 pr-3 text-center">
                                            <StatusBadge status={row.status} />
                                        </td>
                                        <td className="py-2 pr-3 text-center text-[var(--text-primary)]">{row.suite.total_cts}</td>
                                        <td className="py-2 pr-3 text-center text-[var(--text-primary)]">{row.executed}</td>
                                        <td className="py-2 pr-3 text-center text-emerald-400">{row.passed}</td>
                                        <td className="py-2 pr-3 text-center text-amber-300">{row.na}</td>
                                        <td className="py-2 pr-3 text-center text-slate-300">{row.canceled}</td>
                                        <td className="py-2 pr-3 text-center text-rose-400">{row.failed}</td>
                                        <td className="py-2 pr-3 text-center text-orange-400">{row.blocked}</td>
                                        <td className="py-2 pr-3 text-center text-blue-400">{row.inExec}</td>
                                        <td className="py-2 pr-3 text-center text-green-400">{row.released}</td>
                                        <td className="py-2 pr-3 text-center text-indigo-400">{row.notReleased}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <PaginationBar
                    currentPage={suitePage}
                    totalPages={totalSuitePages}
                    totalItems={suiteRows.length}
                    pageSize={suitePageSize}
                    pageSizeOptions={[5, 10, 20]}
                    onPageChange={setSuitePage}
                    onPageSizeChange={(s) => { setSuitePageSize(s); setSuitePage(1); }}
                    itemLabel="suíte"
                    className="px-0 border-t border-white/10"
                />
            </div>
            )}
            </div>
            )}

            {subTab !== 'daily-status' && (
            <div className="glass-panel rounded-2xl overflow-hidden border border-white/10 p-0">
                <button
                    type="button"
                    onClick={() => setChartsOpen(o => !o)}
                    className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
                >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{t('dashboard_page.chart_planned_vs_realized')}</span>
                    <ChevronDown size={16} className={`text-[var(--text-secondary)] transition-transform duration-200 ${chartsOpen ? 'rotate-180' : ''}`} />
                </button>
            {chartsOpen && (
            <div className="border-t border-white/10 p-4 flex flex-col gap-4">
            <ChartCard title={t('dashboard_page.chart_planned_vs_realized')}>
                <ResponsiveContainer width="100%" height={420}>
                    <AreaChart data={burnupData}>
                        <defs>
                            <linearGradient id="realizedFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--sidebar-border)" vertical={false} />
                        <XAxis dataKey="name" stroke="var(--text-secondary)" interval={burnupTickInterval} angle={-40} textAnchor="end" height={55} tick={{ fontSize: 11 }} />
                        <YAxis stroke="var(--text-secondary)" domain={[0, 100]} />
                        <Tooltip
                            labelFormatter={(_, payload) => {
                                const row = payload?.[0]?.payload as { fullDate?: string } | undefined;
                                return row?.fullDate || '';
                            }}
                            contentStyle={{ backgroundColor: 'var(--sidebar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 10 }}
                        />
                        <Line type="monotone" dataKey="planejado" stroke="#94A3B8" strokeWidth={2.5} dot={false} name={t('dashboard_page.plan_percent_short')} />
                        <Area type="monotone" dataKey="realizado" stroke="#3B82F6" strokeWidth={3} fill="url(#realizedFill)" name={t('dashboard_page.real_percent_short')} />
                    </AreaChart>
                </ResponsiveContainer>
            </ChartCard>

            {subTab === 'overview' && (
            <div className="grid grid-cols-1 gap-4">
                <ChartCard title={t('dashboard_page.chart_weekly_evolution')}>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={weeklyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--sidebar-border)" vertical={false} />
                            <XAxis dataKey="name" stroke="var(--text-secondary)" />
                            <YAxis stroke="var(--text-secondary)" />
                            <Tooltip contentStyle={{ backgroundColor: 'var(--sidebar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 10 }} />
                            <Legend />
                            <Bar dataKey="total" fill="#94A3B8" name={t('dashboard_page.total_scenarios')} radius={[6, 6, 0, 0]} />
                            <Bar dataKey="finalizados" fill="#10B981" name={t('dashboard_page.kpi_finished')} radius={[6, 6, 0, 0]} />
                            <Bar dataKey="pendentes" fill="#F97316" name={t('dashboard_page.pending')} radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
                <ChartCard title={t('dashboard_page.execution_status')}>
                    <PieWithLegend data={executionStatusPieData} totalLabel={t('common.execution')} />
                </ChartCard>
                <ChartCard title={t('dashboard_page.defects_by_severity')}>
                    <PieWithLegend data={severityDonutData} totalLabel={t('common.bugs')} />
                </ChartCard>
                <ChartCard title={t('dashboard_page.bugs_by_front')}>
                    <PieWithLegend data={bugsByFrontData} totalLabel={t('common.bugs')} />
                </ChartCard>
                <ChartCard title={t('dashboard_page.bugs_by_status')}>
                    <PieWithLegend data={bugsByStatusData} totalLabel={t('common.bugs')} />
                </ChartCard>
                <ChartCard title={t('dashboard_page.bugs_by_tech_category')}>
                    <PieWithLegend data={bugsByCategoryData} totalLabel={t('common.bugs')} />
                </ChartCard>
            </div>
            </div>
            )}
            </div>
            )}
            {subTab === 'daily-status' && (
            <div className="glass-panel rounded-2xl overflow-hidden border border-white/10 p-0">
                <button
                    type="button"
                    onClick={() => setDailyStatusOpen(o => !o)}
                    className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
                >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{t('dashboard_page.daily_status_title') || 'Status Diário'}</span>
                    <ChevronDown size={16} className={`text-[var(--text-secondary)] transition-transform duration-200 ${dailyStatusOpen ? 'rotate-180' : ''}`} />
                </button>
            {dailyStatusOpen && (
            <div className="border-t border-white/10 p-4">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <DailyStatusBoard projectId={focusedProject?.id} />
                    <div className="glass-panel rounded-2xl p-4 border border-white/10">
                        <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2">Resumo Executivo do Dia</h3>
                        <p className="text-xs text-[var(--text-secondary)] mb-3">
                            Finalizado = Passed + N/A + Cancelado | % Realizado sobre o total global.
                        </p>
                        <ul className="list-disc pl-5 text-sm text-[var(--text-primary)] space-y-1">
                            <li>Total de cenários: {formatInt(metrics.totalCTs, dateLocale)}</li>
                            <li>Finalizado hoje (passado + N/A + cancelado): {formatInt(metrics.totalFinished, dateLocale)}</li>
                            <li>Defeitos críticos: {formatInt(metrics.criticalBugs, dateLocale)}</li>
                            <li>GAP execução: {metrics.gapPercent.toFixed(1)}%</li>
                        </ul>
                    </div>
                    <div className="xl:col-span-2 glass-panel rounded-2xl p-4 border border-white/10">
                        <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">Performance Individual (Hoje)</h3>
                        {individualPerformanceToday.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">Sem execução registrada hoje para os integrantes.</p>
                        ) : (
                            <div className="space-y-2">
                                {individualPerformanceToday.map((row) => (
                                    <div key={row.name} className="flex items-center justify-between text-sm">
                                        <span className="text-[var(--text-primary)] truncate">{row.name}</span>
                                        <span className="font-semibold text-orange-400">{formatInt(row.executed, dateLocale)} CTs</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            )}
            </div>
            )}
            </div>
        </>
    );
}

