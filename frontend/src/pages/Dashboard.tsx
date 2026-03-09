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
import { Download, Edit3, Save, ChevronLeft, ChevronRight } from 'lucide-react';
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
const SUITES_PER_PAGE = 5;

const isCriticalBug = (bug: { severidade?: string }) => bug.severidade === 'Crítico';
const formatInt = (value: number, locale: string) => value.toLocaleString(locale);

export default function Dashboard() {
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
    const [importantPoints, setImportantPoints] = useState('');
    const [importantMeta, setImportantMeta] = useState<{ updatedAt: string; updatedBy: string } | null>(null);
    const [suitePage, setSuitePage] = useState(1);
    const pointsRef = useRef<HTMLTextAreaElement>(null);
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
        const bugsDevPercent = totalCTs > 0 ? (totalBugs / totalCTs) * 100 : 0;
        const impactingBugs = criticalBugs + highBugs;
        const impactPercent = totalBugs > 0 ? (impactingBugs / totalBugs) * 100 : 0;
        const replan = filteredProjects.reduce((acc, p) => acc + (p.qtd_replanejamento || 0), 0);

        const docsCompleteCount = filteredSuites.filter((s) => Boolean(s.data_inicio && s.data_fim && s.total_cts > 0)).length;
        const docsPartialCount = filteredSuites.filter((s) =>
            Boolean((s.data_inicio || s.data_fim || s.total_cts > 0) && !(s.data_inicio && s.data_fim && s.total_cts > 0))
        ).length;
        const docsPendingCount = Math.max(filteredSuites.length - docsCompleteCount - docsPartialCount, 0);
        const docsCoverageRaw = filteredSuites.length > 0
            ? (docsCompleteCount / filteredSuites.length) * 100
            : 0;
        return {
            totalCTs,
            totalPlanned,
            totalExecuted: calc.executedForProgress,
            totalPassed,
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
            realPercent: calc.realPercent,
            gapPercent: calc.gapPercent,
            replan,
            docsCoverageRaw,
            docsCompleteCount,
            docsPartialCount,
            docsPendingCount,
        };
    }, [filteredSuites, filteredDailyPlans, filteredBugs, filteredProjects, t]);

    const title = filteredProjects.length === 1
        ? `${clients.find((c) => c.id === filteredProjects[0].cliente_id)?.nome || ''} - ${filteredProjects[0].nome_projeto}`
        : `${t('dashboard_page.title_dashboard')} - ${filteredProjects.length} ${t('dashboard_page.projects_label')}`;

    const burnupData = useMemo(() => {
        if (filteredDailyPlans.length === 0) return [];
        const totalCTs = filteredSuites.reduce((acc, suite) => acc + (suite.total_cts || 0), 0);
        const perDay = new Map<string, { planned: number; realized: number }>();
        filteredDailyPlans.forEach((p) => {
            const row = perDay.get(p.data) || { planned: 0, realized: 0 };
            perDay.set(p.data, {
                planned: row.planned + (p.planejado || 0),
                realized: row.realized + (p.passado || 0) + (p.falha || 0),
            });
        });

        let cPlan = 0;
        let cReal = 0;
        return Array.from(perDay.entries())
            .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
            .map(([date, v]) => {
                cPlan += v.planned;
                cReal += v.realized;
                const plannedPct = totalCTs > 0 ? (cPlan / totalCTs) * 100 : 0;
                const realPct = totalCTs > 0 ? (cReal / totalCTs) * 100 : 0;
                return {
                    name: new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                    fullDate: new Date(date).toLocaleDateString(dateLocale, { day: '2-digit', month: '2-digit', year: '2-digit' }),
                    planejado: Number(Math.min(100, plannedPct).toFixed(1)),
                    realizado: Number(Math.min(100, realPct).toFixed(1)),
                };
            });
    }, [filteredDailyPlans, filteredSuites, dateLocale]);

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
            const realized = (p.passado || 0) + (p.falha || 0);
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
                executed: calc.executedForProgress,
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

    const totalSuitePages = Math.max(1, Math.ceil(suiteRows.length / SUITES_PER_PAGE));
    const paginatedSuiteRows = suiteRows.slice((suitePage - 1) * SUITES_PER_PAGE, suitePage * SUITES_PER_PAGE);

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
            <div id="dashboard-content" className="flex flex-col gap-1 h-full px-3 py-2 overflow-y-auto custom-scrollbar">
            {/* Header */}
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-1">
                <div className="xl:col-span-3 p-1">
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
                    className="ui-btn-primary rounded-xl px-3 py-1.5 h-fit self-start flex items-center justify-center gap-2 text-xs"
                >
                    <Download size={18} />
                    {t('dashboard_page.export_pdf')}
                </button>
            </div>

            {/* KPI + Pontos importantes */}
            <div className="flex flex-col gap-2">
                {/* Linha 1 - full width: 5 donut cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-10 gap-2">
                    <HealthExecutiveCard
                        label={t('dashboard_page.status')}
                        icon={macroStatus.icon}
                        status={macroStatus.label}
                        tone={macroStatus.tone}
                        subValue={`${metrics.healthScore.toFixed(1)}%`}
                        className="h-full xl:col-span-2 min-h-[286px]"
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.chart_planned_vs_realized')}
                        centerValue={`${metrics.realPercent.toFixed(1)}%`}
                        data={plannedVsExecutedDonutData}
                        accent="sky"
                        className="xl:col-span-2 min-h-[286px]"
                        featured
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.defects_by_severity')}
                        centerValue={formatInt(metrics.totalBugs, dateLocale)}
                        data={severityDonutData}
                        accent="rose"
                        className="xl:col-span-2 min-h-[286px]"
                        featured
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.execution_status')}
                        centerValue={formatInt(metrics.totalExecuted, dateLocale)}
                        data={executionStatusCompactDonutData}
                        accent="indigo"
                        className="xl:col-span-2 min-h-[286px]"
                        featured
                    />
                    <DonutKpiCard
                        label={t('dashboard_page.kpi_total_impacts_percent')}
                        centerValue={`${metrics.impactPercent.toFixed(1)}%`}
                        data={impactSplitDonutData}
                        accent="amber"
                        className="xl:col-span-2 min-h-[286px]"
                        featured
                    />
                </div>

                {/* Linhas 3+4 à esquerda e Pontos Importantes à direita */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-2 items-stretch">
                    <div className="xl:col-span-9 flex flex-col gap-2">
                        {/* Linha 3 */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
                            <ExecutiveKpiCard label={t('dashboard_page.stat_total_cts')} value={formatInt(metrics.totalCTs, dateLocale)} accent="violet" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_planned')} value={formatInt(metrics.totalPlanned, dateLocale)} accent="slate" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_finished')} value={formatInt(metrics.totalExecuted, dateLocale)} accent="sky" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_released')} value={formatInt(metrics.totalReleased, dateLocale)} accent="emerald" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_not_released_short')} value={formatInt(metrics.totalNotReleased, dateLocale)} accent="indigo" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.stat_fail')} value={formatInt(metrics.totalFailed, dateLocale)} accent="rose" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_qa_coverage')} value={`${metrics.realPercent.toFixed(1)}%`} accent="cyan" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.stat_documentation')} value={`${metrics.docsCoverageRaw.toFixed(0)}%`} accent="emerald" className="h-full min-h-[66px]" numericOnly compact />
                        </div>

                        {/* Linha 4 */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_plan_percent')} value={`${metrics.planPercent.toFixed(1)}%`} accent="indigo" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_real_percent')} value={`${metrics.realPercent.toFixed(1)}%`} accent="sky" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_gap')} value={`${metrics.gapPercent.toFixed(1)}%`} valueClass={metrics.gapPercent > 0 ? 'text-rose-500' : 'text-emerald-500'} accent={metrics.gapPercent > 0 ? 'rose' : 'emerald'} className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_blocked_short')} value={formatInt(metrics.totalBlocked, dateLocale)} accent="amber" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_in_execution_short')} value={formatInt(metrics.totalInExec, dateLocale)} accent="cyan" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_bugs_dev_percent')} value={`${metrics.bugsDevPercent.toFixed(1)}%`} accent="rose" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_replan')} value={formatInt(metrics.replan, dateLocale)} accent="slate" className="h-full min-h-[66px]" numericOnly compact />
                            <ExecutiveKpiCard label={t('dashboard_page.kpi_total_impacts_percent')} value={`${metrics.impactPercent.toFixed(1)}%`} accent="amber" className="h-full min-h-[66px]" numericOnly compact />
                        </div>
                    </div>

                    {/* Pontos importantes alinhado com linhas 3 e 4 */}
                    <div className="xl:col-span-3 glass-panel rounded-2xl p-1.5 border border-white/10 flex flex-col">
                        <div className="flex items-center justify-between mb-1">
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
                        <p className="text-[10px] text-[var(--text-secondary)] mb-1">
                            {t('dashboard_page.project')}: <strong className="text-[var(--text-primary)]">{focusedProject?.nome_projeto || 'N/A'}</strong>
                            {importantMeta ? (
                                <>
                                    {' '}• {t('dashboard_page.last_edited_at')} {new Date(importantMeta.updatedAt).toLocaleString(dateLocale)} {t('dashboard_page.by')} {importantMeta.updatedBy}
                                </>
                            ) : null}
                        </p>

                        {isEditingPoints ? (
                            <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden flex-1 min-h-0">
                                <MarkdownToolbar textareaRef={pointsRef} value={importantPoints} onChange={setImportantPoints} />
                                <textarea
                                    ref={pointsRef}
                                    value={importantPoints}
                                    onChange={(e) => setImportantPoints(e.target.value)}
                                    className="w-full h-full min-h-[90px] p-2 bg-transparent text-xs text-[var(--text-primary)] resize-y focus:outline-none"
                                />
                            </div>
                        ) : (
                            <div className="bg-white/5 rounded-xl border border-white/5 p-2 text-xs text-[var(--text-secondary)] prose prose-pink light:prose-slate max-w-none flex-1 min-h-0 overflow-auto custom-scrollbar">
                                <ReactMarkdown>{importantPoints}</ReactMarkdown>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Evolução por suíte com paginação */}
            <div className="glass-panel rounded-2xl p-3">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">{t('dashboard_page.suite_evolution')}</h3>
                    {totalSuitePages > 1 ? (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setSuitePage((p) => Math.max(1, p - 1))}
                                disabled={suitePage === 1}
                                className="p-1 rounded-lg border border-white/10 disabled:opacity-40 hover:bg-white/5"
                            >
                                <ChevronLeft size={14} />
                            </button>
                            <span className="text-[11px] text-[var(--text-secondary)]">{t('dashboard_page.page_of', { page: suitePage, total: totalSuitePages })}</span>
                            <button
                                onClick={() => setSuitePage((p) => Math.min(totalSuitePages, p + 1))}
                                disabled={suitePage === totalSuitePages}
                                className="p-1 rounded-lg border border-white/10 disabled:opacity-40 hover:bg-white/5"
                            >
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    ) : null}
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-[11px]">
                        <thead>
                            <tr className="text-left text-[var(--text-secondary)] border-b border-white/10">
                                <th className="py-2 pr-3 min-w-[220px]">{t('dashboard_page.table_suite')}</th>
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
                                <th className="py-2 pr-3 text-center">{t('dashboard_page.status')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedSuiteRows.map((row) => {
                                return (
                                    <tr key={row.suite.id} className="border-b border-white/5">
                                        <td className="py-2 pr-3 text-[var(--text-primary)]">{row.suite.nome}</td>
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
                                        <td className="py-2 pr-3 text-center">
                                            <StatusBadge status={row.status} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Gráficos */}
            <ChartCard title={t('dashboard_page.chart_planned_vs_realized')}>
                <ResponsiveContainer width="100%" height={360}>
                    <AreaChart data={burnupData}>
                        <defs>
                            <linearGradient id="realizedFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--sidebar-border)" vertical={false} />
                        <XAxis dataKey="name" stroke="var(--text-secondary)" interval={0} angle={-30} textAnchor="end" height={50} />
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
        </>
    );
}

