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
};

export type TestSuite = {
  id: string;
  projeto_id: string;
  nome: string;
  total_cts: number;
  data_inicio: string; // ISO Date
  data_fim: string; // ISO Date
  status: 'Planejamento' | 'Não Iniciado' | 'Em Progresso' | 'Concluído' | string;
  status_publicacao?: 'draft' | 'published';
  publicado_em?: string | null;
  versao_planejamento?: number;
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
  evidencia_url?: string; // Link para print/log
  bloqueante: boolean; // Se bloqueia a execução
  ambiente?: string; // UAT, Homologação, Produção
  status_completude: boolean; // Se foi enriquecido com todos os dados
  enviado_para_dev: boolean; // Se já foi enviado/notificado ao Dev
  enviado_em?: string | null; // Quando foi enviado ao Dev
  created_at: string;
  updated_at?: string;
  resolved_at?: string | null; // Preenchido automaticamente quando status = 'Fechado'
};
