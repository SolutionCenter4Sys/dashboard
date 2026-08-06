import { createContext, useContext, useState, useEffect, useMemo, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import type { Client, Project, TestSuite, DailyPlan, Bug } from '../types';
import { supabase } from '../supabase';
import { apiExtendConcludedProjects } from '../services/api';
import { clsx } from 'clsx';
import i18n from '../i18n';

interface DataContextType {
    // View Mode
    viewMode: 'dashboard' | 'operations';
    setViewMode: (mode: 'dashboard' | 'operations') => void;

    // Dashboard Multi-Context
    selectedClientIds: string[];
    setSelectedClientIds: Dispatch<SetStateAction<string[]>>;
    selectedProjectIds: string[];
    setSelectedProjectIds: Dispatch<SetStateAction<string[]>>;

    // Operations Single-Context
    activeProjectId: string | null;
    setActiveProjectId: (id: string | null) => void;
    activeProject: Project | null;

    // Recent Projects for Quick Switch
    recentProjects: string[];
    addToRecentProjects: (id: string) => void;

    // Filters
    statusFilter: string;
    setStatusFilter: (status: string) => void;
    statusFilters: string[];
    setStatusFilters: Dispatch<SetStateAction<string[]>>;
    dateRange: { start: string; end: string };
    setDateRange: Dispatch<SetStateAction<{ start: string; end: string }>>;
    activeDate: string;
    setActiveDate: (date: string) => void;

    clients: Client[];
    projects: Project[];
    suites: TestSuite[];
    dailyPlans: DailyPlan[];
    bugs: Bug[];

    addSuite: (suite: Omit<TestSuite, 'id'>, silent?: boolean) => Promise<TestSuite>;
    updateSuite: (suite: TestSuite) => Promise<void>;
    deleteSuite: (id: string) => Promise<void>;
    saveDailyPlans: (plans: DailyPlan[]) => Promise<void>;

    addBug: (bug: Omit<Bug, 'id' | 'created_at'>) => Promise<Bug | null>;
    updateBug: (bug: Bug) => Promise<Bug | null>;
    deleteBug: (id: string) => Promise<void>;
    importBugs: (bugs: Omit<Bug, 'id' | 'created_at'>[]) => Promise<void>;

    addClient: (client: Omit<Client, 'id'>) => Promise<Client | null>;
    updateClient: (client: Client) => Promise<void>;
    deleteClient: (id: string) => Promise<void>;

    addProject: (project: Omit<Project, 'id'>) => Promise<Project | null>;
    updateProject: (project: Project) => Promise<void>;
    deleteProject: (id: string) => Promise<void>;

    refreshData: () => Promise<void>;
    seedSuites: (projectId: string) => Promise<void>;
    loading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider = ({ children }: { children: ReactNode }) => {
    // View Mode State
    const [viewMode, setViewMode] = useState<'dashboard' | 'operations'>('dashboard');

    // Dashboard Multi-Context State
    const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
    const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);

    // Operations Single-Context State with localStorage persistence
    const [activeProjectId, setActiveProjectIdState] = useState<string | null>(
        () => localStorage.getItem('activeProjectId') || null
    );

    // Recent Projects for Quick Switch
    const [recentProjects, setRecentProjects] = useState<string[]>(() => {
        const stored = localStorage.getItem('recentProjects');
        return stored ? JSON.parse(stored) : [];
    });

    // Other State
    const [statusFilter, setStatusFilter] = useState('all');
    const [statusFilters, setStatusFilters] = useState<string[]>([]);
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [loading, setLoading] = useState(false);
    // Initialize day with local date (YYYY-MM-DD) to avoid timezone issues
    const [activeDate, setActiveDate] = useState<string>(() => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    });

    // Data State
    const [clients, setClients] = useState<Client[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [suites, setSuites] = useState<TestSuite[]>([]);
    const [dailyPlans, setDailyPlans] = useState<DailyPlan[]>([]);
    const [bugs, setBugs] = useState<Bug[]>([]);

    // Toast State
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const hasSupabase = () => {
        if (!supabase || typeof (supabase as unknown as { from?: unknown }).from !== 'function') {
            showToast(i18n.t('data_context.supabase_unavailable'), 'error');
            return false;
        }
        return true;
    };

    const extendConcludedProjectsWindow = async (input: Project[]) => {
        const hasConcluded = input.some((p) => (p.fase || '').toLowerCase().includes('conclu'));
        if (!hasConcluded) return input;

        try {
            const result = await apiExtendConcludedProjects();
            if (result.count > 0) {
                showToast(i18n.t('data_context.projects_extended_next_2_months', { count: result.count }));
                const updatedById = new Map((result.projects as Project[]).map((p) => [p.id, p]));
                return input.map((p) => updatedById.get(p.id) || p);
            }
        } catch (err) {
            console.error('Erro ao prorrogar projetos concluídos via backend:', err);
        }

        return input;
    };


    // Computed: Active Project from activeProjectId
    const activeProject = useMemo(() => {
        return projects.find(p => p.id === activeProjectId) || null;
    }, [projects, activeProjectId]);

    // Initial Load
    useEffect(() => {
        refreshData();
    }, []);

    const refreshData = async () => {
        if (!hasSupabase()) return;
        setLoading(true);
        try {
            const [clientsRes, projectsRes, suitesRes, plansRes, bugsRes, suiteStatusRes] = await Promise.all([
                supabase.from('clientes').select('*').order('nome'),
                supabase.from('projetos').select('*').order('nome_projeto'),
                supabase.from('suites_testes').select('*'),
                supabase.from('planejamento_diario').select('*'),
                supabase.from('falhas').select('*'),
                supabase.from('vw_status_suite_calculado').select('suite_id, status_suite_calculado')
            ]);

            // Se não há dados (RLS bloqueando), usar dados de demo
            const hasData = clientsRes.data && clientsRes.data.length > 0;
            
            if (hasData) {
                if (clientsRes.data) setClients(clientsRes.data);
                if (projectsRes.data) {
                    const adjustedProjects = await extendConcludedProjectsWindow(projectsRes.data as Project[]);
                    setProjects(adjustedProjects);
                }
                if (suitesRes.data) {
                    const statusBySuiteId = new Map<string, string>(
                        (suiteStatusRes.data ?? []).map((row: { suite_id: string; status_suite_calculado: string }) => [
                            row.suite_id,
                            row.status_suite_calculado,
                        ])
                    );
                    const mergedSuites = suitesRes.data.map((suite) => ({
                        ...suite,
                        status: statusBySuiteId.get(suite.id) ?? suite.status,
                    }));
                    setSuites(mergedSuites);
                }
                if (plansRes.data) setDailyPlans(plansRes.data);
                if (bugsRes.data) setBugs(bugsRes.data);
            } else {
                // Dados de demo para apresentação do API Gateway
                // Valores-alvo: 165 CTs, 99 planejados (60%), 105 finalizados (63.6%), 4 falhas, 1 bloqueado, 54 liberados, 1 não liberado
                const demoClient: Client = {
                    id: 'demo-client-1',
                    nome: 'TechNova Soluções Digitais',
                };
                const demoProject: Project = {
                    id: 'demo-project-1',
                    cliente_id: 'demo-client-1',
                    nome_projeto: 'API Gateway de Microserviços',
                    fase: 'Execução',
                    data_inicio: '2026-06-01',
                    data_fim: '2026-08-30',
                    qtd_replanejamento: 0,
                    uat_aprovado: false,
                };
                const demoSuite = {
                    id: 'demo-suite-1',
                    projeto_id: 'demo-project-1',
                    nome: 'Suite Principal - API Gateway',
                    total_cts: 165,
                    data_inicio: '2026-06-01',
                    data_fim: '2026-08-30',
                    status: 'Em Execução',
                    status_publicacao: 'published' as const,
                };
                // Planejamento diário - soma: planejado=99, passado=105, falha=4, bloqueado=1, liberado=54, nao_liberado=1
                const demoDailyPlans: DailyPlan[] = [
                    { id: 'plan-01', suite_id: 'demo-suite-1', data: '2026-07-01', planejado: 10, executado: 12, passado: 12, falha: 0, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 8, nao_liberado: 0 },
                    { id: 'plan-02', suite_id: 'demo-suite-1', data: '2026-07-02', planejado: 10, executado: 12, passado: 11, falha: 1, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 7, nao_liberado: 0 },
                    { id: 'plan-03', suite_id: 'demo-suite-1', data: '2026-07-03', planejado: 10, executado: 11, passado: 11, falha: 0, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 6, nao_liberado: 0 },
                    { id: 'plan-04', suite_id: 'demo-suite-1', data: '2026-07-04', planejado: 10, executado: 11, passado: 10, falha: 1, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 5, nao_liberado: 0 },
                    { id: 'plan-05', suite_id: 'demo-suite-1', data: '2026-07-07', planejado: 10, executado: 11, passado: 11, falha: 0, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 6, nao_liberado: 0 },
                    { id: 'plan-06', suite_id: 'demo-suite-1', data: '2026-07-08', planejado: 10, executado: 11, passado: 10, falha: 1, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 5, nao_liberado: 0 },
                    { id: 'plan-07', suite_id: 'demo-suite-1', data: '2026-07-09', planejado: 10, executado: 11, passado: 11, falha: 0, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 6, nao_liberado: 0 },
                    { id: 'plan-08', suite_id: 'demo-suite-1', data: '2026-07-10', planejado: 10, executado: 10, passado: 10, falha: 0, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 5, nao_liberado: 0 },
                    { id: 'plan-09', suite_id: 'demo-suite-1', data: '2026-07-11', planejado: 9, executado: 11, passado: 10, falha: 1, bloqueado: 0, na: 0, cancelado: 0, em_execucao: 0, liberado: 5, nao_liberado: 0 },
                    { id: 'plan-10', suite_id: 'demo-suite-1', data: '2026-07-14', planejado: 10, executado: 10, passado: 9, falha: 0, bloqueado: 1, na: 0, cancelado: 0, em_execucao: 0, liberado: 1, nao_liberado: 1 },
                ];
                // Bugs: 2 bugs (1.2% de 165 CTs), ambos médios para % impactos baixo
                const demoBugs: Bug[] = [
                    { id: 'bug-1', projeto_id: 'demo-project-1', issue_key: 'API-001', titulo: 'Timeout em requisições com payload > 5MB', severidade: 'Médio', prioridade: 'Média', status: 'Em Correção', responsavel: 'João Silva', frente: 'Desenvolvimento', categoria: 'Backend', bloqueante: false, status_completude: true, enviado_para_dev: true, created_at: '2026-07-04T10:00:00Z' },
                    { id: 'bug-2', projeto_id: 'demo-project-1', issue_key: 'API-002', titulo: 'Log de auditoria não registra IP de origem', severidade: 'Baixo', prioridade: 'Baixa', status: 'Novo', responsavel: 'Maria Santos', frente: 'Desenvolvimento', categoria: 'Backend', bloqueante: false, status_completude: true, enviado_para_dev: false, created_at: '2026-07-11T10:00:00Z' },
                ];
                setClients([demoClient]);
                setProjects([demoProject]);
                setSuites([demoSuite]);
                setDailyPlans(demoDailyPlans);
                setBugs(demoBugs);
            }

        } catch (err) {
            console.error('Error refreshing data:', err);
            showToast(i18n.t('data_context.error_loading_server_data'), 'error');
        } finally {
            setLoading(false);
        }
    };

    // CRUD: Clients
    const addClient = async (client: Omit<Client, 'id'>) => {
        if (!hasSupabase()) return null;
        try {
            const { data, error } = await supabase.from('clientes').insert([client]).select();
            if (error) throw error;
            if (data) {
                const newClient = data[0];
                setClients(prev => [...prev, newClient]);
                showToast(i18n.t('data_context.client_added'));
                return newClient;
            }
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_adding_client'), 'error');
        }
        return null;
    };

    const updateClient = async (client: Client) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase.from('clientes').upsert(client);
            if (error) throw error;
            setClients(prev => prev.map(c => c.id === client.id ? client : c));
            showToast(i18n.t('data_context.client_updated_success'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_updating_client'), 'error');
        }
    };

    const deleteClient = async (id: string) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase.from('clientes').delete().eq('id', id);
            if (error) throw error;
            setClients(prev => prev.filter(c => c.id !== id));
            showToast(i18n.t('data_context.client_removed'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_removing_client'), 'error');
        }
    };

    // CRUD: Projects
    const addProject = async (project: Omit<Project, 'id'>) => {
        if (!hasSupabase()) return null;
        try {
            const { data, error } = await supabase.from('projetos').insert([project]).select();
            if (error) throw error;
            if (data) {
                const newProject = data[0];
                setProjects(prev => [...prev, newProject]);
                showToast(i18n.t('data_context.project_created'));
                return newProject;
            }
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_creating_project'), 'error');
        }
        return null;
    };

    const updateProject = async (project: Project) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase.from('projetos').upsert(project);
            if (error) throw error;
            setProjects(prev => prev.map(p => p.id === project.id ? project : p));
            showToast(i18n.t('data_context.project_updated'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_updating_project'), 'error');
        }
    };

    const deleteProject = async (id: string) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase.from('projetos').delete().eq('id', id);
            if (error) throw error;
            setProjects(prev => prev.filter(p => p.id !== id));
            if (activeProjectId === id) setActiveProjectId(null);
            showToast(i18n.t('data_context.project_removed'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_removing_project'), 'error');
        }
    };

    const setActiveProjectId = (id: string | null) => {
        setActiveProjectIdState(id);
        if (id) {
            localStorage.setItem('activeProjectId', id);
            addToRecentProjects(id);
        } else {
            localStorage.removeItem('activeProjectId');
        }
    };

    const addToRecentProjects = (id: string) => {
        setRecentProjects(prev => {
            const filtered = prev.filter(p => p !== id);
            const updated = [id, ...filtered].slice(0, 3);
            localStorage.setItem('recentProjects', JSON.stringify(updated));
            return updated;
        });
    };

    const addSuite = async (suite: Omit<TestSuite, 'id'>, silent = false) => {
        if (!hasSupabase()) throw new Error('Supabase não configurado.');
        try {
            // Filtra campos undefined para não enviar colunas inexistentes ao banco
            const payload = Object.fromEntries(
                Object.entries(suite).filter(([, v]) => v !== undefined)
            ) as Omit<TestSuite, 'id'>;

            const { data, error } = await supabase.from('suites_testes').insert([payload]).select();
            if (error) {
                // PostgrestError não é instanceof Error — empacota para preservar a mensagem
                throw new Error(error.message || `Código ${error.code}: ${error.details ?? 'Erro no banco de dados'}`);
            }
            if (data && data.length > 0) {
                const newSuite = data[0];
                setSuites(prev => [...prev, newSuite]);
                if (!silent) showToast(i18n.t('data_context.suite_created'));
                return newSuite as TestSuite;
            }
            throw new Error('O banco não retornou dados após o insert. Verifique as políticas RLS da tabela suites_testes.');
        } catch (err) {
            console.error('[addSuite] erro:', err);
            if (!silent) showToast(i18n.t('data_context.error_creating_suite'), 'error');
            throw err;
        }
    };

    const updateSuite = async (suite: TestSuite) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase.from('suites_testes').upsert(suite);
            if (error) throw error;
            setSuites(prev => prev.map(s => s.id === suite.id ? suite : s));
            showToast(i18n.t('data_context.suite_updated'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_updating_suite'), 'error');
        }
    };

    const deleteSuite = async (id: string) => {
        if (!hasSupabase()) return;
        try {
            // Remove planejamentos vinculados antes da suíte para evitar conflito de FK.
            const { error: plansError } = await supabase
                .from('planejamento_diario')
                .delete()
                .eq('suite_id', id);
            if (plansError) throw plansError;

            const { error } = await supabase.from('suites_testes').delete().eq('id', id);
            if (error) throw error;

            setDailyPlans(prev => prev.filter(p => p.suite_id !== id));
            setSuites(prev => prev.filter(s => s.id !== id));
            showToast(i18n.t('data_context.suite_removed'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_removing_suite'), 'error');
        }
    };

    const saveDailyPlans = async (plans: DailyPlan[]) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase
                .from('planejamento_diario')
                .upsert(plans, { onConflict: 'suite_id, data' });

            if (error) throw error;

            setDailyPlans(prev => {
                const newPlans = [...prev];
                plans.forEach(plan => {
                    const index = newPlans.findIndex(p => p.suite_id === plan.suite_id && p.data === plan.data);
                    if (index >= 0) newPlans[index] = plan;
                    else newPlans.push(plan);
                });
                return newPlans;
            });

            showToast(i18n.t('data_context.execution_data_saved'));

            const channel = supabase.channel('execution_updates');
            channel.send({
                type: 'broadcast',
                event: 'plan_updated',
                payload: { plans }
            }).finally(() => {
                supabase.removeChannel(channel);
            });

        } catch (err) {
            console.error('Error saving daily plans:', err);
            showToast(i18n.t('data_context.error_saving_planning'), 'error');
        }
    };

    const addBug = async (bug: Omit<Bug, 'id' | 'created_at'>): Promise<Bug | null> => {
        if (!hasSupabase()) return null;
        try {
            const bugToInsert = {
                ...bug,
                resolved_at: bug.status === 'Fechado' ? new Date().toISOString() : null
            };
            const { data, error } = await supabase.from('falhas').insert([bugToInsert]).select();
            if (error) {
                console.error('Erro Supabase ao inserir bug:', error);
                throw new Error(error.message || i18n.t('data_context.error_inserting_bug_database'));
            }
            if (data) {
                setBugs(prev => [data[0], ...prev]);
                showToast(i18n.t('data_context.bug_reported_success'));
                return data[0] as Bug;
            }
            return null;
        } catch (err) {
            console.error('Erro ao adicionar bug:', err);
            const errorMsg = err instanceof Error ? err.message : i18n.t('data_context.unknown_error_reporting_bug');
            showToast(errorMsg, 'error');
            throw err;
        }
    };

    const updateBug = async (bug: Bug): Promise<Bug | null> => {
        if (!hasSupabase()) return null;
        try {
            // Logic for resolution time
            const now = new Date().toISOString();
            const updatedBug = {
                ...bug,
                updated_at: now,
                resolved_at: bug.status === 'Fechado' ? (bug.resolved_at || now) : null
            };

            const { error } = await supabase.from('falhas').upsert(updatedBug);
            if (error) throw error;
            setBugs(prev => prev.map(b => b.id === bug.id ? updatedBug : b));
            showToast(i18n.t('data_context.bug_updated'));
            return updatedBug as Bug;
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_updating_bug'), 'error');
            return null;
        }
    };

    const deleteBug = async (id: string) => {
        if (!hasSupabase()) return;
        try {
            const { error } = await supabase.from('falhas').delete().eq('id', id);
            if (error) throw error;
            setBugs(prev => prev.filter(b => b.id !== id));
            showToast(i18n.t('data_context.bug_removed'));
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_removing_bug'), 'error');
        }
    };

    const importBugs = async (newBugs: Omit<Bug, 'id' | 'created_at'>[]) => {
        if (!hasSupabase()) return;
        try {
            const { data, error } = await supabase.from('falhas').insert(newBugs).select();
            if (error) throw error;
            if (data) {
                setBugs(prev => [...data, ...prev]);
                showToast(i18n.t('data_context.bugs_imported_success', { count: data.length }));
            }
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_importing_bugs'), 'error');
        }
    };

    // Realtime Listeners
    useEffect(() => {
        if (!supabase) return;

        const channels = [
            supabase.channel('public:clientes').on('postgres_changes', { event: '*', schema: 'public', table: 'clientes' }, () => refreshData()).subscribe(),
            supabase.channel('public:projetos').on('postgres_changes', { event: '*', schema: 'public', table: 'projetos' }, () => refreshData()).subscribe(),
            supabase.channel('public:suites_testes').on('postgres_changes', { event: '*', schema: 'public', table: 'suites_testes' }, () => refreshData()).subscribe(),
            supabase.channel('public:planejamento_diario').on('postgres_changes', { event: '*', schema: 'public', table: 'planejamento_diario' }, () => refreshData()).subscribe(),
            supabase.channel('public:falhas').on('postgres_changes', { event: '*', schema: 'public', table: 'falhas' }, () => refreshData()).subscribe(),
            supabase.channel('execution_updates').on('broadcast', { event: 'plan_updated' }, () => refreshData()).subscribe()
        ];

        return () => {
            channels.forEach(ch => supabase.removeChannel(ch));
        };
    }, []);

    const seedSuites = async (projectId: string) => {
        if (!hasSupabase()) return;
        setLoading(true);
        try {
            const suitesToInsert = [
                {
                    projeto_id: projectId,
                    nome: 'Suíte de Regressão Core',
                    total_cts: 120,
                    data_inicio: new Date().toISOString(),
                    data_fim: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'Em Progresso'
                },
                {
                    projeto_id: projectId,
                    nome: 'Suíte de Integração API',
                    total_cts: 45,
                    data_inicio: new Date().toISOString(),
                    data_fim: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'Planejamento'
                },
                {
                    projeto_id: projectId,
                    nome: 'Smoke Tests Mobile',
                    total_cts: 30,
                    data_inicio: new Date().toISOString(),
                    data_fim: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
                    status: 'Concluído'
                }
            ];

            const { error } = await supabase.from('suites_testes').insert(suitesToInsert);
            if (error) throw error;
            showToast(i18n.t('data_context.example_suites_created', { count: 3 }));
            await refreshData();
        } catch (err) {
            console.error(err);
            showToast(i18n.t('data_context.error_creating_example_suites'), 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <DataContext.Provider value={{
            viewMode, setViewMode,
            selectedClientIds, setSelectedClientIds,
            selectedProjectIds, setSelectedProjectIds,
            activeProjectId, setActiveProjectId,
            activeProject,
            recentProjects, addToRecentProjects,
            statusFilter, setStatusFilter,
            statusFilters, setStatusFilters,
            dateRange, setDateRange,
            activeDate, setActiveDate,
            clients, projects, suites, dailyPlans, bugs,
            addSuite, updateSuite, deleteSuite, saveDailyPlans,
            addBug, updateBug, deleteBug, importBugs,
            addClient, updateClient, deleteClient,
            addProject, updateProject, deleteProject,
            refreshData,
            seedSuites,
            loading
        }}>
            {children}
            {/* Simple Toast UI */}
            {toast && (
                <div className={clsx(
                    "fixed bottom-8 right-8 px-6 py-4 rounded-2xl shadow-2xl z-[9999] animate-in slide-in-from-right-4 transition-all flex items-center gap-3 font-bold border",
                    toast.type === 'success' ? "bg-emerald-600 border-emerald-500 text-white" : "bg-rose-600 border-rose-500 text-white"
                )}>
                    {toast.type === 'success' ? '✅' : '❌'}
                    {toast.message}
                </div>
            )}
        </DataContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useData = () => {
    const context = useContext(DataContext);
    if (!context) throw new Error('useData must be used within DataProvider');
    return context;
};
