import type { Client, Project, TestSuite, DailyPlan, Bug } from '../../types';
import type { UserProfile } from '../../types';

// ─── Credenciais mock ────────────────────────────────────────────────────────
// admin@qa.dev  / Admin@123   → perfil Admin
// qa@qa.dev     / Qa@123456   → perfil User QA

export interface MockProfile extends UserProfile {
    _password: string;
}

export const mockProfiles: MockProfile[] = [
    {
        id: 'mock-user-admin-001',
        email: 'admin@qa.dev',
        role: 'Admin',
        first_login: false,
        temp_password: null,
        _password: 'Admin@123',
    },
    {
        id: 'mock-user-qa-002',
        email: 'qa@qa.dev',
        role: 'User QA',
        first_login: false,
        temp_password: null,
        _password: 'Qa@123456',
    },
];

// ─── Clientes ────────────────────────────────────────────────────────────────

export const mockClients: Client[] = [
    { id: 'mock-client-001', nome: 'Acme Corporation', cnpj: '12.345.678/0001-99' },
    { id: 'mock-client-002', nome: 'Tech Solutions Ltda', cnpj: '98.765.432/0001-11' },
];

// ─── Projetos ────────────────────────────────────────────────────────────────

export const mockProjects: Project[] = [
    {
        id: 'mock-proj-001',
        cliente_id: 'mock-client-001',
        nome_projeto: 'Portal do Cliente v2',
        fase: 'Execução',
        data_inicio: '2026-01-15',
        data_fim: '2026-04-30',
        uat_aprovado: false,
        qtd_replanejamento: 1,
    },
    {
        id: 'mock-proj-002',
        cliente_id: 'mock-client-001',
        nome_projeto: 'Integração ERP',
        fase: 'Planejamento',
        data_inicio: '2026-03-01',
        data_fim: '2026-06-30',
        uat_aprovado: false,
        qtd_replanejamento: 0,
    },
    {
        id: 'mock-proj-003',
        cliente_id: 'mock-client-002',
        nome_projeto: 'App Mobile QA',
        fase: 'Execução',
        data_inicio: '2026-02-01',
        data_fim: '2026-05-15',
        uat_aprovado: false,
        qtd_replanejamento: 0,
    },
];

// ─── Suites de Testes ────────────────────────────────────────────────────────

export const mockSuites: TestSuite[] = [
    {
        id: 'mock-suite-001',
        projeto_id: 'mock-proj-001',
        nome: 'Módulo de Autenticação',
        total_cts: 40,
        data_inicio: '2026-01-15',
        data_fim: '2026-02-28',
        status: 'Em Progresso',
    },
    {
        id: 'mock-suite-002',
        projeto_id: 'mock-proj-001',
        nome: 'Módulo de Pagamentos',
        total_cts: 60,
        data_inicio: '2026-03-01',
        data_fim: '2026-04-30',
        status: 'Não Iniciado',
    },
    {
        id: 'mock-suite-003',
        projeto_id: 'mock-proj-003',
        nome: 'Testes de Regressão',
        total_cts: 80,
        data_inicio: '2026-02-01',
        data_fim: '2026-03-31',
        status: 'Em Progresso',
    },
    {
        id: 'mock-suite-004',
        projeto_id: 'mock-proj-003',
        nome: 'Smoke Tests',
        total_cts: 20,
        data_inicio: '2026-04-01',
        data_fim: '2026-05-15',
        status: 'Planejamento',
    },
];

// ─── Planejamento Diário ─────────────────────────────────────────────────────

function buildDailyPlan(
    id: string,
    suiteId: string,
    data: string,
    opts: Partial<Omit<DailyPlan, 'id' | 'suite_id' | 'data'>> = {}
): DailyPlan {
    return {
        id,
        suite_id: suiteId,
        data,
        planejado: opts.planejado ?? 5,
        executado: opts.executado ?? 4,
        passado: opts.passado ?? 3,
        falha: opts.falha ?? 0,
        bloqueado: opts.bloqueado ?? 0,
        na: opts.na ?? 0,
        cancelado: opts.cancelado ?? 0,
        em_execucao: opts.em_execucao ?? 1,
        liberado: opts.liberado ?? 3,
        nao_liberado: opts.nao_liberado ?? 1,
    };
}

export const mockDailyPlans: DailyPlan[] = [
    buildDailyPlan('mock-dp-001', 'mock-suite-001', '2026-02-17', { planejado: 8, executado: 7, passado: 6, falha: 1 }),
    buildDailyPlan('mock-dp-002', 'mock-suite-001', '2026-02-18', { planejado: 8, executado: 8, passado: 7, falha: 1 }),
    buildDailyPlan('mock-dp-003', 'mock-suite-001', '2026-02-19', { planejado: 8, executado: 6, passado: 5, bloqueado: 1 }),
    buildDailyPlan('mock-dp-004', 'mock-suite-001', '2026-02-20', { planejado: 8, executado: 8, passado: 8 }),
    buildDailyPlan('mock-dp-005', 'mock-suite-001', '2026-02-21', { planejado: 8, executado: 5, passado: 4, em_execucao: 1 }),
    buildDailyPlan('mock-dp-006', 'mock-suite-003', '2026-02-17', { planejado: 10, executado: 9, passado: 8, falha: 1 }),
    buildDailyPlan('mock-dp-007', 'mock-suite-003', '2026-02-18', { planejado: 10, executado: 10, passado: 9, falha: 1 }),
    buildDailyPlan('mock-dp-008', 'mock-suite-003', '2026-02-19', { planejado: 10, executado: 8, passado: 7, bloqueado: 1 }),
    buildDailyPlan('mock-dp-009', 'mock-suite-003', '2026-02-20', { planejado: 10, executado: 10, passado: 10 }),
    buildDailyPlan('mock-dp-010', 'mock-suite-003', '2026-02-21', { planejado: 10, executado: 7, passado: 6, em_execucao: 1 }),
];

// ─── Bugs / Falhas ───────────────────────────────────────────────────────────

export const mockBugs: Bug[] = [
    {
        id: 'mock-bug-001',
        projeto_id: 'mock-proj-001',
        suite_id: 'mock-suite-001',
        issue_key: 'BUG-001',
        titulo: 'Login falha com caracteres especiais na senha',
        descricao: 'Ao inserir caracteres como @ e # na senha, o login retorna erro 500.',
        severidade: 'Crítico',
        prioridade: 'Alta',
        status: 'Em Correção',
        categoria: 'Autenticação',
        responsavel: 'qa@qa.dev',
        evidencia_url: '',
        bloqueante: true,
        ambiente: 'Homologação',
        status_completude: true,
        enviado_para_dev: true,
        enviado_em: '2026-02-18T10:00:00Z',
        created_at: '2026-02-17T09:00:00Z',
    },
    {
        id: 'mock-bug-002',
        projeto_id: 'mock-proj-001',
        suite_id: 'mock-suite-001',
        issue_key: 'BUG-002',
        titulo: 'Timeout na sessão não redireciona para login',
        descricao: 'Após 30 minutos inativo, o sistema não redireciona para a tela de login.',
        severidade: 'Alto',
        prioridade: 'Alta',
        status: 'Novo',
        categoria: 'Autenticação',
        responsavel: 'qa@qa.dev',
        evidencia_url: '',
        bloqueante: false,
        ambiente: 'Homologação',
        status_completude: true,
        enviado_para_dev: false,
        created_at: '2026-02-18T14:30:00Z',
    },
    {
        id: 'mock-bug-003',
        projeto_id: 'mock-proj-001',
        suite_id: 'mock-suite-001',
        issue_key: 'BUG-003',
        titulo: 'Botão de salvar desabilitado incorretamente',
        descricao: 'O botão de salvar permanece desabilitado mesmo após preencher todos os campos obrigatórios.',
        severidade: 'Médio',
        prioridade: 'Média',
        status: 'Re-teste',
        categoria: 'UI',
        responsavel: 'qa@qa.dev',
        evidencia_url: '',
        bloqueante: false,
        ambiente: 'UAT',
        status_completude: true,
        enviado_para_dev: true,
        enviado_em: '2026-02-19T11:00:00Z',
        created_at: '2026-02-19T10:00:00Z',
    },
    {
        id: 'mock-bug-004',
        projeto_id: 'mock-proj-003',
        suite_id: 'mock-suite-003',
        issue_key: 'BUG-004',
        titulo: 'Crash no iOS 17 ao abrir notificações',
        descricao: 'O app fecha inesperadamente ao tentar abrir o painel de notificações em dispositivos iOS 17.',
        severidade: 'Crítico',
        prioridade: 'Alta',
        status: 'Em Correção',
        categoria: 'Mobile',
        responsavel: 'admin@qa.dev',
        evidencia_url: '',
        bloqueante: true,
        ambiente: 'Homologação',
        status_completude: true,
        enviado_para_dev: true,
        enviado_em: '2026-02-20T09:00:00Z',
        created_at: '2026-02-20T08:00:00Z',
    },
    {
        id: 'mock-bug-005',
        projeto_id: 'mock-proj-003',
        suite_id: 'mock-suite-003',
        issue_key: 'BUG-005',
        titulo: 'Layout quebrado em telas menores que 375px',
        descricao: 'Elementos se sobrepõem em dispositivos com largura inferior a 375px.',
        severidade: 'Baixo',
        prioridade: 'Baixa',
        status: 'Novo',
        categoria: 'UI',
        responsavel: 'qa@qa.dev',
        evidencia_url: '',
        bloqueante: false,
        ambiente: 'Homologação',
        status_completude: false,
        enviado_para_dev: false,
        created_at: '2026-02-21T15:00:00Z',
    },
    {
        id: 'mock-bug-006',
        projeto_id: 'mock-proj-003',
        suite_id: 'mock-suite-003',
        issue_key: 'BUG-006',
        titulo: 'Filtro de data não respeita fuso horário',
        descricao: 'Ao filtrar por datas, o sistema ignora o fuso horário do usuário.',
        severidade: 'Alto',
        prioridade: 'Média',
        status: 'Fechado',
        categoria: 'Backend',
        responsavel: 'admin@qa.dev',
        evidencia_url: '',
        bloqueante: false,
        ambiente: 'UAT',
        status_completude: true,
        enviado_para_dev: true,
        enviado_em: '2026-02-15T10:00:00Z',
        created_at: '2026-02-14T11:00:00Z',
    },
];

// ─── Notificações ────────────────────────────────────────────────────────────

export interface MockNotification {
    id: string;
    user_id: string;
    title: string;
    message: string;
    type: string;
    read: boolean;
    dismissed: boolean;
    dedupe_key: string;
    created_at: string;
}

export const mockNotifications: MockNotification[] = [];

// ─── Store mutável em memória ────────────────────────────────────────────────
// Exportamos refs para que o mockSupabase possa ler e escrever.

export const store = {
    profiles: [...mockProfiles] as MockProfile[],
    clientes: [...mockClients] as Client[],
    projetos: [...mockProjects] as Project[],
    suites_testes: [...mockSuites] as TestSuite[],
    planejamento_diario: [...mockDailyPlans] as DailyPlan[],
    falhas: [...mockBugs] as Bug[],
    notifications: [...mockNotifications] as MockNotification[],
    // user_project_access – não usada diretamente; apiGetProjectUsers usa store.profiles
};

export type StoreTable = keyof typeof store;
