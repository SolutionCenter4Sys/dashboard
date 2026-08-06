import { useState, useEffect, useMemo, useRef, Fragment } from 'react';
import { Plus, AlertTriangle, FileText, ChevronDown, Pencil, Trash2, Upload, Download, CheckSquare, Square, CheckCheck, X } from 'lucide-react';
import { PaginationBar } from '../components/ui/PaginationBar';
import { useData } from '../contexts/DataContext';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import type { TestSuite, DailyPlan } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { getSuiteOwnership, upsertSuiteOwnership } from '../utils/qaInputs';
import { exportToPDF } from '../services/ExportService';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { PlanningEditor, type BatchSuiteItem } from '../components/management/PlanningEditor';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { ImportService } from '../services/ImportService';
import { supabase } from '../supabase';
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
    const [listPanelOpen, setListPanelOpen] = useState(true);
    const formPanelRef = useRef<HTMLDivElement>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [suitesPerPage, setSuitesPerPage] = useState(10);
    const [capacidadeDia, setCapacidadeDia] = useState<number>(0);
    // metaReteste e processarCapacidade: somente leitura (edição na aba Capacidade)
    const [metaReteste, setMetaReteste] = useState<number>(1.6);
    const [processarCapacidade, setProcessarCapacidade] = useState<number>(1);
    const [waitingTimeline, setWaitingTimeline] = useState<WaitingTimelineRow[]>([]);
    const [confirmDeleteSuiteId, setConfirmDeleteSuiteId] = useState<string | null>(null);
    const [confirmPublishSuite, setConfirmPublishSuite] = useState<TestSuite | null>(null);

    // Multi-seleção
    const [selectedSuiteIds, setSelectedSuiteIds] = useState<Set<string>>(new Set());
    const [bulkStatus, setBulkStatus] = useState('');
    const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
    const spreadsheetInputRef = useRef<HTMLInputElement>(null);
    const suiteImportRef = useRef<HTMLInputElement>(null);
    const [importPreview, setImportPreview] = useState<{
        suites: Omit<TestSuite, 'id' | 'created_at'>[];
        fileName: string;
    } | null>(null);
    // Suítes vindas de importação para pré-popular o PlanningEditor
    const [importedEditorSuites, setImportedEditorSuites] = useState<Omit<TestSuite, 'id' | 'created_at'>[]>([]);
    const [importEditorKey, setImportEditorKey] = useState(0);

    // Active project and client info
    const activeProject = projects.find(p => p.id === activeProjectId);
    const isPublished = (suite: TestSuite) => (suite.status_publicacao ?? 'published') === 'published';
    const isDraft = (suite: TestSuite) => (suite.status_publicacao ?? 'draft') === 'draft';
    const falhasDistribuidas = useMemo(
        () => distribution.reduce((acc, plan) => acc + (plan.falha || 0), 0),
        [distribution]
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
                setCapacidadeDia(Number(data.capacidade_dia || 0));
                setMetaReteste(Number(data.meta_reteste || 1.6));
                setProcessarCapacidade(Number(data.processar_capacidade ?? 1));
            } else {
                setCapacidadeDia(0);
                setMetaReteste(1.6);
                setProcessarCapacidade(1);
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

    // Reseta página ao trocar projeto, busca ou sub-aba
    useEffect(() => {
        setCurrentPage(1);
    }, [activeProjectId, searchTerm, subTab]);

    const handleCreateNew = () => {
        setSelectedSuiteId(null);
        setIsPlanningEditorOpen(true);
        setTimeout(() => formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    };

    const handleEditSuite = (suiteId: string) => {
        setSelectedSuiteId(suiteId);
        setIsPlanningEditorOpen(true);
        setTimeout(() => formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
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

    // ── Ações em massa ──
    const toggleSelectSuite = (id: string) => {
        setSelectedSuiteIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selectedSuiteIds.size === paginatedSuites.length) {
            setSelectedSuiteIds(new Set());
        } else {
            setSelectedSuiteIds(new Set(paginatedSuites.map(s => s.id)));
        }
    };

    const clearSelection = () => setSelectedSuiteIds(new Set());

    const doBulkDelete = async () => {
        const ids = Array.from(selectedSuiteIds);
        for (const id of ids) {
            await deleteSuite(id);
        }
        clearSelection();
        setConfirmBulkDelete(false);
        toast.success(`${ids.length} suíte(s) excluída(s).`);
    };

    const doBulkStatusChange = async (status: string) => {
        if (!status) return;
        const ids = Array.from(selectedSuiteIds);
        const suitesToUpdate = readySuites.filter(s => ids.includes(s.id));
        for (const suite of suitesToUpdate) {
            await updateSuite({ ...suite, status });
        }
        clearSelection();
        setBulkStatus('');
        toast.success(`Status de ${ids.length} suíte(s) atualizado para "${status}".`);
    };

    const doBulkPublish = async () => {
        const ids = Array.from(selectedSuiteIds);
        const drafts = readySuites.filter(s => ids.includes(s.id) && isDraft(s));
        for (const suite of drafts) {
            await updateSuite({ ...suite, status_publicacao: 'published' });
        }
        clearSelection();
        toast.success(`${drafts.length} suíte(s) publicada(s).`);
    };

    const handleImportPlanningSpreadsheet = async (file: File) => {
        try {
            const rows = await ImportService.parseSpreadsheet(file);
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
                frente_responsavel: formData.frente_responsavel ?? null,
                cenario: formData.cenario ?? null,
                total_cenarios: formData.total_cenarios ?? null,
                versao_planejamento: formData.versao_planejamento ?? 0,
                entra_nos_totais: formData.entra_nos_totais !== false,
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

    /** Salva múltiplas suítes novas de uma vez (modo batch do PlanningEditor) */
    const handleBatchSave = async (batch: BatchSuiteItem[]) => {
        if (!activeProjectId) {
            toast.error(t('management_page.select_project_and_title'));
            return;
        }
        let savedCount = 0;
        const errors: string[] = [];

        for (const item of batch) {
            const fd = item.formData;
            if (!fd.nome?.trim()) continue;

            const suiteToSave: Omit<TestSuite, 'id'> = {
                nome: fd.nome,
                total_cts: fd.total_cts || fd.total_cenarios || 0,
                data_inicio: fd.data_inicio || new Date().toISOString().split('T')[0],
                data_fim: fd.data_fim || new Date().toISOString().split('T')[0],
                status: 'Não Iniciado',
                status_publicacao: 'draft',
                publicado_em: null,
                projeto_id: activeProjectId,
                frente_responsavel: fd.frente_responsavel ?? null,
                cenario: fd.cenario ?? null,
                total_cenarios: fd.total_cenarios ?? null,
                versao_planejamento: fd.versao_planejamento ?? 0,
                entra_nos_totais: fd.entra_nos_totais !== false,
            };

            try {
                const newSuite = await addSuite(suiteToSave, true);
                savedCount++;

                if (item.distribution.length > 0) {
                    const plansToUpload = item.distribution.map(({ id, ...rest }) => ({
                        ...rest,
                        suite_id: newSuite.id,
                        executado: 0, na: 0, passado: 0, falha: 0,
                        bloqueado: 0, cancelado: 0, em_execucao: 0,
                        liberado: 0, nao_liberado: 0,
                    }));
                    await saveDailyPlans(plansToUpload as DailyPlan[]);
                }

                if (profile?.email) {
                    upsertSuiteOwnership({
                        suiteId: newSuite.id,
                        creatorEmail: profile.email,
                        editorEmail: profile.email,
                    });
                }
            } catch (err) {
                const msg =
                    err instanceof Error
                        ? err.message
                        : (typeof err === 'object' && err !== null && 'message' in err)
                            ? String((err as { message: unknown }).message)
                            : JSON.stringify(err) || 'Erro desconhecido';
                errors.push(`"${fd.nome}": ${msg}`);
                console.error('[batch save] erro na suíte', fd.nome, err);
            }
        }

        if (savedCount > 0) {
            toast.success(`${savedCount} suíte${savedCount > 1 ? 's' : ''} salva${savedCount > 1 ? 's' : ''} com sucesso!`);
            setIsPlanningEditorOpen(false);
            setImportedEditorSuites([]);
            setListPanelOpen(true);
            setTimeout(() => {
                document.getElementById('suites-list-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
        }

        if (errors.length > 0) {
            // Extrai o motivo único (todas as suítes geralmente falham pelo mesmo motivo)
            const uniqueReasons = [...new Set(errors.map(e => e.split(': ').slice(1).join(': ')))];
            const reason = uniqueReasons.length === 1 ? `Motivo: ${uniqueReasons[0]}` : errors[0];
            toast.error(
                `${errors.length} suíte${errors.length > 1 ? 's' : ''} não salva${errors.length > 1 ? 's' : ''}.${errors.length > 1 ? ` (+${errors.length - 1} outras)` : ''} ${reason}`,
                { duration: 10000 }
            );
        }

        if (savedCount === 0 && errors.length === 0) {
            toast.warning('Nenhuma suíte foi processada. Verifique se os campos obrigatórios estão preenchidos.');
        }
    };

    const handleDownloadTemplate = () => {
        ImportService.downloadSuiteTemplate();
        toast.info('Modelo CSV baixado. Preencha e importe o arquivo.');
    };

    const handleSuiteImportFile = async (file: File) => {
        if (!activeProjectId) {
            toast.error('Selecione um projeto antes de importar.');
            return;
        }
        try {
            const rows = await ImportService.parseSpreadsheet(file);
            if (rows.length === 0) {
                toast.error('Arquivo vazio ou sem linhas de dados reconhecíveis.');
                return;
            }
            const suites = ImportService.mapToSuites(rows, activeProjectId);
            if (suites.length === 0) {
                toast.error('Nenhuma suíte válida encontrada no arquivo.');
                return;
            }
            setImportPreview({ suites, fileName: file.name });
        } catch (err) {
            toast.error(`Erro ao ler o arquivo: ${err instanceof Error ? err.message : String(err)}`);
        }
    };

    /** Carrega as suítes do preview no PlanningEditor para revisão e redistribuição */
    const confirmSuiteImport = () => {
        if (!importPreview || !activeProjectId) return;
        const suitesWithProject = importPreview.suites.map(s => ({
            ...s,
            projeto_id: activeProjectId,
        }));
        setImportedEditorSuites(suitesWithProject);
        setImportEditorKey(k => k + 1);
        setIsPlanningEditorOpen(true);
        setImportPreview(null);
        if (suiteImportRef.current) suiteImportRef.current.value = '';
        toast.success(
            `${suitesWithProject.length} suíte${suitesWithProject.length > 1 ? 's' : ''} carregada${suitesWithProject.length > 1 ? 's' : ''} no editor. Distribua os CTs e clique em Salvar.`
        );
        // Rolagem suave até o editor
        setTimeout(() => {
            document.getElementById('planning-editor-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    const handlePublishSuite = (suite: TestSuite) => {
        setConfirmPublishSuite(suite);
    };

    const doPublishSuite = async () => {
        if (!confirmPublishSuite) return;
        if (capacityAlert) {
            toast.warning(
                `Publicando com aviso de capacidade: pico ${capacityAlert.peak} > ${capacityAlert.capacidade} CTs/dia.`
            );
        }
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

    const capacityAlert = useMemo(() => {
        if (processarCapacidade !== 1 || capacidadeDia <= 0 || distribution.length === 0) {
            return null;
        }
        const peak = distribution.reduce((max, d) => Math.max(max, d.planejado || 0), 0);
        if (peak <= capacidadeDia) return null;
        return {
            peak,
            capacidade: capacidadeDia,
            excess: peak - capacidadeDia,
        };
    }, [processarCapacidade, capacidadeDia, distribution]);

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
        // 'draft' sub-tab filtra só rascunhos; todos os outros sub-tabs mostram tudo
        if (subTab === 'draft') return isDraft(suite);
        return true;
    });

    // Mostra TODAS as suítes filtradas — sem exclusão por datas
    const readySuites = displayedSuites;

    // Paginação
    const totalPages = Math.max(1, Math.ceil(readySuites.length / suitesPerPage));
    const paginatedSuites = readySuites.slice(
        (currentPage - 1) * suitesPerPage,
        currentPage * suitesPerPage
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

                    {/* Baixar modelo CSV */}
                    <button
                        onClick={handleDownloadTemplate}
                        className="shrink-0 ui-btn-secondary px-4 py-2 rounded-lg inline-flex items-center gap-2 text-sm font-semibold"
                        title="Baixar modelo CSV para preenchimento"
                    >
                        <Download size={16} />
                        Modelo CSV
                    </button>

                    {/* Importar planilha */}
                    <input
                        ref={suiteImportRef}
                        type="file"
                        accept=".csv,.xlsx,.xls"
                        className="hidden"
                        onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) void handleSuiteImportFile(file);
                        }}
                    />
                    <button
                        onClick={() => suiteImportRef.current?.click()}
                        disabled={!activeProjectId}
                        className="shrink-0 ui-btn-secondary px-4 py-2 rounded-lg inline-flex items-center gap-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        title={activeProjectId ? 'Importar suítes de uma planilha' : 'Selecione um projeto primeiro'}
                    >
                        <Upload size={16} />
                        Importar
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

            {/* ── Seção 1: Formulário de cadastro/edição (recolhível) ── */}
            <div ref={formPanelRef} className="ui-card overflow-hidden p-0">
                <div className="flex items-center justify-between px-5 py-3.5">
                    <button
                        type="button"
                        onClick={() => setIsPlanningEditorOpen(o => !o)}
                        className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity flex-1"
                    >
                        <span className="text-base font-bold text-[var(--text-primary)]">
                            {selectedSuiteId ? 'Editar Suíte de Testes' : 'Cadastrar Suíte de Testes'}
                        </span>
                        {isPlanningEditorOpen && selectedSuiteId && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--brand-accent)]/10 border border-[var(--brand-accent)]/30 text-[var(--brand-accent)]">
                                Editando
                            </span>
                        )}
                        <ChevronDown
                            size={18}
                            className={`text-[var(--text-secondary)] transition-transform duration-200 ${isPlanningEditorOpen ? 'rotate-180' : ''}`}
                        />
                    </button>
                    {/* Ferramentas de planejamento individual */}
                    <div className="flex items-center gap-2 shrink-0">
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
                            title="Importar planilha para sugerir total de CTs"
                            onClick={() => spreadsheetInputRef.current?.click()}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            <Upload size={13} />
                            <span className="hidden sm:inline">Importar xlsx</span>
                        </button>
                        <button
                            type="button"
                            title="Sugerir distribuição de CTs por dia útil"
                            onClick={handleRedistribute}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-orange-500/20 bg-orange-500/10 hover:bg-orange-500/20 text-xs text-orange-300 transition-colors"
                        >
                            <span className="hidden sm:inline">Sugerir esforço</span>
                            <span className="sm:hidden">Auto</span>
                        </button>
                    </div>
                </div>

                {capacityAlert && (
                    <div
                        role="alert"
                        className="mx-4 mb-3 rounded-xl border border-amber-400/50 bg-amber-400/10 px-4 py-3 flex items-start gap-3"
                    >
                        <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={18} />
                        <div>
                            <p className="text-sm font-bold text-amber-300">
                                O plano do dia passa da capacidade do time
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] mt-1">
                                Pico de {capacityAlert.peak} CTs/dia (capacidade {capacityAlert.capacidade}, excedente +{capacityAlert.excess}).
                                Aviso obrigatório — publicação não é bloqueada neste ciclo.
                            </p>
                        </div>
                    </div>
                )}
                {isPlanningEditorOpen && (
                    <div id="planning-editor-section" className="border-t border-[var(--card-border)]">
                        <PlanningEditor
                            isOpen={true}
                            inline={true}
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
                            onBatchSave={handleBatchSave}
                            onClose={() => { setIsPlanningEditorOpen(false); setSelectedSuiteId(null); }}
                            onToggleDistribution={() => setShowDistribution(v => !v)}
                            importedSuites={importedEditorSuites}
                            importKey={importEditorKey}
                        />
                    </div>
                )}
            </div>

            {/* ── Seção 2: Lista de suítes cadastradas (recolhível) ── */}
            <div id="suites-list-section" className="ui-card overflow-hidden p-0">
                <button
                    type="button"
                    onClick={() => setListPanelOpen(o => !o)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <span className="text-base font-bold text-[var(--text-primary)]">{t('management_page.suites_list')}</span>
                        {readySuites.length > 0 && (
                            <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full border border-blue-500/20">
                                {readySuites.length} {readySuites.length === 1 ? 'suíte' : 'suítes'}
                            </span>
                        )}
                    </div>
                    <ChevronDown
                        size={18}
                        className={`text-[var(--text-secondary)] transition-transform duration-200 ${listPanelOpen ? 'rotate-180' : ''}`}
                    />
                </button>

            {listPanelOpen && <div className="border-t border-[var(--card-border)] px-5 py-4 flex flex-col gap-4">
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
                            ) : (<>
                                {/* Bulk action toolbar */}
                                {selectedSuiteIds.size > 0 && (
                                    <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-orange-500/10 border border-orange-500/20 flex-wrap">
                                        <span className="text-xs font-semibold text-orange-400 mr-1">
                                            <CheckCheck size={14} className="inline mr-1" />
                                            {t('management_page.selected_items_count', { count: selectedSuiteIds.size })}
                                        </span>
                                        <select
                                            value={bulkStatus}
                                            onChange={(e) => { void doBulkStatusChange(e.target.value); }}
                                            className="text-xs px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--card-border)] text-[var(--text-secondary)] outline-none cursor-pointer"
                                            title={t('management_page.bulk_change_status')}
                                        >
                                            <option value="">{t('management_page.bulk_change_status')}</option>
                                            <option value="Não Iniciado">{t('management_page.status_not_started')}</option>
                                            <option value="Em Progresso">{t('management_page.status_in_progress')}</option>
                                            <option value="Concluído">{t('management_page.status_concluded')}</option>
                                        </select>
                                        <button
                                            onClick={() => { void doBulkPublish(); }}
                                            className="text-xs px-3 py-1 rounded-lg bg-teal-500/10 text-teal-400 hover:bg-teal-500 hover:text-white transition-all border border-teal-500/20"
                                        >
                                            {t('management_page.bulk_publish')}
                                        </button>
                                        <button
                                            onClick={() => setConfirmBulkDelete(true)}
                                            className="text-xs px-3 py-1 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all border border-rose-500/20"
                                        >
                                            <Trash2 size={12} className="inline mr-1" />
                                            {t('management_page.bulk_delete')}
                                        </button>
                                        <button
                                            onClick={clearSelection}
                                            className="ml-auto text-xs px-2 py-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                                            title={t('common_actions.clear_selection')}
                                        >
                                            <X size={14} className="inline" />
                                        </button>
                                    </div>
                                )}

                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="border-b border-white/5 text-[var(--text-secondary)] text-[11px] tracking-wide">
                                            <th className="px-3 py-3 w-8">
                                                <button
                                                    onClick={toggleSelectAll}
                                                    className="text-[var(--text-secondary)] hover:text-orange-400 transition-colors"
                                                    title={selectedSuiteIds.size === paginatedSuites.length ? t('management_page.deselect_all') : t('management_page.select_all_page')}
                                                >
                                                    {selectedSuiteIds.size === paginatedSuites.length && paginatedSuites.length > 0
                                                        ? <CheckSquare size={15} />
                                                        : <Square size={15} />
                                                    }
                                                </button>
                                            </th>
                                            <th className="px-4 py-3 font-medium">Suíte de Teste</th>
                                            <th className="px-4 py-3 font-medium text-center">Frente</th>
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
                                                <td className="px-3 py-3">
                                                    <button
                                                        onClick={() => toggleSelectSuite(suite.id)}
                                                        className={`transition-colors ${selectedSuiteIds.has(suite.id) ? 'text-orange-400' : 'text-[var(--text-secondary)] hover:text-orange-400'}`}
                                                    >
                                                        {selectedSuiteIds.has(suite.id) ? <CheckSquare size={15} /> : <Square size={15} />}
                                                    </button>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="font-bold text-sm text-[var(--text-primary)]">{suite.nome}</span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    {suite.frente_responsavel
                                                        ? <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-500">{suite.frente_responsavel}</span>
                                                        : <span className="text-[10px] text-[var(--text-secondary)]/40">—</span>
                                                    }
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
                                                <td className="px-4 py-3 text-center text-teal-400">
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
                                                            ? 'bg-teal-500/20 text-teal-400'
                                                            : 'bg-amber-500/20 text-amber-400'
                                                    }`}>
                                                        {isPublished(suite) ? t('management_page.published_label') : t('management_page.draft_label')}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        {isDraft(suite) && (
                                                            <button
                                                                onClick={() => { void handlePublishSuite(suite); }}
                                                                className="p-2 rounded-xl bg-teal-500/10 text-teal-400 hover:bg-teal-500 hover:text-white transition-all"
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
                                                <td colSpan={12} className="px-4 py-2 text-[11px] text-[var(--text-secondary)]">
                                                    {t('management_page.replans_label')}: <strong className="text-[var(--text-primary)]">{Math.max((suite.versao_planejamento ?? 1) - 1, 0)}</strong>
                                                    {' '}| {t('management_page.open_planning_label')}:{' '}
                                                    <strong className={isDraft(suite) ? 'text-amber-400' : 'text-teal-400'}>
                                                        {isDraft(suite) ? t('management_page.open_planning_yes') : t('management_page.open_planning_no')}
                                                    </strong>
                                                </td>
                                            </tr>
                                            </Fragment>
                                        ))}
                                    </tbody>
                                </table>
                            </>)}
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
                        <PaginationBar
                            currentPage={currentPage}
                            totalPages={totalPages}
                            totalItems={readySuites.length}
                            pageSize={suitesPerPage}
                            pageSizeOptions={[10, 20, 50]}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={(s) => { setSuitesPerPage(s); setCurrentPage(1); }}
                            itemLabel="suíte"
                            className="pt-3 px-0 border-t border-white/10"
                        />
                    </>
                )}
            </div>}
            </div>

            {/* ── Modal de confirmação de importação ── */}
            {importPreview && (
                <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[var(--surface)] border border-[var(--card-border)] rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
                        {/* Header */}
                        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[var(--card-border)] shrink-0">
                            <div>
                                <h3 className="text-base font-bold text-[var(--text-primary)]">Prévia da Importação</h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                    <span className="font-semibold text-[var(--brand-accent)]">{importPreview.suites.length}</span> suíte{importPreview.suites.length > 1 ? 's' : ''} encontrada{importPreview.suites.length > 1 ? 's' : ''} em <span className="font-medium">{importPreview.fileName}</span> · Confirme para abrir no editor e distribuir os CTs
                                </p>
                            </div>
                            <button
                                onClick={() => { setImportPreview(null); if (suiteImportRef.current) suiteImportRef.current.value = ''; }}
                                className="p-2 rounded-lg border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors"
                            >
                                <ChevronDown size={15} className="rotate-90" />
                            </button>
                        </div>

                        {/* Preview table */}
                        <div className="overflow-y-auto flex-1 custom-scrollbar">
                            <table className="w-full text-xs text-left border-collapse">
                                <thead className="sticky top-0 bg-[var(--surface)]">
                                    <tr className="border-b border-white/10 text-[var(--text-secondary)] text-[11px] uppercase tracking-wide">
                                        <th className="px-4 py-2.5 font-medium">#</th>
                                        <th className="px-4 py-2.5 font-medium">Título</th>
                                        <th className="px-4 py-2.5 font-medium">Frente</th>
                                        <th className="px-4 py-2.5 font-medium text-center">Início</th>
                                        <th className="px-4 py-2.5 font-medium text-center">Fim</th>
                                        <th className="px-4 py-2.5 font-medium text-center">CTs</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {importPreview.suites.map((s, i) => (
                                        <tr key={i} className="hover:bg-white/5 transition-colors">
                                            <td className="px-4 py-2 text-[var(--text-secondary)]">{i + 1}</td>
                                            <td className="px-4 py-2 font-semibold text-[var(--text-primary)] max-w-[200px] truncate">{s.nome}</td>
                                            <td className="px-4 py-2">
                                                {s.frente_responsavel
                                                    ? <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 font-semibold">{s.frente_responsavel}</span>
                                                    : <span className="text-[var(--text-secondary)]/40">—</span>}
                                            </td>
                                            <td className="px-4 py-2 text-center text-[var(--text-secondary)]">
                                                {s.data_inicio ? s.data_inicio.split('-').reverse().slice(0, 2).join('/') : '—'}
                                            </td>
                                            <td className="px-4 py-2 text-center text-[var(--text-secondary)]">
                                                {s.data_fim ? s.data_fim.split('-').reverse().slice(0, 2).join('/') : '—'}
                                            </td>
                                            <td className="px-4 py-2 text-center font-bold text-[var(--text-primary)]">{s.total_cts}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--card-border)] shrink-0">
                            <button
                                onClick={() => { setImportPreview(null); if (suiteImportRef.current) suiteImportRef.current.value = ''; }}
                                className="px-4 py-2 rounded-lg border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 text-sm font-semibold transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmSuiteImport}
                                className="px-5 py-2 rounded-lg bg-[var(--brand-accent)] hover:bg-[#e94a10] text-white text-sm font-semibold flex items-center gap-2 transition-colors"
                            >
                                <Upload size={14} />
                                Abrir {importPreview.suites.length} suíte{importPreview.suites.length > 1 ? 's' : ''} no Editor
                            </button>
                        </div>
                    </div>
                </div>
            )}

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

            <ConfirmDialog
                isOpen={confirmBulkDelete}
                title={t('management_page.bulk_delete_title')}
                message={t('management_page.bulk_delete_confirm', { count: selectedSuiteIds.size })}
                confirmLabel={t('management_page.confirm_delete_suite_label')}
                onConfirm={doBulkDelete}
                onCancel={() => setConfirmBulkDelete(false)}
            />
        </div>
    );
}
