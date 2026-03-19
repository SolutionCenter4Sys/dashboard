import { useState, useEffect, useMemo, useRef, Fragment } from 'react';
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
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { ImportService } from '../services/ImportService';
import { supabase } from '../supabase';
import { PopupInputField } from '../components/ui/PopupInputField';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { toast } from 'sonner';

interface ManagementProps {
    subTab?: string;
}

interface WaitingTimelineRow {
    suite_id: string;
    projeto_id: string;
    suite_nome: string;
    status_publicacao: 'draft' | 'published' | string;
    versao_planejamento: number;
}

export default function Management({ subTab = 'overview' }: ManagementProps) {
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
    const [capacidadeDia, setCapacidadeDia] = useState<number>(0);
    const [metaReteste, setMetaReteste] = useState<number>(1.6);
    const [processarCapacidade, setProcessarCapacidade] = useState<number>(1);
    const [importPreviewCount, setImportPreviewCount] = useState<number>(0);
    const [waitingTimeline, setWaitingTimeline] = useState<WaitingTimelineRow[]>([]);
    const [confirmDeleteSuiteId, setConfirmDeleteSuiteId] = useState<string | null>(null);
    const [confirmPublishSuite, setConfirmPublishSuite] = useState<TestSuite | null>(null);
    const spreadsheetInputRef = useRef<HTMLInputElement>(null);
    const SUITES_PER_PAGE = 10;

    // Active project and client info
    const activeProject = projects.find(p => p.id === activeProjectId);
    const isPublished = (suite: TestSuite) => (suite.status_publicacao ?? 'published') === 'published';
    const isDraft = (suite: TestSuite) => (suite.status_publicacao ?? 'draft') === 'draft';
    const falhasDistribuidas = useMemo(
        () => distribution.reduce((acc, plan) => acc + (plan.falha || 0), 0),
        [distribution]
    );
    const metaDiaBaseAtual = useMemo(() => {
        if (distribution.length === 0) return 0;
        const totalDistribuido = distribution.reduce((acc, plan) => acc + (plan.planejado || 0), 0);
        return totalDistribuido / distribution.length;
    }, [distribution]);
    const necessidadeDiariaComReteste = useMemo(
        () => (processarCapacidade === 1 ? metaDiaBaseAtual + (falhasDistribuidas * metaReteste) : metaDiaBaseAtual),
        [processarCapacidade, metaDiaBaseAtual, falhasDistribuidas, metaReteste]
    );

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

    useEffect(() => {
        const loadTeamConfig = async () => {
            if (!activeProjectId || !supabase) return;
            const { data } = await supabase
                .from('configuracao_time')
                .select('processar_capacidade, capacidade_dia, meta_reteste')
                .eq('projeto_id', activeProjectId)
                .maybeSingle();
            if (data) {
                setProcessarCapacidade(Number(data.processar_capacidade ?? 1));
                setCapacidadeDia(Number(data.capacidade_dia || 0));
                setMetaReteste(Number(data.meta_reteste || 1.6));
            } else {
                setProcessarCapacidade(1);
                setCapacidadeDia(0);
                setMetaReteste(1.6);
            }
        };
        void loadTeamConfig();
    }, [activeProjectId]);

    useEffect(() => {
        const loadWaitingTimeline = async () => {
            if (!activeProjectId || !supabase) {
                setWaitingTimeline([]);
                return;
            }
            const { data } = await supabase
                .from('vw_timeline_espera')
                .select('*')
                .eq('projeto_id', activeProjectId);
            setWaitingTimeline((data ?? []) as WaitingTimelineRow[]);
        };
        void loadWaitingTimeline();
    }, [activeProjectId, suites]);

    const handleCreateNew = () => {
        setSelectedSuiteId(null);
        setIsPlanningEditorOpen(true);
    };

    const handleEditSuite = (suiteId: string) => {
        setSelectedSuiteId(suiteId);
        setIsPlanningEditorOpen(true);
    };

    const handleDeleteSuite = (suiteId: string) => {
        setConfirmDeleteSuiteId(suiteId);
    };

    const doDeleteSuite = async () => {
        if (!confirmDeleteSuiteId) return;
        await deleteSuite(confirmDeleteSuiteId);
        if (selectedSuiteId === confirmDeleteSuiteId) {
            setSelectedSuiteId(null);
            setIsPlanningEditorOpen(false);
        }
        setConfirmDeleteSuiteId(null);
    };

    const saveTeamConfig = async () => {
        if (!activeProjectId || !supabase) return;
        const payload = {
            projeto_id: activeProjectId,
            processar_capacidade: processarCapacidade === 1 ? 1 : 0,
            capacidade_dia: capacidadeDia,
            meta_reteste: metaReteste,
        };
        const { error } = await supabase.from('configuracao_time').upsert(payload, { onConflict: 'projeto_id' });
        if (error) {
            toast.error(`Erro ao salvar capacidade do time: ${error.message}`);
            return;
        }
        toast.success('Configuração de capacidade salva.');
    };

    const handleImportPlanningSpreadsheet = async (file: File) => {
        try {
            const rows = await ImportService.parseSpreadsheet(file);
            setImportPreviewCount(rows.length);
            if (rows.length === 0) {
                toast.error('Planilha vazia ou sem linhas de dados.');
                return;
            }

            const sample = rows[0] || {};
            const keys = Object.keys(sample);
            const countKey = keys.find((k) =>
                ['ct', 'cenario', 'cenário', 'total', 'quantidade'].some((kw) => k.includes(kw))
            );
            const totalFromColumn = countKey
                ? rows.reduce((acc, row) => acc + (Number(row[countKey] || 0) || 0), 0)
                : 0;

            const total = totalFromColumn > 0 ? totalFromColumn : rows.length;
            setFormData((prev) => ({ ...prev, total_cts: total }));
            toast.success(`Planilha importada. Total sugerido: ${total} CTs.`);
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            toast.error(`Erro ao importar planilha: ${message}`);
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
        
        // Calcular CTs por dia (meta diária com margem de reteste quando configurada)
        const ctsPorDiaBase = Math.floor(totalCTs / diasUteis);
        const remainder = totalCTs % diasUteis;
        const necessidadeComReteste = processarCapacidade === 1
            ? ctsPorDiaBase + (falhasDistribuidas * metaReteste)
            : ctsPorDiaBase;
        if (processarCapacidade === 1 && capacidadeDia > 0 && necessidadeComReteste > capacidadeDia) {
            toast.warning(
                `Risco de capacidade: necessidade ${necessidadeComReteste.toFixed(1)} CT/dia > capacidade ${capacidadeDia.toFixed(1)} CT/dia.`
            );
        }
        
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
                const amount = dayIndex < remainder ? ctsPorDiaBase + 1 : ctsPorDiaBase;
                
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
            toast.error(t('management_page.select_project_and_title'));
            return;
        }

        // Validar distribuição - BLOQUEIO CRÍTICO
        if (distribution.length > 0 && !isDistributionValid) {
            const totalExecuted = distribution.reduce((acc, curr) => acc + (curr.executado || 0), 0);
            const expectedTotal = totalExecuted > 0 ? totalExecuted : (formData.total_cts || 0);
            const referenceLabel = totalExecuted > 0 ? 'executado' : 'planejado';
            toast.error(`Total distribuído (${totalPlanned}) ≠ total ${referenceLabel} (${expectedTotal}). Diferença: ${distributionDiff > 0 ? '+' : ''}${distributionDiff} CTs.`);
            return;
        }

        try {
            // Map status to DB enum: 'Não Iniciado', 'Em Progresso', 'Concluído'
            const dbStatus = formData.status === 'Planejamento' ? 'Não Iniciado' :
                formData.status === 'Em Progresso' ? 'Em Progresso' : 'Concluído';

            const suiteToSave: Omit<TestSuite, 'id'> = {
                nome: formData.nome || t('common.new'),
                total_cts: formData.total_cts || 0,
                data_inicio: formData.data_inicio || new Date().toISOString().split('T')[0],
                data_fim: formData.data_fim || new Date().toISOString().split('T')[0],
                status: dbStatus,
                status_publicacao: selectedSuiteId ? (formData.status_publicacao ?? 'draft') : 'draft',
                publicado_em: selectedSuiteId ? (formData.publicado_em ?? null) : null,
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

            // Save Distribution
            if (distribution.length > 0 && suiteId) {
                const plansWithDefaults = distribution.map(d => {
                    const isNewPlan = d.id.toString().includes('.');
                    if (isNewPlan) {
                        return {
                            ...d,
                            suite_id: suiteId as string,
                            executado: 0, na: 0, passado: 0, falha: 0,
                            bloqueado: 0, cancelado: 0, em_execucao: 0,
                            liberado: 0, nao_liberado: 0
                        };
                    }
                    return { ...d, suite_id: suiteId as string };
                });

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

            toast.success(t('management_page.saved_success'));
            setIsPlanningEditorOpen(false);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Erro desconhecido ao salvar.';
            toast.error(`Erro ao salvar: ${message}`);
            console.error('handleSave error:', err);
        }
    };

    const handlePublishSuite = (suite: TestSuite) => {
        setConfirmPublishSuite(suite);
    };

    const doPublishSuite = async () => {
        if (!confirmPublishSuite) return;
        await updateSuite({
            ...confirmPublishSuite,
            status_publicacao: 'published',
            publicado_em: new Date().toISOString(),
        });
        toast.success('Planejamento publicado com sucesso.');
        setConfirmPublishSuite(null);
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

    const displayedSuites = filteredSuites.filter((suite) => {
        if (subTab === 'draft') return isDraft(suite);
        if (subTab === 'overview') return isPublished(suite);
        return true;
    });

    const readySuites = displayedSuites.filter((suite) => Boolean(suite.data_inicio && suite.data_fim));

    // Paginação
    const totalPages = Math.max(1, Math.ceil(readySuites.length / SUITES_PER_PAGE));
    const paginatedSuites = readySuites.slice(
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

        return readySuites.reduce((acc, suite) => {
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
    }, [readySuites, dailyPlans]);

    const timelineData = useMemo(() => {
        const byDay = new Map<string, { planejado: number; finalizado: number }>();
        dailyPlans
            .filter((plan) => displayedSuites.some((suite) => suite.id === plan.suite_id))
            .forEach((plan) => {
                const row = byDay.get(plan.data) || { planejado: 0, finalizado: 0 };
                row.planejado += plan.planejado || 0;
                row.finalizado += (plan.passado || 0) + (plan.na || 0) + (plan.cancelado || 0);
                byDay.set(plan.data, row);
            });

        return Array.from(byDay.entries())
            .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
            .map(([date, values]) => ({
                dia: format(parseISO(date), 'dd/MM'),
                planejado: values.planejado,
                finalizado: values.finalizado,
            }));
    }, [dailyPlans, displayedSuites]);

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
        <div id="management-content" className="ui-page ui-flat-shell">
            <div className="ui-page-header">
                <div className="min-w-0">
                    <h1 className="ui-page-title">{t('management_page.title')}</h1>
                    <p className="ui-page-subtitle">{t('management_page.subtitle')}</p>
                </div>
                <div className="ui-toolbar">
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
                        className="shrink-0 ui-btn-secondary px-4 py-2 rounded-lg inline-flex items-center gap-2 text-sm font-semibold"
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

            {subTab === 'draft' && (
                <div className="ui-card grid grid-cols-1 xl:grid-cols-3 gap-4">
                    <div className="xl:col-span-2">
                        <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2">Pré-planejamento por Capacidade</h3>
                        <p className="text-xs text-[var(--text-secondary)] mb-3">
                            Importe um Excel/CSV para sugerir o esforço diário com base na capacidade do time e margem de reteste.
                        </p>
                        <div className="flex flex-wrap items-end gap-3">
                            <PopupInputField
                                label="Processar capacidade (1=sim, 0=não)"
                                type="number"
                                min={0}
                                step={1}
                                value={processarCapacidade}
                                onChange={(value) => setProcessarCapacidade(Number(value) === 1 ? 1 : 0)}
                            />
                            <PopupInputField
                                label="Capacidade/dia"
                                type="number"
                                min={0}
                                value={capacidadeDia}
                                onChange={(value) => setCapacidadeDia(Number(value) || 0)}
                            />
                            <PopupInputField
                                label="Meta reteste (fator)"
                                type="number"
                                min={0.1}
                                step={0.1}
                                value={metaReteste}
                                onChange={(value) => setMetaReteste(Number(value) || 1.6)}
                            />
                            <button
                                onClick={() => { void saveTeamConfig(); }}
                                className="ui-btn-primary px-3 py-2 rounded-md text-xs"
                            >
                                Salvar capacidade
                            </button>
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <label className="text-xs text-[var(--text-secondary)]">Importar planilha (xlsx/csv)</label>
                        <input
                            ref={spreadsheetInputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleImportPlanningSpreadsheet(file);
                            }}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => spreadsheetInputRef.current?.click()}
                            className="px-3 py-2 rounded-md border border-white/20 bg-white/5 hover:bg-white/10 text-xs text-[var(--text-primary)] text-left"
                        >
                            Selecionar arquivo em pop-up
                        </button>
                        <p className="text-xs text-[var(--text-secondary)]">
                            Linhas importadas: <strong className="text-[var(--text-primary)]">{importPreviewCount}</strong>
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                            Necessidade com reteste (Meta + Falhas x {metaReteste}): <strong className="text-orange-400">{necessidadeDiariaComReteste.toFixed(1)} CT/dia</strong>
                            {processarCapacidade === 0 && <span className="ml-2 text-amber-400">(ignorada porque Processar=0)</span>}
                        </p>
                        <button
                            onClick={handleRedistribute}
                            className="px-3 py-2 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-semibold"
                        >
                            Sugerir esforço diário
                        </button>
                    </div>
                </div>
            )}

            <div className="ui-card flex flex-col gap-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg tracking-tight">{t('management_page.suites_list')}</h3>
                        {readySuites.length > 0 && (
                            <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full border border-blue-500/20">
                                {readySuites.length} {readySuites.length === 1 ? 'suíte' : 'suítes'}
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
                            {subTab === 'timeline' ? (
                                <div className="h-[360px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={timelineData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="var(--sidebar-border)" />
                                            <XAxis dataKey="dia" stroke="var(--text-secondary)" />
                                            <YAxis stroke="var(--text-secondary)" />
                                            <Tooltip />
                                            <Legend />
                                            <Line type="monotone" dataKey="planejado" name="Planejado por dia" stroke="#64748b" strokeWidth={2} />
                                            <Line type="monotone" dataKey="finalizado" name="Finalizado por dia" stroke="#FF5C00" strokeWidth={3} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : readySuites.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-center p-8 gap-4 opacity-50">
                                    <p className="text-sm text-[var(--text-secondary)]">
                                        {subTab === 'draft'
                                            ? 'Nenhum pré-planejamento em rascunho encontrado para este projeto.'
                                            : t('management_page.no_suite_found_for_project')}
                                    </p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="border-b border-white/5 text-[var(--text-secondary)] text-[11px] tracking-wide">
                                            <th className="px-4 py-3 font-medium">Suíte de Teste</th>
                                            <th className="px-4 py-3 font-medium text-center">Período</th>
                                            <th className="px-4 py-3 font-medium text-center">Total CTs</th>
                                            <th className="px-4 py-3 font-medium text-center">Executado</th>
                                            <th className="px-4 py-3 font-medium text-center">Passado</th>
                                            <th className="px-4 py-3 font-medium text-center">Falha</th>
                                            <th className="px-4 py-3 font-medium text-center">Bloq</th>
                                            <th className="px-4 py-3 font-medium text-center">Status</th>
                                            <th className="px-4 py-3 font-medium text-center">Publicação</th>
                                            <th className="px-4 py-3 font-medium text-center">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {paginatedSuites.map((suite) => (
                                            <Fragment key={suite.id}>
                                            <tr className="transition-all group hover:bg-white/5">
                                                <td className="px-4 py-3">
                                                    <span className="font-bold text-sm text-[var(--text-primary)]">{suite.nome}</span>
                                                </td>
                                                <td className="px-4 py-3 text-center text-[10px] text-[var(--text-secondary)]">
                                                    {suite.data_inicio && suite.data_fim
                                                        ? `${format(new Date(suite.data_inicio), 'dd/MM')} - ${format(new Date(suite.data_fim), 'dd/MM')}`
                                                        : 'Timeline de Espera'}
                                                </td>
                                                <td className="px-4 py-3 text-center font-bold text-[var(--text-primary)]">
                                                    {suite.total_cts}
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
                                                    <select
                                                        value={suite.status}
                                                        onChange={(e) => { void updateSuite({ ...suite, status: e.target.value }); }}
                                                        className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-semibold border border-blue-500/30 cursor-pointer hover:bg-blue-500/30 transition-colors outline-none"
                                                        title="Alterar status manualmente"
                                                    >
                                                        <option value="Não Iniciado">Não Iniciado</option>
                                                        <option value="Em Progresso">Em Progresso</option>
                                                        <option value="Concluído">Concluído</option>
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                                        isPublished(suite)
                                                            ? 'bg-emerald-500/20 text-emerald-400'
                                                            : 'bg-amber-500/20 text-amber-400'
                                                    }`}>
                                                        {isPublished(suite) ? 'Publicado' : 'Rascunho'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        {isDraft(suite) && (
                                                            <button
                                                                onClick={() => { void handlePublishSuite(suite); }}
                                                                className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all"
                                                                title="Publicar planejamento"
                                                            >
                                                                Publicar
                                                            </button>
                                                        )}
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
                                            <tr className="bg-white/[0.02] border-b border-white/5">
                                                <td colSpan={10} className="px-4 py-2 text-[11px] text-[var(--text-secondary)]">
                                                    Replanejamentos: <strong className="text-[var(--text-primary)]">{Math.max((suite.versao_planejamento ?? 1) - 1, 0)}</strong>
                                                    {' '}| Planejamento em aberto:{' '}
                                                    <strong className={isDraft(suite) ? 'text-amber-400' : 'text-emerald-400'}>
                                                        {isDraft(suite) ? 'Sim' : 'Não'}
                                                    </strong>
                                                </td>
                                            </tr>
                                            </Fragment>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {(subTab === 'timeline' || subTab === 'overview') && waitingTimeline.length > 0 && (
                            <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                                <h4 className="text-sm font-semibold text-amber-300 mb-2">Timeline de Espera</h4>
                                <div className="space-y-1">
                                    {waitingTimeline.map((row) => (
                                        <div key={row.suite_id} className="text-xs text-[var(--text-secondary)]">
                                            <span className="text-[var(--text-primary)] font-semibold">{row.suite_nome}</span>
                                            {' '}• Versão {row.versao_planejamento}
                                            {' '}• {row.status_publicacao === 'draft' ? 'Rascunho' : 'Publicado'}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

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

            <ConfirmDialog
                isOpen={!!confirmDeleteSuiteId}
                title="Excluir suíte"
                message={`Tem certeza que deseja excluir "${suites.find(s => s.id === confirmDeleteSuiteId)?.nome}"? Esta ação não pode ser desfeita.`}
                confirmLabel="Excluir"
                onConfirm={doDeleteSuite}
                onCancel={() => setConfirmDeleteSuiteId(null)}
            />

            <ConfirmDialog
                isOpen={!!confirmPublishSuite}
                title="Publicar planejamento"
                message={`Publicar o planejamento da suíte "${confirmPublishSuite?.nome}"?`}
                confirmLabel="Publicar"
                variant="warning"
                onConfirm={doPublishSuite}
                onCancel={() => setConfirmPublishSuite(null)}
            />
        </div>
    );
}
