import { useState, useEffect } from 'react';
import { Plus, X, AlertCircle, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { toast } from 'sonner';
import type { Bug, BugSeverity, BugPriority, BugStatus, TestSuite } from '../../types';
import { getBugFlowMeta, upsertBugFlowMeta } from '../../utils/qaInputs';
import { generateUUID } from '../../utils/generateUUID';

const FRONT_OPTIONS = [
    'Desenvolvimento',
    'QA',
    'Infraestrutura / Ambiente',
    'Massa de Dados',
    'Design / UX',
    'Cliente'
] as const;

const TECH_CATEGORY_OPTIONS = [
    'Backend',
    'Frontend',
    'Mobile',
    'Documentação',
    'Performance'
] as const;

interface BugFormModalProps {
    isOpen: boolean;
    editingBug: Bug | null;
    pendingDraft: { suiteId: string; suiteName: string } | null;
    isPendingFlowActive: boolean;
    projectUserEmails: string[];
    onClose: () => void;
    onAfterSave: (nextIncompleteBug: Bug | null) => void;
}

export function BugFormModal({
    isOpen,
    editingBug,
    pendingDraft,
    isPendingFlowActive,
    projectUserEmails,
    onClose,
    onAfterSave,
}: BugFormModalProps) {
    const { t } = useTranslation();
    const { activeProjectId, suites, bugs, addBug, updateBug } = useData();
    const { profile } = useAuth();
    const { addNotification } = useNotifications();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [devFixAtInput, setDevFixAtInput] = useState('');
    const [qaRetestAtInput, setQaRetestAtInput] = useState('');
    const [evidenciaUrl, setEvidenciaUrl] = useState('');
    const [bloqueante, setBloqueante] = useState(false);
    const [ambiente, setAmbiente] = useState<string>(FRONT_OPTIONS[0]);

    useEffect(() => {
        if (!isOpen) return;
        if (editingBug) {
            const flow = getBugFlowMeta(editingBug.id);
            setDevFixAtInput(flow?.devFixAt ? flow.devFixAt.slice(0, 16) : '');
            setQaRetestAtInput(flow?.qaRetestAt ? flow.qaRetestAt.slice(0, 16) : '');
            setEvidenciaUrl(editingBug.evidencia_url || '');
            setBloqueante(editingBug.bloqueante || false);
            setAmbiente(editingBug.ambiente || FRONT_OPTIONS[0]);
        } else {
            setDevFixAtInput('');
            setQaRetestAtInput('');
            setEvidenciaUrl('');
            setBloqueante(false);
            setAmbiente(FRONT_OPTIONS[0]);
        }
    }, [isOpen, editingBug]);

    const resolveResponsibleEmail = (_suiteId?: string | null) => {
        if (profile?.email && projectUserEmails.includes(profile.email)) return profile.email;
        if (profile?.email) return profile.email;
        return projectUserEmails[0] || 'Sistema';
    };

    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-[var(--card-bg)] border border-white/10 rounded-3xl w-full max-w-xl shadow-2xl animate-fade-in-down overflow-hidden max-h-[80vh]">
                <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <Plus className="text-rose-500" />
                        {editingBug ? 'Editar Bug' : t('bugs_page.report_bug')}
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form
                    className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto max-h-[calc(80vh-72px)] custom-scrollbar"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (isSubmitting) return;
                        setIsSubmitting(true);
                        try {
                            const formData = new FormData(e.currentTarget);
                            const descricao = formData.get('descricao') as string;
                            const categoria = formData.get('categoria') as string;
                            const canMarkComplete = Boolean(descricao && categoria);
                            const issueKeyRaw = (formData.get('issue_key') as string | null)?.trim();
                            const generatedIssueKey = `BUG-${generateUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;

                            const bugData: Omit<Bug, 'id' | 'created_at'> = {
                                projeto_id: activeProjectId!,
                                suite_id: (formData.get('suite_id') as string) || null,
                                issue_key: issueKeyRaw || generatedIssueKey,
                                titulo: formData.get('titulo') as string,
                                severidade: formData.get('severidade') as BugSeverity,
                                prioridade: formData.get('prioridade') as BugPriority,
                                status: formData.get('status') as BugStatus,
                                categoria,
                                responsavel: resolveResponsibleEmail((formData.get('suite_id') as string) || null),
                                descricao,
                                evidencia_url: evidenciaUrl || undefined,
                                bloqueante,
                                ambiente: ambiente || undefined,
                                status_completude: canMarkComplete,
                                enviado_para_dev: false,
                                enviado_em: undefined,
                            };

                            if (editingBug) {
                                const updatedBug = { ...editingBug, ...bugData };
                                const persistedBug = await updateBug(updatedBug);
                                if (!persistedBug) throw new Error(t('bugs_page.error_saving_bug_connection'));
                                if (devFixAtInput || qaRetestAtInput) {
                                    upsertBugFlowMeta({
                                        bugId: editingBug.id,
                                        devFixAt: devFixAtInput ? new Date(devFixAtInput).toISOString() : undefined,
                                        qaRetestAt: qaRetestAtInput ? new Date(qaRetestAtInput).toISOString() : undefined,
                                    });
                                }
                                if (['Crítico', 'Alto'].includes(updatedBug.severidade)) {
                                    const severityLabel = updatedBug.severidade === 'Crítico'
                                        ? t('dashboard_page.severity_critical')
                                        : t('dashboard_page.severity_high');
                                    await addNotification({
                                        dedupeKey: `BUG:${updatedBug.id}`,
                                        projectId: updatedBug.projeto_id,
                                        bugId: updatedBug.id,
                                        type: 'BUG',
                                        severity: updatedBug.severidade === 'Crítico' ? 'CRITICAL' : 'HIGH',
                                        title: t('bugs_page.notification_bug_updated_title', { severity: severityLabel }),
                                        message: t('bugs_page.notification_bug_updated_message', { issueKey: updatedBug.issue_key }),
                                        sourceTab: 'bugs',
                                        metadata: { issueKey: updatedBug.issue_key, status: updatedBug.status },
                                    });
                                }
                            } else {
                                const createdBug = await addBug(bugData);
                                if (!createdBug) throw new Error(t('bugs_page.error_creating_bug_database'));
                                if (devFixAtInput || qaRetestAtInput) {
                                    upsertBugFlowMeta({
                                        bugId: createdBug.id,
                                        devFixAt: devFixAtInput ? new Date(devFixAtInput).toISOString() : undefined,
                                        qaRetestAt: qaRetestAtInput ? new Date(qaRetestAtInput).toISOString() : undefined,
                                    });
                                }
                                if (['Crítico', 'Alto'].includes(createdBug.severidade)) {
                                    const severityLabel = createdBug.severidade === 'Crítico'
                                        ? t('dashboard_page.severity_critical')
                                        : t('dashboard_page.severity_high');
                                    await addNotification({
                                        dedupeKey: `BUG:${createdBug.id}`,
                                        projectId: createdBug.projeto_id,
                                        bugId: createdBug.id,
                                        type: 'BUG',
                                        severity: createdBug.severidade === 'Crítico' ? 'CRITICAL' : 'HIGH',
                                        title: t('bugs_page.notification_bug_created_title', { severity: severityLabel }),
                                        message: t('bugs_page.notification_bug_created_message', { issueKey: createdBug.issue_key }),
                                        sourceTab: 'bugs',
                                        metadata: { issueKey: createdBug.issue_key, status: createdBug.status },
                                    });
                                }
                            }

                            const updatedBugsSnapshot = editingBug
                                ? bugs.map((b) => (b.id === editingBug.id ? { ...editingBug, ...bugData } : b))
                                : bugs;

                            const nextIncompleteBug = isPendingFlowActive
                                ? updatedBugsSnapshot.find(
                                    (b) => b.projeto_id === activeProjectId && !b.status_completude && b.id !== editingBug?.id
                                ) ?? null
                                : null;

                            onAfterSave(nextIncompleteBug);
                        } catch (error) {
                            console.error('Erro ao reportar bug:', error);
                            const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido ao salvar bug.';
                            toast.error(errorMessage);
                        } finally {
                            setIsSubmitting(false);
                        }
                    }}
                >
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('bugs_page.form_issue_key')}</label>
                        <input
                            name="issue_key"
                            defaultValue={editingBug?.issue_key}
                            placeholder={t('bugs_page.issue_key_auto_placeholder')}
                            className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Suíte / Frente</label>
                        <select name="suite_id" defaultValue={editingBug?.suite_id || pendingDraft?.suiteId || ''} className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors outline-none cursor-pointer">
                            <option value="">Nenhuma</option>
                            {suites.filter((s: TestSuite) => s.projeto_id === activeProjectId).map((s: TestSuite) => (
                                <option key={s.id} value={s.id}>{s.nome}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('bugs_page.form_title')}</label>
                        <input
                            name="titulo"
                            defaultValue={editingBug?.titulo || (pendingDraft ? `Falha detectada - ${pendingDraft.suiteName}` : '')}
                            required
                            className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('bugs_page.table_severity')}</label>
                        <select name="severidade" defaultValue={editingBug?.severidade || 'Médio'} className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors outline-none cursor-pointer">
                            <option value="Crítico">Crítica / Blocker</option>
                            <option value="Alto">Alta</option>
                            <option value="Médio">Média</option>
                            <option value="Baixo">Baixa</option>
                        </select>
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('bugs_page.table_priority')}</label>
                        <select name="prioridade" defaultValue={editingBug?.prioridade || 'Média'} className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors outline-none cursor-pointer">
                            <option value="Alta">Alta</option>
                            <option value="Média">Média</option>
                            <option value="Baixa">Baixa</option>
                        </select>
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('bugs_page.table_status')}</label>
                        <select name="status" defaultValue={editingBug?.status || 'Novo'} className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors outline-none cursor-pointer">
                            <option value="Novo">Novo</option>
                            <option value="Em Correção">Em Correção</option>
                            <option value="Dúvida">Dúvida</option>
                            <option value="Re-teste">Re-teste</option>
                            <option value="Fechado">Fechado</option>
                            <option value="Não é Defeito">Não é Defeito</option>
                            <option value="Duplicado">Duplicado</option>
                        </select>
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Categoria Técnica</label>
                        <select name="categoria" defaultValue={editingBug?.categoria || TECH_CATEGORY_OPTIONS[0]} required className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors outline-none cursor-pointer">
                            {TECH_CATEGORY_OPTIONS.map((category) => (
                                <option key={category} value={category}>{category}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Frente Responsável</label>
                        <select value={ambiente} onChange={(e) => setAmbiente(e.target.value)} className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors outline-none cursor-pointer">
                            {FRONT_OPTIONS.map((front) => (
                                <option key={front} value={front}>{front}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Último editor (automático)</label>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] opacity-60 font-mono text-xs">
                            {editingBug?.responsavel || resolveResponsibleEmail(editingBug?.suite_id || pendingDraft?.suiteId || null)}
                        </div>
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Descrição da Falha</label>
                        <textarea
                            name="descricao"
                            defaultValue={editingBug?.descricao}
                            placeholder="Descreva o bug detalhadamente: passos para reproduzir, comportamento esperado vs. observado..."
                            className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors h-32 resize-none"
                        />
                    </div>
                    <div className="md:col-span-2 border-t border-white/10 pt-4 mt-1">
                        <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                            <AlertCircle size={16} className="text-amber-400" />
                            Informações Adicionais (Enriquecimento)
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Link da Evidência (Print/Vídeo/Log)</label>
                                <input
                                    type="text"
                                    value={evidenciaUrl}
                                    onChange={(e) => setEvidenciaUrl(e.target.value)}
                                    placeholder="https://exemplo.com/screenshot.png"
                                    className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors"
                                />
                            </div>
                            <div className="flex items-center gap-3 col-span-2">
                                <input
                                    type="checkbox"
                                    id="bloqueante"
                                    checked={bloqueante}
                                    onChange={(e) => setBloqueante(e.target.checked)}
                                    className="w-5 h-5 rounded bg-white/5 border-white/10 text-rose-500 focus:ring-rose-500"
                                />
                                <label htmlFor="bloqueante" className="text-sm font-semibold text-[var(--text-primary)] cursor-pointer">
                                    🚫 Este bug <strong className="text-rose-400">BLOQUEIA</strong> a execução de testes
                                </label>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Data da correção entregue pelo dev</label>
                        <input
                            type="datetime-local"
                            value={devFixAtInput}
                            onChange={(e) => setDevFixAtInput(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">Data de reteste do QA</label>
                        <input
                            type="datetime-local"
                            value={qaRetestAtInput}
                            onChange={(e) => setQaRetestAtInput(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-xl p-3 text-[var(--text-primary)] focus:border-rose-500 transition-colors"
                        />
                    </div>
                    <div className="md:col-span-2 mt-2">
                        {editingBug && !editingBug.status_completude ? (
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-start gap-3">
                                <AlertCircle size={20} className="text-rose-500 shrink-0 mt-0.5" />
                                <div className="flex-1">
                                    <h5 className="text-sm font-semibold text-[var(--text-primary)] mb-1">Bug incompleto</h5>
                                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                                        Este bug foi registrado rapidamente e precisa ser enriquecido.
                                        Preencha todos os campos (especialmente <strong>Descrição</strong>, <strong>Categoria</strong>, <strong>Evidência</strong> e <strong>Frente Responsável</strong>)
                                        e ele será automaticamente marcado como <strong>completo</strong>.
                                    </p>
                                </div>
                            </div>
                        ) : editingBug?.status_completude ? (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-center gap-2">
                                <CheckCircle size={18} className="text-emerald-400" />
                                <span className="text-sm font-semibold text-emerald-400">✅ Bug Completo e Pronto para o Dev</span>
                            </div>
                        ) : null}
                    </div>
                    <div className="md:col-span-2 flex justify-end gap-3 mt-2">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors">
                            Cancelar
                        </button>
                        <button type="submit" disabled={isSubmitting} className="px-10 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold transition-all shadow-lg shadow-rose-600/20">
                            {isSubmitting ? 'Salvando...' : (editingBug ? 'Atualizar' : 'Salvar')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
