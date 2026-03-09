import { useState, useRef } from 'react';
import { Bug as BugIcon, XCircle, Plus, Trash2, Save } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { useData } from '../../contexts/DataContext';
import { useNotifications } from '../../contexts/NotificationContext';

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
            alert(t('execution_page.enter_bug_title'));
            return;
        }
        setBugsList(prev => [...prev, { id: crypto.randomUUID(), titulo: quickBugTitulo.trim(), severidade: quickBugSeveridade }]);
        setQuickBugTitulo('');
        setTimeout(() => titleInputRef.current?.focus(), 100);
    };

    const handleRemoveBugFromList = (id: string) => {
        setBugsList(prev => prev.filter(b => b.id !== id));
    };

    const handleSaveAllBugs = async () => {
        const targetSuiteId = quickBugSuiteId || selectedSuiteId;
        if (!targetSuiteId || !activeProjectId) {
            alert(t('execution_page.select_suite_first'));
            return;
        }
        if (bugsList.length === 0) {
            alert(t('execution_page.add_at_least_one_bug'));
            return;
        }
        setIsSavingBug(true);
        try {
            const bugsToInsert = bugsList.map((bug) => ({
                projeto_id: activeProjectId,
                suite_id: targetSuiteId,
                issue_key: `BUG-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`,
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
            alert(message);
        } finally {
            setIsSavingBug(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-[var(--surface)] border-2 border-rose-500/30 rounded-2xl p-6 w-[min(1300px,96vw)] h-[92vh] shadow-2xl animate-in slide-in-from-bottom-4 duration-300 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                        <BugIcon size={20} className="text-rose-400" />
                        🐛 {t('execution_page.batch_bug_registration')}
                        {bugsList.length > 0 && (
                            <span className="ml-2 px-2 py-1 bg-rose-500/20 text-rose-400 text-xs rounded-full font-bold">
                                {bugsList.length} {bugsList.length === 1 ? 'bug' : 'bugs'}
                            </span>
                        )}
                    </h3>
                    <button onClick={handleClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                        <XCircle size={20} />
                    </button>
                </div>

                <div className="flex gap-4 flex-1 overflow-hidden">
                    <div className="w-80 flex flex-col gap-4 shrink-0">
                        <div>
                            <label className="text-xs text-[var(--text-secondary)] font-semibold mb-2 block">
                                {t('execution_page.suite_required')}
                            </label>
                            <select
                                value={quickBugSuiteId || selectedSuiteId || ''}
                                onChange={(e) => setQuickBugSuiteId(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50 cursor-pointer"
                            >
                                <option value="">{t('execution_page.select')}</option>
                                {projectSuites.map((suite) => (
                                    <option key={suite.id} value={suite.id}>{suite.nome}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[var(--text-secondary)] font-semibold mb-2 block">
                                {t('execution_page.bug_title_required')}
                            </label>
                            <input
                                type="text"
                                ref={titleInputRef}
                                autoFocus
                                placeholder="Ex: Botão não responde"
                                value={quickBugTitulo}
                                onChange={(e) => setQuickBugTitulo(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                                onKeyDown={(e) => { if (e.key === 'Enter' && quickBugTitulo.trim()) handleAddBugToList(); }}
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[var(--text-secondary)] font-semibold mb-2 block">
                                {t('execution_page.severity_required')}
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {(['Crítico', 'Alto', 'Médio', 'Baixo'] as const).map((sev) => (
                                    <button
                                        key={sev}
                                        type="button"
                                        onClick={() => setQuickBugSeveridade(sev)}
                                        className={clsx(
                                            "px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all border",
                                            quickBugSeveridade === sev
                                                ? sev === 'Crítico' ? 'bg-rose-500 border-rose-500 text-white'
                                                    : sev === 'Alto' ? 'bg-orange-500 border-orange-500 text-white'
                                                        : sev === 'Médio' ? 'bg-amber-500 border-amber-500 text-white'
                                                            : 'bg-emerald-500 border-emerald-500 text-white'
                                                : 'bg-white/5 border-white/10 text-[var(--text-secondary)] hover:border-white/30'
                                        )}
                                    >
                                        {sev === 'Crítico' ? '🔴' : sev === 'Alto' ? '🟠' : sev === 'Médio' ? '🟡' : '🟢'} {sev}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button
                            onClick={handleAddBugToList}
                            disabled={!quickBugTitulo.trim()}
                            className={clsx(
                                "w-full px-4 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2",
                                !quickBugTitulo.trim()
                                    ? "bg-gray-500 cursor-not-allowed opacity-50 text-white"
                                    : "bg-blue-500 hover:bg-blue-400 text-white"
                            )}
                        >
                            <Plus size={16} />
                            {t('execution_page.add_to_list_enter')}
                        </button>
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mt-2">
                            <p className="text-[9px] text-blue-300 leading-relaxed">
                                💡 {t('execution_page.add_all_and_save')}
                            </p>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col border-l border-white/10 pl-4 overflow-hidden">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="text-sm font-bold text-[var(--text-primary)]">
                                {t('execution_page.bug_list_count', { count: bugsList.length })}
                            </h4>
                            {bugsList.length > 0 && (
                                <button onClick={() => setBugsList([])} className="text-xs text-rose-400 hover:text-rose-300 transition-colors">
                                    {t('execution_page.clear_all')}
                                </button>
                            )}
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 mb-4">
                            {bugsList.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-center gap-3 opacity-50">
                                    <BugIcon size={40} className="text-[var(--text-secondary)]" />
                                    <p className="text-xs text-[var(--text-secondary)]">
                                        {t('execution_page.no_bug_added_yet')}<br />
                                        {t('execution_page.fill_and_add')}
                                    </p>
                                </div>
                            ) : (
                                bugsList.map((bug, index) => (
                                    <div key={bug.id} className="flex items-start gap-3 p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all group">
                                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-bold shrink-0">
                                            {index + 1}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-[var(--text-primary)] font-medium truncate">{bug.titulo}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={clsx(
                                                    "text-[9px] font-bold px-1.5 py-0.5 rounded",
                                                    bug.severidade === 'Crítico' ? 'bg-rose-500/20 text-rose-400'
                                                        : bug.severidade === 'Alto' ? 'bg-orange-500/20 text-orange-400'
                                                            : bug.severidade === 'Médio' ? 'bg-amber-500/20 text-amber-400'
                                                                : 'bg-emerald-500/20 text-emerald-400'
                                                )}>
                                                    {bug.severidade === 'Crítico' ? '🔴' : bug.severidade === 'Alto' ? '🟠' : bug.severidade === 'Médio' ? '🟡' : '🟢'} {bug.severidade}
                                                </span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleRemoveBugFromList(bug.id)}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-rose-500/20 rounded-lg text-rose-400 transition-all shrink-0"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="flex gap-3 pt-3 border-t border-white/10">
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
                                        ? "bg-gray-500 cursor-not-allowed opacity-50 text-white"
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
            </div>
        </div>
    );
}
