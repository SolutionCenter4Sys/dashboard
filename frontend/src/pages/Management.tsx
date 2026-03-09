import { useState, useEffect, useMemo } from 'react';
import { Plus, AlertTriangle, FileText, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import type { TestSuite, DailyPlan } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { getSuiteOwnership, upsertSuiteOwnership } from '../utils/qaInputs';
import { exportToPDF } from '../services/ExportService';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { PlanningEditor } from '../components/management/PlanningEditor';

export default function Management() {
    const { profile } = useAuth();
    const { suites, addSuite, updateSuite, deleteSuite, saveDailyPlans, dailyPlans, activeProjectId, projects } = useData();
    const { addNotification } = useNotifications();
    const [selectedSuiteId, setSelectedSuiteId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const { t } = useTranslation();

    // Form State
    const [formData, setFormData] = useState<Partial<TestSuite>>({
        nome: '',
        total_cts: 0,
        data_inicio: new Date().toISOString().split('T')[0],
        data_fim: new Date().toISOString().split('T')[0],
        status: 'Planejamento'
    });

    const [distribution, setDistribution] = useState<DailyPlan[]>([]);
    const [showDistribution, setShowDistribution] = useState(false);
    const [isPlanningEditorOpen, setIsPlanningEditorOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const SUITES_PER_PAGE = 10;

    // Active project and client info
    const activeProject = projects.find(p => p.id === activeProjectId);

    // Load Suite Data on Selection
    useEffect(() => {
        if (selectedSuiteId) {
            const suite = suites.find(s => s.id === selectedSuiteId);
            if (suite) {
                // eslint-disable-next-line react-hooks/set-state-in-effect
                setFormData(suite);
                // Load existing plans or generate empty ones
                const existingPlans = dailyPlans.filter(p => p.suite_id === suite.id);
                if (existingPlans.length > 0) {
                    setDistribution(existingPlans);
                    setShowDistribution(false);
                } else {
                    setDistribution([]);
                    setShowDistribution(false);
                }
            }
        } else {
            // Reset form for new suite
            setFormData({
                nome: t('common.new'),
                total_cts: 0,
                data_inicio: new Date().toISOString().split('T')[0],
                data_fim: new Date().toISOString().split('T')[0],
                status: 'Planejamento'
            });
            setDistribution([]);
            setShowDistribution(false);
        }
    }, [selectedSuiteId, suites, dailyPlans, t]);

    const handleCreateNew = () => {
        setSelectedSuiteId(null);
        setIsPlanningEditorOpen(true);
    };

    const handleEditSuite = (suiteId: string) => {
        setSelectedSuiteId(suiteId);
        setIsPlanningEditorOpen(true);
    };

    const handleDeleteSuite = async (suiteId: string) => {
        const suite = suites.find((s) => s.id === suiteId);
        if (!suite) return;

        if (!window.confirm(t('management_page.confirm_delete_suite', { suite: suite.nome }))) return;

        await deleteSuite(suiteId);
        if (selectedSuiteId === suiteId) {
            setSelectedSuiteId(null);
            setIsPlanningEditorOpen(false);
        }
    };

    // REDISTRIBUIÇÃO AUTOMÁTICA (REGRA DE NEGÓCIO)
    // Gera ou recalcula a distribuição de CTs com base nas datas de início e fim do projeto
    // IMPORTANTE: Redistribui baseado no total de CTs EXECUTADOS (não planejado inicial)
    const handleRedistribute = () => {
        if (!formData.data_inicio || !formData.data_fim) {
            return;
        }
        
        const start = parseISO(formData.data_inicio);
        const end = parseISO(formData.data_fim);
        
        // REGRA: Redistribuir baseado no total EXECUTADO, não no planejado inicial
        // Se já existem planos com execução, usa o total executado
        // Caso contrário, usa o total_cts como fallback
        const totalExecuted = distribution.reduce((acc, p) => acc + (p.executado || 0), 0);
        const totalCTs = totalExecuted > 0 ? totalExecuted : (formData.total_cts || 0);
        
        if (totalCTs === 0) {
            setDistribution([]);
            setShowDistribution(false);
            return;
        }
        
        // Calcular Dias Úteis (excluir finais de semana)
        let diasUteis = 0;
        let current = new Date(start);
        while (current <= end) {
            const dayOfWeek = current.getDay();
            if (dayOfWeek !== 0 && dayOfWeek !== 6) diasUteis++;
            current.setDate(current.getDate() + 1);
        }
        
        if (diasUteis === 0) {
            setDistribution([]);
            setShowDistribution(false);
            return;
        }
        
        // Calcular CTs por dia
        const ctsPorDia = Math.floor(totalCTs / diasUteis);
        const remainder = totalCTs % diasUteis;
        
        // Criar planos para todos os dias úteis
        const newDistribution: DailyPlan[] = [];
        current = new Date(start);
        let dayIndex = 0;
        
        while (current <= end) {
            const dayOfWeek = current.getDay();
            
            // Apenas dias úteis
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                const dateStr = format(current, 'yyyy-MM-dd');
                // Distribuir o restante nos últimos dias
                const amount = dayIndex < remainder ? ctsPorDia + 1 : ctsPorDia;
                
                // Verificar se já existe plano para esta data
                const existingPlan = distribution.find(p => p.data === dateStr);
                
                if (existingPlan) {
                    // IMPORTANTE: Ao redistribuir, mantém os dados de execução mas atualiza o planejado
                    newDistribution.push({
                        ...existingPlan,
                        planejado: amount
                    });
                } else {
                    // Criar novo plano
                    newDistribution.push({
                        id: Math.random().toString(),
                        suite_id: selectedSuiteId || 'temp',
                        data: dateStr,
                        planejado: amount,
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
                
                dayIndex++;
            }
            
            current.setDate(current.getDate() + 1);
        }
        
        setDistribution(newDistribution);
        setShowDistribution(true);
    };

    const handleSave = async () => {
        if (!formData.nome || !activeProjectId) {
            alert(t('management_page.select_project_and_title'));
            return;
        }

        // Validar distribuição - BLOQUEIO CRÍTICO
        if (distribution.length > 0 && !isDistributionValid) {
            const totalExecuted = distribution.reduce((acc, curr) => acc + (curr.executado || 0), 0);
            const expectedTotal = totalExecuted > 0 ? totalExecuted : (formData.total_cts || 0);
            const referenceLabel = totalExecuted > 0 ? 'executado' : 'planejado';
            
            alert(
                `❌ Erro de Validação:\n\n` +
                `Total distribuído: ${totalPlanned} CTs\n` +
                `Total ${referenceLabel}: ${expectedTotal} CTs\n` +
                `Diferença: ${distributionDiff > 0 ? '+' : ''}${distributionDiff} CTs\n\n` +
                `⚠️ Ajuste os valores antes de salvar para garantir que o total redistribuído seja exatamente ${expectedTotal} CTs.`
            );
            return;
        }

        // Map status to DB enum: 'Não Iniciado', 'Em Progresso', 'Concluído'
        const dbStatus = formData.status === 'Planejamento' ? 'Não Iniciado' :
            formData.status === 'Em Progresso' ? 'Em Progresso' : 'Concluído';

        const suiteToSave: Omit<TestSuite, 'id'> = {
            nome: formData.nome || t('common.new'),
            total_cts: formData.total_cts || 0,
            data_inicio: formData.data_inicio || new Date().toISOString().split('T')[0],
            data_fim: formData.data_fim || new Date().toISOString().split('T')[0],
            status: dbStatus,
            projeto_id: activeProjectId,
        };

        let suiteId = selectedSuiteId;

        if (selectedSuiteId) {
            await updateSuite({ ...suiteToSave, id: selectedSuiteId });
        } else {
            const newSuite = await addSuite(suiteToSave);
            if (newSuite) {
                suiteId = newSuite.id;
                setSelectedSuiteId(suiteId);
            }
        }

        // Save Distribution with ALL CTs defaulting to N/A
        if (distribution.length > 0 && suiteId) {
            const plansWithDefaults = distribution.map(d => {
                // Check if this is a NEW plan (temp ID) or existing plan
                const isNewPlan = d.id.toString().includes('.');
                
                if (isNewPlan) {
                    // NEW PLAN: execution starts empty; QA fills manually in Execution tab.
                    return {
                        ...d,
                        suite_id: suiteId as string,
                        executado: 0,
                        na: 0,
                        passado: 0,
                        falha: 0,
                        bloqueado: 0,
                        cancelado: 0,
                        em_execucao: 0,
                        liberado: 0,
                        nao_liberado: 0
                    };
                } else {
                    // EXISTING PLAN: Keep existing execution data, just update suite_id
                    return {
                        ...d,
                        suite_id: suiteId as string
                    };
                }
            });

            // Remove temp IDs before sending to Supabase
            const plansToUpload = plansWithDefaults.map(({ id, ...rest }) =>
                id.toString().includes('.') ? rest : { id, ...rest }
            );

            await saveDailyPlans(plansToUpload as DailyPlan[]);
        }

        if (suiteId && profile?.email) {
            const existingOwnership = getSuiteOwnership(suiteId);
            upsertSuiteOwnership({
                suiteId,
                creatorEmail: existingOwnership?.creatorEmail || profile.email,
                editorEmail: profile.email,
            });
        }

            alert(t('management_page.saved_success'));
    };

    // VALIDAÇÃO: Verifica se o total redistribuído corresponde ao esperado
    // Se existem CTs executados, valida contra o total executado
    // Caso contrário, valida contra o total_cts planejado
    const totalPlanned = distribution.reduce((acc, curr) => acc + curr.planejado, 0);
    const totalExecuted = distribution.reduce((acc, curr) => acc + (curr.executado || 0), 0);
    const expectedTotal = totalExecuted > 0 ? totalExecuted : (formData.total_cts || 0);
    const isDistributionValid = totalPlanned === expectedTotal;
    const distributionDiff = totalPlanned - expectedTotal;

    // Filter suites based on active project and quick filters
    const filteredSuites = suites.filter(suite => {
        // CRITICAL: Filter by active project FIRST
        if (activeProjectId && suite.projeto_id !== activeProjectId) {
            return false;
        }

        if (searchTerm && !suite.nome.toLowerCase().includes(searchTerm.toLowerCase())) {
            return false;
        }

        return true;
    });

    // Paginação
    const totalPages = Math.max(1, Math.ceil(filteredSuites.length / SUITES_PER_PAGE));
    const paginatedSuites = filteredSuites.slice(
        (currentPage - 1) * SUITES_PER_PAGE,
        currentPage * SUITES_PER_PAGE
    );

    // Totais por suíte para enriquecer a tabela do planejamento
    const suiteTotals = useMemo(() => {
        const getEffectiveExecuted = (plan: DailyPlan) => {
            const planned = plan.planejado || 0;
            const executed = plan.executado || 0;
            const passed = plan.passado || 0;
            const failed = plan.falha || 0;
            const blocked = plan.bloqueado || 0;
            const na = plan.na || 0;
            const cancelled = plan.cancelado || 0;
            const inExecution = plan.em_execucao || 0;
            const released = plan.liberado || 0;
            const notReleased = plan.nao_liberado || 0;

            // Legacy auto-filled pattern from old planning behavior:
            // executado == planejado and everything as N/A, without real execution breakdown.
            const isLegacyAutoInitialized =
                planned > 0 &&
                executed === planned &&
                na === planned &&
                passed === 0 &&
                failed === 0 &&
                blocked === 0 &&
                cancelled === 0 &&
                inExecution === 0 &&
                released === 0 &&
                notReleased === 0;

            return isLegacyAutoInitialized ? 0 : executed;
        };

        return filteredSuites.reduce((acc, suite) => {
            const plans = dailyPlans.filter((p) => p.suite_id === suite.id);
            acc[suite.id] = {
                planned: plans.reduce((sum, p) => sum + (p.planejado || 0), 0),
                executed: plans.reduce((sum, p) => sum + getEffectiveExecuted(p), 0),
                passed: plans.reduce((sum, p) => sum + (p.passado || 0), 0),
                failed: plans.reduce((sum, p) => sum + (p.falha || 0), 0),
                blocked: plans.reduce((sum, p) => sum + (p.bloqueado || 0), 0),
            };
            return acc;
        }, {} as Record<string, {
            planned: number;
            executed: number;
            passed: number;
            failed: number;
            blocked: number;
        }>);
    }, [filteredSuites, dailyPlans]);

    // Reset page quando filtros mudam
    useEffect(() => {
        setCurrentPage(1);
    }, [activeProjectId, searchTerm]);

    useEffect(() => {
        if (!activeProjectId) return;
        const today = new Date().toISOString().slice(0, 10);
        const suitesWithoutPlanCount = filteredSuites.filter((suite) => {
            const plans = dailyPlans.filter((p) => p.suite_id === suite.id);
            return plans.every((p) => (p.planejado || 0) <= 0);
        }).length;
        if (suitesWithoutPlanCount <= 0) return;

        void addNotification({
            dedupeKey: `PLAN_MISSING:${activeProjectId}:${today}`,
            projectId: activeProjectId,
            type: 'SISTEMA',
            severity: 'MEDIUM',
            title: t('management_page.notification_missing_plan_title'),
            message: t('management_page.notification_missing_plan_message', { count: suitesWithoutPlanCount }),
            sourceTab: 'planning',
            metadata: {
                date: today,
                count: suitesWithoutPlanCount,
            },
        });
    }, [activeProjectId, filteredSuites, dailyPlans, addNotification, t]);

    return (
        <div id="management-content" className="flex flex-col gap-6 h-full px-4 py-6">
            <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-4 shrink-0 min-w-0">
                <div className="min-w-0">
                    <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight">{t('management_page.title')}</h1>
                    <p className="text-sm text-[var(--text-secondary)]">{t('management_page.subtitle')}</p>
                </div>
                <div className="flex flex-nowrap items-center gap-3 overflow-x-auto pb-1">
                    <StandardSearchInput
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder={t('management_page.search_suite_placeholder')}
                        className="w-[280px] shrink-0"
                    />
                    <button
                        onClick={() => {
                            const filename = `Planejamento-${activeProject?.nome_projeto || 'Projeto'}-${new Date().toISOString().split('T')[0]}.pdf`;
                            exportToPDF('management-content', filename);
                        }}
                        className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-[var(--text-primary)] transition-colors text-sm font-semibold"
                    >
                        <FileText size={16} />
                        {t('dashboard_page.export_pdf')}
                    </button>
                    <button
                        onClick={handleCreateNew}
                        disabled={!activeProjectId}
                        className="shrink-0 ui-btn-primary px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Plus size={16} />
                        {t('management_page.register_planning')}
                    </button>
                </div>
            </div>

            <PlanningEditor
                isOpen={isPlanningEditorOpen}
                selectedSuiteId={selectedSuiteId}
                formData={formData}
                distribution={distribution}
                showDistribution={showDistribution}
                isDistributionValid={isDistributionValid}
                distributionDiff={distributionDiff}
                totalPlanned={totalPlanned}
                onFormChange={setFormData}
                onDistributionChange={setDistribution}
                onRedistribute={handleRedistribute}
                onSave={handleSave}
                onClose={() => setIsPlanningEditorOpen(false)}
                onHideDistribution={() => setShowDistribution(false)}
            />

            <div className="glass-panel p-4 rounded-xl flex flex-col gap-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg tracking-tight">{t('management_page.suites_list')}</h3>
                        {filteredSuites.length > 0 && (
                            <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full border border-blue-500/20">
                                {filteredSuites.length} {filteredSuites.length === 1 ? 'suíte' : 'suítes'}
                            </span>
                        )}
                    </div>
                </div>

                {!activeProjectId ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-4">
                        <div className="w-20 h-20 rounded-full bg-orange-500/10 flex items-center justify-center">
                            <AlertTriangle size={40} className="text-orange-500" />
                        </div>
                        <div>
                            <h4 className="text-lg font-bold text-[var(--text-primary)] mb-2">
                                {t('dashboard_page.empty_title')}
                            </h4>
                            <p className="text-sm text-[var(--text-secondary)] mb-4">
                                {t('management_page.select_project_to_manage_suites')}
                            </p>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            {filteredSuites.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-center p-8 gap-4 opacity-50">
                                    <p className="text-sm text-[var(--text-secondary)]">
                                        {t('management_page.no_suite_found_for_project')}
                                    </p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="border-b border-white/5 text-[var(--text-secondary)] text-[11px] tracking-wide">
                                            <th className="px-4 py-3 font-medium">Suíte de Teste</th>
                                            <th className="px-4 py-3 font-medium text-center">Período</th>
                                            <th className="px-4 py-3 font-medium text-center">Total CTs</th>
                                            <th className="px-4 py-3 font-medium text-center">Planejado</th>
                                            <th className="px-4 py-3 font-medium text-center">Executado</th>
                                            <th className="px-4 py-3 font-medium text-center">Passado</th>
                                            <th className="px-4 py-3 font-medium text-center">Falha</th>
                                            <th className="px-4 py-3 font-medium text-center">Bloq</th>
                                            <th className="px-4 py-3 font-medium text-center">Status</th>
                                            <th className="px-4 py-3 font-medium text-center">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {paginatedSuites.map((suite) => (
                                            <tr key={suite.id} className="transition-all group hover:bg-white/5">
                                                <td className="px-4 py-3">
                                                    <span className="font-bold text-sm text-[var(--text-primary)]">{suite.nome}</span>
                                                </td>
                                                <td className="px-4 py-3 text-center text-[10px] text-[var(--text-secondary)]">
                                                    {format(new Date(suite.data_inicio), 'dd/MM')} - {format(new Date(suite.data_fim), 'dd/MM')}
                                                </td>
                                                <td className="px-4 py-3 text-center font-bold text-[var(--text-primary)]">
                                                    {suite.total_cts}
                                                </td>
                                                <td className="px-4 py-3 text-center font-semibold text-[var(--text-primary)]">
                                                    {suiteTotals[suite.id]?.planned ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center font-semibold text-[var(--text-primary)]">
                                                    {suiteTotals[suite.id]?.executed ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center text-emerald-400">
                                                    {suiteTotals[suite.id]?.passed ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center text-rose-400">
                                                    {suiteTotals[suite.id]?.failed ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center text-amber-400">
                                                    {suiteTotals[suite.id]?.blocked ?? 0}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-semibold">
                                                        {suite.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => handleEditSuite(suite.id)}
                                                            className="p-2 rounded-xl bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-all"
                                                            title="Editar suíte"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteSuite(suite.id)}
                                                            className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                                                            title="Remover suíte"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* Paginação */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between pt-3 border-t border-white/10">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={currentPage === 1}
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-[var(--text-primary)] text-sm"
                                >
                                    <ChevronLeft size={16} />
                                    Anterior
                                </button>
                                <span className="text-xs text-[var(--text-secondary)]">
                                    Página {currentPage} de {totalPages}
                                </span>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                    disabled={currentPage === totalPages}
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-[var(--text-primary)] text-sm"
                                >
                                    Próxima
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
