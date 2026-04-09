import { useState, useEffect } from 'react';
import { X, Save, Link, Eye, EyeOff, Loader2 } from 'lucide-react';
import { PHASE_LABELS } from '../../utils/projectPhases';
import type { Client, Project } from '../../types';
import { apiGetIntegracao, apiSalvarIntegracao } from '../../services/api';
import { toast } from 'sonner';

interface ProjectModalProps {
    isOpen: boolean;
    editingProject: Project | null;
    clients: Client[];
    onClose: () => void;
    onSubmit: (data: Omit<Project, 'id'>) => void;
}

type IntegrationType = 'manual' | 'azure' | 'jira';

export function ProjectModal({ isOpen, editingProject, clients, onClose, onSubmit }: ProjectModalProps) {
    const [integrationType, setIntegrationType] = useState<IntegrationType>('manual');
    const [apiUrl, setApiUrl] = useState('');
    const [apiToken, setApiToken] = useState('');
    const [showToken, setShowToken] = useState(false);
    const [savingIntegration, setSavingIntegration] = useState(false);
    const [tokenPlaceholder, setTokenPlaceholder] = useState('');

    // Carregar integração existente ao abrir para edição
    useEffect(() => {
        if (!isOpen || !editingProject?.id) {
            setIntegrationType('manual');
            setApiUrl('');
            setApiToken('');
            setTokenPlaceholder('');
            return;
        }

        apiGetIntegracao(editingProject.id)
            .then((config) => {
                setIntegrationType(config.integration_type);
                setApiUrl(config.api_url ?? '');
                setApiToken('');
                // Indica que já há um token salvo sem expô-lo
                setTokenPlaceholder(config.integration_type !== 'manual' ? '••••••••••••• (token salvo)' : '');
            })
            .catch(() => {
                setIntegrationType('manual');
            });
    }, [isOpen, editingProject?.id]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        // 1. Salvar dados do projeto
        onSubmit({
            nome_projeto: formData.get('nome') as string,
            cliente_id: formData.get('cliente_id') as string,
            fase: formData.get('fase') as string,
            data_inicio: formData.get('data_inicio') as string,
            data_fim: formData.get('data_fim') as string,
            uat_aprovado: formData.get('uat') === 'on',
            qtd_replanejamento: parseInt(formData.get('replan') as string) || 0,
        } as Omit<Project, 'id'>);

        // 2. Salvar integração (só se o projeto já existe)
        if (editingProject?.id && (integrationType !== 'manual' || apiUrl)) {
            setSavingIntegration(true);
            try {
                await apiSalvarIntegracao(
                    editingProject.id,
                    integrationType,
                    apiUrl || null,
                    apiToken || null
                );
                toast.success('Configuração de integração salva.');
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'Erro ao salvar integração';
                toast.error(msg);
            } finally {
                setSavingIntegration(false);
            }
        }
    };

    const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl p-3 mt-1 outline-none focus:ring-2 focus:ring-blue-500/50 text-sm';

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#1a1c24] border border-white/10 rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">{editingProject ? 'Editar Projeto' : 'Novo Projeto'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
                </div>
                <form onSubmit={(e) => { void handleSubmit(e); }} className="flex flex-col gap-4">
                    {/* ── Dados do projeto ── */}
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Nome do projeto</label>
                        <input name="nome" defaultValue={editingProject?.nome_projeto} required className={inputCls} />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-gray-400 tracking-wide">Cliente</label>
                        <select name="cliente_id" defaultValue={editingProject?.cliente_id} required className={inputCls + ' appearance-none'}>
                            {clients.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-gray-400 tracking-wide">Data início</label>
                            <input type="date" name="data_inicio" defaultValue={editingProject?.data_inicio} required className={inputCls} />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-400 tracking-wide">Data fim</label>
                            <input type="date" name="data_fim" defaultValue={editingProject?.data_fim} required className={inputCls} />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-400 tracking-wide">Fase</label>
                            <select name="fase" defaultValue={editingProject?.fase || 'Planejamento'} className={inputCls + ' appearance-none'}>
                                {PHASE_LABELS.map(fase => (
                                    <option key={fase} value={fase}>{fase}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-400 tracking-wide">Replanejamentos</label>
                            <input type="number" name="replan" defaultValue={editingProject?.qtd_replanejamento || 0} className={inputCls} />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <input type="checkbox" name="uat" id="uat" defaultChecked={editingProject?.uat_aprovado} className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <label htmlFor="uat" className="text-sm font-medium text-gray-300">UAT Aprovado</label>
                    </div>

                    {/* ── Integração externa ── */}
                    <div className="border-t border-white/10 pt-4 flex flex-col gap-3">
                        <div className="flex items-center gap-2 mb-1">
                            <Link size={14} className="text-[var(--text-secondary)]" />
                            <span className="text-xs font-semibold text-gray-400 tracking-wide uppercase">Integração — Controle de Falhas</span>
                        </div>

                        {/* Tipo de integração */}
                        <div className="flex gap-2">
                            {(['manual', 'azure', 'jira'] as IntegrationType[]).map((tipo) => (
                                <button
                                    key={tipo}
                                    type="button"
                                    onClick={() => setIntegrationType(tipo)}
                                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                                        integrationType === tipo
                                            ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                                            : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                                    }`}
                                >
                                    {tipo === 'manual' ? 'Manual' : tipo === 'azure' ? 'Azure DevOps' : 'Jira'}
                                </button>
                            ))}
                        </div>

                        {integrationType !== 'manual' && (
                            <>
                                <div>
                                    <label className="text-xs font-semibold text-gray-400 tracking-wide">
                                        URL da API OData{' '}
                                        <span className="text-gray-600 font-normal">(ex: analytics.dev.azure.com/Org/Projeto/_odata/v3.0-preview/WorkItems)</span>
                                    </label>
                                    <input
                                        type="url"
                                        value={apiUrl}
                                        onChange={(e) => setApiUrl(e.target.value)}
                                        placeholder="https://analytics.dev.azure.com/..."
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-gray-400 tracking-wide">
                                        Token de autenticação (PAT)
                                        {!editingProject?.id && (
                                            <span className="ml-2 text-amber-400 font-normal">(salve o projeto primeiro para configurar)</span>
                                        )}
                                    </label>
                                    <div className="relative mt-1">
                                        <input
                                            type={showToken ? 'text' : 'password'}
                                            value={apiToken}
                                            onChange={(e) => setApiToken(e.target.value)}
                                            placeholder={tokenPlaceholder || 'Cole o token de acesso pessoal (PAT)'}
                                            className={inputCls + ' !mt-0 pr-10'}
                                            disabled={!editingProject?.id}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowToken(v => !v)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                        >
                                            {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                    <p className="text-[10px] text-gray-600 mt-1">
                                        O token é armazenado de forma segura no servidor e nunca exposto no frontend.
                                        {tokenPlaceholder && ' Deixe em branco para manter o token atual.'}
                                    </p>
                                </div>
                            </>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={savingIntegration}
                        className="ui-btn-primary py-3 font-bold flex items-center justify-center gap-2 mt-2"
                    >
                        {savingIntegration ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        Salvar Projeto
                    </button>
                </form>
            </div>
        </div>
    );
}
