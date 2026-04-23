import { useState, useRef } from 'react';
import { Bug as BugIcon, XCircle, Plus, Trash2, Save } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { useData } from '../../contexts/DataContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { toast } from 'sonner';
import { generateUUID } from '../../utils/generateUUID';

interface QuickBugModalProps {
    isOpen: boolean;
    selectedSuiteId: string;
    projectSuites: Array<{ id: string; nome: string }>;
    activeDate: string;
    activeProjectId: string | null;
    onClose: () => void;
}

type BugSeverity = 'Crítico' | 'Alto' | 'Médio' | 'Baixo';

export function QuickBugModal({
    isOpen,
    selectedSuiteId,
    projectSuites,
    activeDate,
    activeProjectId,
    onClose,
}: QuickBugModalProps) {
    const { t } = useTranslation();
    const { importBugs } = useData();
    const { addNotification } = useNotifications();

    const [quickBugTitulo, setQuickBugTitulo] = useState('');
    const [quickBugSeveridade, setQuickBugSeveridade] = useState<BugSeverity>('Médio');
    const [quickBugSuiteId, setQuickBugSuiteId] = useState<string>('');
    const [isSavingBug, setIsSavingBug] = useState(false);
    const [bugsList, setBugsList] = useState<Array<{ id: string; titulo: string; severidade: BugSeverity }>>([]);
    const titleInputRef = useRef<HTMLInputElement>(null);

    const handleClose = () => {
        setBugsList([]);
        setQuickBugTitulo('');
        setQuickBugSeveridade('Médio');
        setQuickBugSuiteId('');
        onClose();
    };

    const handleAddBugToList = () => {
        if (!quickBugTitulo.trim()) {
            toast.error(t('execution_page.enter_bug_title'));
            return;
        }
        setBugsList(prev => [...prev, { id: generateUUID(), titulo: quickBugTitulo.trim(), severidade: quickBugSeveridade }]);
        setQuickBugTitulo('');
        setTimeout(() => titleInputRef.current?.focus(), 100);
    };

    const handleRemoveBugFromList = (id: string) => {
        setBugsList(prev => prev.filter(b => b.id !== id));
    };

    const handleSaveAllBugs = async () => {
        const targetSuiteId = quickBugSuiteId || selectedSuiteId;
        if (!targetSuiteId || !activeProjectId) {
            toast.error(t('execution_page.select_suite_first'));
            return;
        }
        if (bugsList.length === 0) {
            toast.error(t('execution_page.add_at_least_one_bug'));
            return;
        }
        setIsSavingBug(true);
        try {
            const bugsToInsert = bugsList.map((bug) => ({
                projeto_id: activeProjectId,
                suite_id: targetSuiteId,
                issue_key: `BUG-${generateUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`,
                titulo: bug.titulo,
                severidade: bug.severidade,
                prioridade: 'Média' as const,
                status: 'Aberto' as const,
                bloqueante: bug.severidade === 'Crítico',
                status_completude: false,
                enviado_para_dev: false,
            }));
            await importBugs(bugsToInsert);

            const count = bugsList.length;
            handleClose();

            await addNotification({
                dedupeKey: `BATCH_BUG:${targetSuiteId}:${activeDate}`,
                projectId: activeProjectId,
                type: 'BUG',
                severity: 'MEDIUM',
                title: t('execution_page.notification_batch_bug_title'),
                message: t('execution_page.notification_batch_bug_message', { count }),
                sourceTab: 'execution',
                metadata: { suiteId: targetSuiteId, count },
            });
        } catch (err) {
            console.error('Erro ao salvar bugs:', err);
            const message = err instanceof Error ? err.message : t('execution_page.error_saving_bugs');
            toast.error(message);
        } finally {
            setIsSavingBug(false);
        }
    };

    const severityConfig = {
        Crítico: { color: 'bg-rose-500 border-rose-500 text-white', badge: 'bg-rose-500/20 text-rose-400', emoji: '🔴' },
        Alto:    { color: 'bg-orange-500 border-orange-500 text-white', badge: 'bg-orange-500/20 text-orange-400', emoji: '🟠' },
        Médio:   { color: 'bg-amber-500 border-amber-500 text-white', badge: 'bg-amber-500/20 text-amber-400', emoji: '🟡' },
        Baixo:   { color: 'bg-emerald-500 border-emerald-500 text-white', badge: 'bg-emerald-500/20 text-emerald-400', emoji: '🟢' },
    } as const;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-[var(--surface)] border-2 border-rose-500/30 rounded-2xl w-[min(780px,96vw)] shadow-2xl animate-in slide-in-from-bottom-4 duration-300 flex flex-col overflow-hidden" style={{ maxHeight: '90vh' }}>

                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
                    <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                        <BugIcon size={18} className="text-rose-400" />
                        {t('execution_page.batch_bug_registration')}
                        {bugsList.length > 0 && (
                            <span className="px-2 py-0.5 bg-rose-500/20 text-rose-400 text-xs rounded-full font-bold">
                                {bugsList.length}
                            </span>
                        )}
                    </h3>
                    <button onClick={handleClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                        <XCircle size={20} />
                    </button>
                </div>

                {/* Form Row — compact, single line */}
                <div className="px-5 py-3 border-b border-white/10 shrink-0 bg-white/[0.02]">
                    <div className="flex items-end gap-3">
                        {/* Suite */}
                        <div className="w-44 shrink-0">
                            <label className="text-[10px] text-[var(--text-secondary)] font-semibold mb-1 block uppercase tracking-wide">
                                {t('execution_page.suite_required')}
                            </label>
                            <select
                                value={quickBugSuiteId || selectedSuiteId || ''}
                                onChange={(e) => setQuickBugSuiteId(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 text-[var(--text-primary)] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/50 cursor-pointer"
                            >
                                <option value="">{t('execution_page.select')}</option>
                                {projectSuites.map((suite) => (
                                    <option key={suite.id} value={suite.id}>{suite.nome}</option>
                                ))}
                            </select>
                        </div>

                        {/* Title */}
                        <div className="flex-1 min-w-0">
                            <label className="text-[10px] text-[var(--text-secondary)] font-semibold mb-1 block uppercase tracking-wide">
                                {t('execution_page.bug_title_required')}
                            </label>
                            <input
                                type="text"
                                ref={titleInputRef}
                                autoFocus
                                placeholder="Ex: Botão não responde ao clicar"
                                value={quickBugTitulo}
                                onChange={(e) => setQuickBugTitulo(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 text-[var(--text-primary)] rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                                onKeyDown={(e) => { if (e.key === 'Enter' && quickBugTitulo.trim()) handleAddBugToList(); }}
                            />
                        </div>

                        {/* Severity pills */}
                        <div className="shrink-0">
                            <label className="text-[10px] text-[var(--text-secondary)] font-semibold mb-1 block uppercase tracking-wide">
                                {t('execution_page.severity_required')}
                            </label>
                            <div className="flex gap-1.5">
                                {(['Crítico', 'Alto', 'Médio', 'Baixo'] as const).map((sev) => (
                                    <button
                                        key={sev}
                                        type="button"
                                        onClick={() => setQuickBugSeveridade(sev)}
                                        title={sev}
                                        className={clsx(
                                            "w-8 h-8 rounded-lg text-sm font-bold transition-all border flex items-center justify-center",
                                            quickBugSeveridade === sev
                                                ? severityConfig[sev].color
                                                : 'bg-white/5 border-white/10 hover:border-white/30'
                                        )}
                                    >
                                        {severityConfig[sev].emoji}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Add button */}
                        <button
                            onClick={handleAddBugToList}
                            disabled={!quickBugTitulo.trim()}
                            className={clsx(
                                "shrink-0 px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 h-8",
                                !quickBugTitulo.trim()
                                    ? "bg-gray-500/40 cursor-not-allowed opacity-50 text-white"
                                    : "bg-blue-500 hover:bg-blue-400 text-white"
                            )}
                        >
                            <Plus size={14} />
                            {t('execution_page.add_to_list_enter')}
                        </button>
                    </div>

                    <p className="text-[9px] text-blue-300/70 mt-2">
                        💡 {t('execution_page.add_all_and_save')}
                    </p>
                </div>

                {/* Bug list — scrollable, takes remaining height */}
                <div className="flex-1 overflow-y-auto px-5 py-3 min-h-0">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[var(--text-secondary)]">
                            {t('execution_page.bug_list_count', { count: bugsList.length })}
                        </span>
                        {bugsList.length > 0 && (
                            <button onClick={() => setBugsList([])} className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors">
                                {t('execution_page.clear_all')}
                            </button>
                        )}
                    </div>

                    {bugsList.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center gap-3 opacity-40">
                            <BugIcon size={36} className="text-[var(--text-secondary)]" />
                            <p className="text-xs text-[var(--text-secondary)]">
                                {t('execution_page.no_bug_added_yet')}<br />
                                {t('execution_page.fill_and_add')}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-1.5">
                            {bugsList.map((bug, index) => (
                                <div key={bug.id} className="flex items-center gap-3 px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all group">
                                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 text-[9px] font-bold shrink-0">
                                        {index + 1}
                                    </span>
                                    <span className="flex-1 text-sm text-[var(--text-primary)] font-medium truncate">{bug.titulo}</span>
                                    <span className={clsx(
                                        "text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0",
                                        severityConfig[bug.severidade].badge
                                    )}>
                                        {severityConfig[bug.severidade].emoji} {bug.severidade}
                                    </span>
                                    <button
                                        onClick={() => handleRemoveBugFromList(bug.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-500/20 rounded text-rose-400 transition-all shrink-0"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex gap-3 px-5 py-4 border-t border-white/10 shrink-0">
                    <button
                        onClick={handleClose}
                        className="flex-1 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-[var(--text-primary)] rounded-lg text-sm font-semibold transition-all border border-white/10"
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        onClick={handleSaveAllBugs}
                        disabled={bugsList.length === 0 || isSavingBug}
                        className={clsx(
                            "flex-1 px-4 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2",
                            bugsList.length === 0 || isSavingBug
                                ? "bg-gray-500/40 cursor-not-allowed opacity-50 text-white"
                                : "bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-500/30"
                        )}
                    >
                        {isSavingBug ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <Save size={16} />
                                {t('execution_page.save_all_count', { count: bugsList.length })}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
