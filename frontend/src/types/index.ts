export type Client = {
  id: string;
  nome: string;
  cnpj?: string;
};

export type Project = {
  id: string;
  cliente_id: string;
  nome_projeto: string;
  fase: 'Planejamento' | 'Execução' | string;
  data_inicio: string; // ISO Date
  data_fim: string; // ISO Date
  uat_aprovado: boolean;
  qtd_replanejamento: number;
  /** Instantâneo oficial do status perante o cliente (ISO datetime). */
  data_hora_corte?: string | null;
};

export type TestSuite = {
  id: string;
  projeto_id: string;
  nome: string;
  total_cts: number;
  data_inicio: string; // ISO Date
  data_fim: string; // ISO Date
  status: 'Planejamento' | 'Não Iniciado' | 'Em Progresso' | 'Concluído' | 'Cancelado' | string;
  status_publicacao?: 'draft' | 'published';
  publicado_em?: string | null;
  versao_planejamento?: number;
  frente_responsavel?: string | null;
  cenario?: string | null;
  total_cenarios?: number | null;
  /** false = suíte cadastrada mas fora dos totais oficiais da Home. Default true. */
  entra_nos_totais?: boolean;
};

export type DailyPlan = {
  id: string;
  suite_id: string;
  data: string; // ISO Date
  planejado: number;
  executado: number;
  passado: number;
  falha: number;
  bloqueado: number;
  na: number;
  cancelado: number;
  em_execucao: number;
  liberado: number;
  nao_liberado: number;
};

export type UserProfile = {
  id: string;
  email: string;
  role: 'Admin' | 'Supervisor' | 'User QA';
  first_login?: boolean;
  temp_password?: string | null;
};

export type BugSeverity = 'Crítico' | 'Alto' | 'Médio' | 'Baixo';
export type BugPriority = 'Alta' | 'Média' | 'Baixa';
export type BugStatus =
  | 'Novo'
  | 'Em Correção'
  | 'Dúvida'
  | 'Re-teste'
  | 'Fechado'
  | 'Não é Defeito'
  | 'Duplicado'
  // Legacy values kept for compatibility with existing rows
  | 'Reaberto'
  | 'Cancelado'
  | 'Concluído'
  | 'Validar'
  | 'Aberto';

export type Bug = {
  id: string;
  projeto_id: string;
  suite_id?: string | null;
  issue_key: string;
  titulo: string;
  descricao?: string;
  severidade: BugSeverity;
  prioridade: BugPriority;
  status: BugStatus;
  categoria?: string;
  responsavel?: string;
  evidencia_url?: string;
  bloqueante: boolean;
  ambiente?: string;
  status_completude: boolean;
  enviado_para_dev: boolean;
  enviado_em?: string | null;
  created_at: string;
  updated_at?: string;
  resolved_at?: string | null;
  // Campos de integração externa
  source?: 'manual' | 'azure' | 'jira';
  external_id?: string | null;
  frente?: string | null;
};

export type ProjectIntegration = {
  project_id: string;
  integration_type: 'manual' | 'azure' | 'jira';
  api_url?: string | null;
  last_sync_at?: string | null;
};
