import { useState, useMemo, useEffect } from 'react';
import {
    Bug as BugIcon,
    Bell,
    Plus,
    Edit2,
    Trash2,
    PieChart as PieChartIcon,
    FileText,
    AlertCircle,
    CheckCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { differenceInHours, parseISO } from 'date-fns';
import type { Bug, BugSeverity, BugStatus } from '../types';
import { exportToPDF } from '../services/ExportService';
import { apiGetProjectUsers } from '../services/api';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { BugFormModal } from '../components/bugs/BugFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { toast } from 'sonner';

const COLORS = {
    severidade: {
        'Crítico': '#ef4444',
        'Alto': '#f97316',
        'Médio': '#f59e0b',
        'Baixo': '#10b981'
    },
    status: {
        'Novo': '#3b82f6',
        'Em Correção': '#f59e0b',
        'Dúvida': '#8b5cf6',
        'Re-teste': '#06b6d4',
        'Fechado': '#10b981',
        'Não é Defeito': '#64748b',
        'Duplicado': '#ef4444',
        'Aberto': '#3b82f6',
        'Validar': '#06b6d4',
        'Reaberto': '#ef4444',
        'Concluído': '#10b981',
        'Cancelado': '#64748b'
    }
};

interface BugsProps {
    mode?: 'bugs' | 'impacts';
}

export default function Bugs({ mode = 'bugs' }: BugsProps) {
    const { t } = useTranslation();
    const { activeProjectId, bugs, deleteBug, projects, suites } = useData();
    const { profile } = useAuth();
    const { addNotification: _addNotification } = useNotifications();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingBug, setEditingBug] = useState<Bug | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [pendingDraft, setPendingDraft] = useState<{ suiteId: string; suiteName: string } | null>(null);
    const [isPendingFlowActive, setIsPendingFlowActive] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const BUGS_PER_PAGE = 10;
    const [projectUserEmails, setProjectUserEmails] = useState<string[]>([]);
    const [confirmDeleteBugId, setConfirmDeleteBugId] = useState<string | null>(null);

    const openCreateBugForm = (clearPendingDraft: boolean = true) => {
        if (clearPendingDraft) setPendingDraft(null);
        setIsPendingFlowActive(false);
        setEditingBug(null);
        setIsFormOpen(true);
    };

    const openEditBugForm = (bug: Bug, keepPendingFlow: boolean = false) => {
        setPendingDraft(null);
        if (!keepPendingFlow) setIsPendingFlowActive(false);
        setEditingBug(bug);
        setIsFormOpen(true);
    };

    // Active project and client info
    const activeProject = projects.find(p => p.id === activeProjectId);
    const isAdmin = profile?.role === 'Admin';
    const canDelete = isAdmin;

    useEffect(() => {
        const rawDraft = sessionStorage.getItem('pending-bug-draft');
        if (!rawDraft || !activeProjectId) return;

        try {
            const draft = JSON.parse(rawDraft) as { suiteId: string; suiteName: string; projectId?: string };
            if (draft.projectId && draft.projectId !== activeProjectId) return;

            setPendingDraft({ suiteId: draft.suiteId, suiteName: draft.suiteName });
            openCreateBugForm(false);
            sessionStorage.removeItem('pending-bug-draft');
        } catch {
            sessionStorage.removeItem('pending-bug-draft');
        }
    }, [activeProjectId]);

    useEffect(() => {
        const fetchProjectUsers = async () => {
            if (!activeProjectId) {
                setProjectUserEmails([]);
                return;
            }

            try {
                const users = await apiGetProjectUsers(activeProjectId);
                const emails = users.map((u) => u.email).filter(Boolean);
                setProjectUserEmails(emails.length > 0 ? emails : (profile?.email ? [profile.email] : []));
            } catch {
                setProjectUserEmails(profile?.email ? [profile.email] : []);
            }
        };

        void fetchProjectUsers();
    }, [activeProjectId, profile?.email]);

    const projectBugs = useMemo(() => {
        let filtered = bugs.filter(b => b.projeto_id === activeProjectId);

        // Search filter
        if (searchTerm) {
            filtered = filtered.filter(b => 
                b.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                b.issue_key.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        return filtered;
    }, [bugs, activeProjectId, searchTerm]);

    const incompleteProjectBugs = useMemo(
        () => bugs.filter((b) => b.projeto_id === activeProjectId && !b.status_completude),
        [bugs, activeProjectId]
    );

    const orderedProjectBugs = useMemo(() => {
        return [...projectBugs].sort((a, b) => {
            const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
            const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
            if (bTime !== aTime) return bTime - aTime; // mais recentes primeiro
            return a.issue_key.localeCompare(b.issue_key, 'pt-BR');
        });
    }, [projectBugs]);

    const totalPages = Math.max(1, Math.ceil(orderedProjectBugs.length / BUGS_PER_PAGE));
    const paginatedProjectBugs = useMemo(
        () => orderedProjectBugs.slice((currentPage - 1) * BUGS_PER_PAGE, currentPage * BUGS_PER_PAGE),
        [orderedProjectBugs, currentPage]
    );

    const severityData = useMemo(() => {
        const counts: Record<string, number> = {};
        projectBugs.forEach(b => counts[b.severidade] = (counts[b.severidade] || 0) + 1);
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [projectBugs]);

    const statusData = useMemo(() => {
        const counts: Record<string, number> = {};
        projectBugs.forEach(b => counts[b.status] = (counts[b.status] || 0) + 1);
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [projectBugs]);

    const bugMetrics = useMemo(() => {
        const resolvedBugs = projectBugs.filter(
            (b) => (b.status === 'Fechado' || b.status === 'Concluído') && b.resolved_at
        );
        const activeBugs = projectBugs.filter(
            (b) => b.status !== 'Fechado' && b.status !== 'Concluído'
        );
        const incompleteBugs = incompleteProjectBugs;

        const mttrHours = resolvedBugs.length > 0
            ? resolvedBugs.reduce((acc, b) => acc + differenceInHours(parseISO(b.resolved_at!), parseISO(b.created_at)), 0) / resolvedBugs.length
            : 0;

        const avgAgingHours = activeBugs.length > 0
            ? activeBugs.reduce((acc, b) => acc + differenceInHours(new Date(), parseISO(b.created_at)), 0) / activeBugs.length
            : 0;

        return {
            mttr: mttrHours > 24 ? `${(mttrHours / 24).toFixed(1)}d` : `${mttrHours.toFixed(0)}h`,
            aging: avgAgingHours > 24 ? `${(avgAgingHours / 24).toFixed(1)}d` : `${avgAgingHours.toFixed(0)}h`,
            resolvedCount: resolvedBugs.length,
            activeCount: activeBugs.length,
            incompleteCount: incompleteBugs.length
        };
    }, [projectBugs, incompleteProjectBugs]);

    const handleOpenPendingAlerts = () => {
        setIsPendingFlowActive(true);
        const firstIncomplete = incompleteProjectBugs[0];
        if (firstIncomplete) {
            openEditBugForm(firstIncomplete, true);
            return;
        }
        toast.info(t('bugs_page.no_pending_bugs'));
    };

    const handleDelete = (id: string) => {
        if (!canDelete) {
            toast.error(t('bugs_page.delete_access_denied'));
            return;
        }
        setConfirmDeleteBugId(id);
    };

    const doDeleteBug = () => {
        if (!confirmDeleteBugId) return;
        deleteBug(confirmDeleteBugId);
        setConfirmDeleteBugId(null);
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [activeProjectId, searchTerm, bugs.length]);

    if (!activeProjectId) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center gap-6 animate-fade-in">
                <div className="w-64 h-64 bg-blue-500/5 rounded-full flex items-center justify-center border border-blue-500/10 shadow-inner">
                    <BugIcon size={80} className="text-blue-500/20" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
                        {t('dashboard_page.empty_title')}
                    </h2>
                    <p className="text-[var(--text-secondary)] max-w-sm">
                        {t('dashboard_page.empty_subtitle')}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div id="bugs-content" className="ui-page ui-flat-shell relative">
            <div className="ui-page-header">
                <div className="min-w-0">
                    <h1 className="ui-page-title">
                        {mode === 'impacts' ? 'Controle de Falhas' : t('bugs_page.title')}
                    </h1>
                    <p className="text-sm text-[var(--text-secondary)] truncate" title={`${activeProject?.nome_projeto || ''} • ${projectBugs.length} ${t('dashboard_page.stat_defects') || 'Defeitos'}`}>
                        {activeProject?.nome_projeto} • {projectBugs.length} {t('dashboard_page.stat_defects') || 'Defeitos'}
                    </p>
                    
                </div>

                <div className="ui-toolbar">
                    <button
                        onClick={handleOpenPendingAlerts}
                        className="relative flex items-center gap-2 bg-white/5 hover:bg-white/10 text-[var(--text-primary)] px-4 py-2 rounded-xl transition-all border border-white/10"
                        title={t('bugs_page.open_next_pending_bug')}
                    >
                        <Bell size={16} className={bugMetrics.incompleteCount > 0 ? 'text-rose-500 animate-pulse' : 'text-[var(--text-secondary)]'} />
                        <span>{t('bugs_page.pending_bugs_button')}</span>
                        {bugMetrics.incompleteCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold">
                                {bugMetrics.incompleteCount}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => {
                            const filename = `Bugs-${activeProject?.nome_projeto || 'Projeto'}-${new Date().toISOString().split('T')[0]}.pdf`;
                            exportToPDF('bugs-content', filename);
                        }}
                        className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-[var(--text-primary)] px-4 py-2 rounded-xl transition-all border border-white/10"
                    >
                        <FileText size={18} />
                        {t('dashboard_page.export_pdf')}
                    </button>
                    <button
                        onClick={() => openCreateBugForm()}
                        className="ui-btn-primary flex items-center gap-2 px-6 py-2 font-bold"
                    >
                        <Plus size={18} />
                        {t('bugs_page.report_bug')}
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
                {mode === 'impacts' && (
                    <div className="glass-panel px-4 py-3 rounded-xl border border-[var(--card-border)] flex flex-col gap-0.5 min-w-[110px]">
                        <span className="text-[10px] font-semibold text-[var(--text-secondary)] tracking-wide uppercase">BUGS TOTAIS</span>
                        <span className="text-2xl font-black text-[var(--text-primary)]">{projectBugs.length}</span>
                    </div>
                )}
                <div className="glass-panel px-4 py-3 rounded-xl border border-[var(--card-border)] flex flex-col gap-0.5 min-w-[110px]">
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)] tracking-wide uppercase">{t('bugs_page.mttr_average')}</span>
                    <span className="text-2xl font-black text-[var(--text-primary)]">{bugMetrics.mttr}</span>
                </div>
                <div className="glass-panel px-4 py-3 rounded-xl border border-[var(--card-border)] flex flex-col gap-0.5 min-w-[110px]">
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)] tracking-wide uppercase">{t('bugs_page.active_aging')}</span>
                    <span className="text-2xl font-black text-[var(--text-primary)]">{bugMetrics.aging}</span>
                </div>
                <div className="glass-panel px-4 py-3 rounded-xl border border-[var(--card-border)] flex flex-col gap-0.5 min-w-[110px]">
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)] tracking-wide uppercase">{t('bugs_page.resolved')}</span>
                    <span className="text-2xl font-black text-[var(--text-primary)]">{bugMetrics.resolvedCount}</span>
                </div>
                <div className="glass-panel px-4 py-3 rounded-xl border border-[var(--card-border)] flex flex-col gap-0.5 min-w-[110px]">
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)] tracking-wide uppercase">{t('bugs_page.backlog')}</span>
                    <span className="text-2xl font-black text-[var(--text-primary)]">{bugMetrics.activeCount}</span>
                </div>
                <div
                    className="glass-panel px-4 py-3 rounded-xl border border-[var(--card-border)] flex flex-col gap-0.5 min-w-[110px]"
                    title={t('bugs_page.total_pending_bugs_title')}
                >
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)] tracking-wide uppercase">⚠️ {t('bugs_page.pending')}</span>
                    <span className="text-2xl font-black text-[var(--text-primary)]">{bugMetrics.incompleteCount}</span>
                </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col gap-8">
                <div className="flex gap-4">
                    <StandardSearchInput
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder={t('bugs_page.search_placeholder')}
                        className="flex-1"
                    />
                </div>

                <div className="ui-card border-white/5">
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-[var(--text-primary)]">{t('bugs_page.pending_for_editing')}</h4>
                        <span className="text-xs px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-400 font-semibold">
                            {t('bugs_page.pending_count', { count: incompleteProjectBugs.length })}
                        </span>
                    </div>
                    {incompleteProjectBugs.length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)]">{t('bugs_page.no_pending_now')}</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                            {incompleteProjectBugs.slice(0, 9).map((bug) => (
                                <div key={bug.id} className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 flex flex-col gap-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] font-bold text-amber-400">{bug.issue_key}</span>
                                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[var(--text-secondary)]">
                                            {bug.status}
                                        </span>
                                    </div>
                                    <p className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2 min-h-[2rem]">
                                        {bug.titulo}
                                    </p>
                                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                        {suites.find((s) => s.id === bug.suite_id)?.nome || t('bugs_page.no_suite')}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => openEditBugForm(bug, true)}
                                        className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-md border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                                    >
                                        {t('bugs_page.edit_pending')}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="ui-table-shell flex flex-col flex-1">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)]">
                        <h4 className="text-sm font-bold text-[var(--text-primary)]">{t('bugs_page.all_bugs')}</h4>
                        <span className="text-xs text-[var(--text-secondary)]">
                            {t('bugs_page.records_count', { count: orderedProjectBugs.length })}
                        </span>
                    </div>
                    <div className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/5 bg-white/5 sticky top-0 z-10 backdrop-blur-md">
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">ID / Bug</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Suíte / Frente</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide min-w-[280px]">Descrição da Falha</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Data</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Severidade</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Status</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Frente Responsável</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Responsável (e-mail)</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Categoria Técnica</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Evidência</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Completude</th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[var(--text-secondary)] tracking-wide text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {paginatedProjectBugs.map((bug) => (
                                    <tr
                                        key={bug.id}
                                        className="hover:bg-white/5 transition-colors group"
                                    >
                                        <td className="px-4 py-3 align-top">
                                            <span className="text-blue-400 font-mono text-xs">{bug.issue_key}</span>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <div className="flex flex-col">
                                                <span className="text-[var(--text-primary)] text-xs font-semibold truncate max-w-[180px]" title={suites.find(s => s.id === bug.suite_id)?.nome || '---'}>
                                                    {suites.find(s => s.id === bug.suite_id)?.nome || '---'}
                                                </span>
                                                <span className="text-[10px] text-[var(--text-secondary)]">
                                                    {bug.issue_key}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <span className="text-xs text-[var(--text-primary)] font-medium block mb-1">
                                                {bug.titulo}
                                            </span>
                                            <span className="text-[11px] text-[var(--text-secondary)] block max-w-[320px] truncate" title={bug.descricao || ''}>
                                                {bug.descricao || t('bugs_page.no_detailed_description')}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <span className="text-xs text-[var(--text-secondary)]">
                                                {bug.created_at ? new Date(bug.created_at).toLocaleDateString('pt-BR') : '--'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <span
                                                className="px-2 py-1 rounded-md text-[10px] font-bold border"
                                                style={{
                                                    backgroundColor: `${COLORS.severidade[bug.severidade]}10`,
                                                    color: COLORS.severidade[bug.severidade],
                                                    borderColor: `${COLORS.severidade[bug.severidade]}30`
                                                }}
                                            >
                                                {bug.severidade}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS.status[bug.status] || '#94a3b8' }} />
                                                <span className="text-xs text-[var(--text-secondary)]">{bug.status}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 align-top min-w-[160px]">
                                            <span className="text-xs text-[var(--text-primary)]">{bug.ambiente || t('bugs_page.not_defined')}</span>
                                        </td>
                                        <td className="px-4 py-3 align-top min-w-[220px]">
                                            <span className="text-xs text-[var(--text-primary)]">{bug.responsavel || t('bugs_page.not_defined')}</span>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <span className="text-xs text-[var(--text-primary)]">{bug.categoria || t('bugs_page.not_defined')}</span>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            {bug.evidencia_url ? (
                                                <a
                                                    href={bug.evidencia_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-xs text-blue-400 hover:text-blue-300 underline underline-offset-2"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    Abrir link
                                                </a>
                                            ) : (
                                                <span className="text-xs text-[var(--text-secondary)]">Sem link</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            {bug.status_completude ? (
                                                <div className="flex items-center gap-1.5 text-emerald-400">
                                                    <CheckCircle size={14} />
                                                    <span className="text-[10px] font-semibold">Completo</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                                                    <AlertCircle size={14} className="text-rose-500" />
                                                    <span className="text-[10px] font-semibold">Incompleto</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 align-top text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEditBugForm(bug)}
                                                    className="p-1.5 hover:bg-blue-500/20 rounded-lg text-blue-400 transition-colors"
                                                    title="Editar"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                {canDelete && (
                                                    <button
                                                        onClick={() => handleDelete(bug.id)}
                                                        className="p-1.5 hover:bg-rose-500/20 rounded-lg text-rose-400 transition-colors"
                                                        title="Excluir"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {orderedProjectBugs.length === 0 && (
                                    <tr>
                                        <td colSpan={12} className="px-6 py-12 text-center text-gray-500">
                                            Nenhum bug encontrado para este projeto.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {orderedProjectBugs.length > 0 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--card-border)]">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="text-xs px-3 py-1.5 rounded-md border border-[var(--card-border)] text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--surface)] transition-colors"
                            >
                                Anterior
                            </button>
                            <span className="text-xs text-[var(--text-secondary)]">
                                Página {currentPage} de {totalPages}
                            </span>
                            <button
                                type="button"
                                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                                className="text-xs px-3 py-1.5 rounded-md border border-[var(--card-border)] text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--surface)] transition-colors"
                            >
                                Próxima
                            </button>
                        </div>
                    )}
                </div>

                {/* Estatísticas Inline - Substituindo Gráficos */}
                <div className="grid grid-cols-2 gap-6 shrink-0">
                    <div className="ui-table-shell">
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--card-border)]">
                            <PieChartIcon size={14} className="text-[var(--text-secondary)]" />
                            <h4 className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">DISTRIBUIÇÃO POR SEVERIDADE</h4>
                        </div>
                        <div className="p-4 space-y-3">
                            {severityData.map((item) => (
                                <div key={item.name} className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.severidade[item.name as BugSeverity] }} />
                                        <span className="text-sm text-[var(--text-primary)]">{item.name}</span>
                                    </div>
                                    <span className="text-sm font-bold text-[var(--text-primary)]">{item.value}</span>
                                </div>
                            ))}
                            {severityData.length === 0 && (
                                <p className="text-xs text-[var(--text-secondary)] text-center py-4">Nenhum dado disponível</p>
                            )}
                        </div>
                    </div>

                    <div className="ui-table-shell">
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--card-border)]">
                            <PieChartIcon size={14} className="text-[var(--text-secondary)]" />
                            <h4 className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">DISTRIBUIÇÃO POR STATUS</h4>
                        </div>
                        <div className="p-4 space-y-3">
                            {statusData.map((item) => (
                                <div key={item.name} className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS.status[item.name as BugStatus] || '#8884d8' }} />
                                        <span className="text-sm text-[var(--text-primary)]">{item.name}</span>
                                    </div>
                                    <span className="text-sm font-bold text-[var(--text-primary)]">{item.value}</span>
                                </div>
                            ))}
                            {statusData.length === 0 && (
                                <p className="text-xs text-[var(--text-secondary)] text-center py-4">Nenhum dado disponível</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <BugFormModal
                isOpen={isFormOpen}
                editingBug={editingBug}
                pendingDraft={pendingDraft}
                isPendingFlowActive={isPendingFlowActive}
                projectUserEmails={projectUserEmails}
                onClose={() => { setIsFormOpen(false); setPendingDraft(null); setIsPendingFlowActive(false); }}
                onAfterSave={(nextIncompleteBug) => {
                    if (nextIncompleteBug) {
                        openEditBugForm(nextIncompleteBug, true);
                    } else {
                        setPendingDraft(null);
                        setIsFormOpen(false);
                        setEditingBug(null);
                        setIsPendingFlowActive(false);
                    }
                }}
            />

            <ConfirmDialog
                isOpen={!!confirmDeleteBugId}
                title="Excluir bug"
                message="Tem certeza que deseja excluir este bug? Esta ação não pode ser desfeita."
                confirmLabel="Excluir"
                onConfirm={doDeleteBug}
                onCancel={() => setConfirmDeleteBugId(null)}
            />
        </div>
    );
}
