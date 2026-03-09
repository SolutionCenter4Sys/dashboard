-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Table: Clientes
CREATE TABLE public.clientes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nome TEXT NOT NULL,
    cnpj TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Table: Projetos
CREATE TABLE public.projetos (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
    nome_projeto TEXT NOT NULL,
    fase TEXT CHECK (fase IN ('Planejamento', 'Execução', 'Concluído', 'Pausado', 'Cancelado')),
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL,
    uat_aprovado BOOLEAN DEFAULT FALSE,
    qtd_replanejamento INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    CONSTRAINT check_dates CHECK (data_fim >= data_inicio)
);

-- 3. Table: User Project Access (For RLS)
-- Links Supabase Auth Users to Projects with Roles
CREATE TABLE public.user_project_access (
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES public.projetos(id) ON DELETE CASCADE NOT NULL,
    role TEXT CHECK (role IN ('Admin', 'QA Lead', 'QA Analyst')) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (user_id, project_id)
);

-- 4. Table: Suites de Testes
CREATE TABLE public.suites_testes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    projeto_id UUID REFERENCES public.projetos(id) ON DELETE CASCADE NOT NULL,
    nome TEXT NOT NULL,
    total_cts INT DEFAULT 0,
    status TEXT CHECK (status IN ('Não Iniciado', 'Em Progresso', 'Concluído')) DEFAULT 'Não Iniciado',
    data_inicio DATE,
    data_fim DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Table: Planejamento Diário (Pivot table for Schedule & Execution)
CREATE TABLE public.planejamento_diario (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    suite_id UUID REFERENCES public.suites_testes(id) ON DELETE CASCADE NOT NULL,
    data DATE NOT NULL,
    
    -- Planning
    planejado INT DEFAULT 0,
    
    -- Execution
    executado INT DEFAULT 0,
    passado INT DEFAULT 0,
    falha INT DEFAULT 0,
    bloqueado INT DEFAULT 0,
    na INT DEFAULT 0,
    cancelado INT DEFAULT 0,
    em_execucao INT DEFAULT 0,
    liberado INT DEFAULT 0,
    nao_liberado INT DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    -- Hard Rule: Integrity of Execution Report
    -- sum of detailed statuses must equal 'executado'
    CONSTRAINT check_execution_integrity CHECK (
        executado = (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)
    )
);

-- =============================================
-- Row Level Security (RLS) Policies
-- =============================================

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projetos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_project_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suites_testes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.planejamento_diario ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user has access to project
CREATE OR REPLACE FUNCTION public.has_project_access(p_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_project_access
    WHERE user_id = auth.uid() AND project_id = p_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Policies for 'projetos'
CREATE POLICY "Users can view projects they are assigned to"
ON public.projetos FOR SELECT
USING (has_project_access(id));

-- Policies for 'suites_testes' (Access via Project parent)
CREATE POLICY "Users can view suites of their projects"
ON public.suites_testes FOR SELECT
USING (has_project_access(projeto_id));

CREATE POLICY "QA Lead+ can manage suites"
ON public.suites_testes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_project_access
    WHERE user_id = auth.uid() 
    AND project_id = suites_testes.projeto_id
    AND role IN ('Admin', 'QA Lead')
  )
);

-- Policies for 'planejamento_diario'
CREATE POLICY "Users can view daily plans of their projects"
ON public.planejamento_diario FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.suites_testes s
    WHERE s.id = planejamento_diario.suite_id
    AND has_project_access(s.projeto_id)
  )
);

CREATE POLICY "Analysts can update execution"
ON public.planejamento_diario FOR UPDATE
USING (
  EXISTS (
     SELECT 1 FROM public.suites_testes s
     JOIN public.user_project_access upa ON upa.project_id = s.projeto_id
     WHERE s.id = planejamento_diario.suite_id
     AND upa.user_id = auth.uid()
     -- All roles can report execution, but logic might be tighter in real app
  )
)
WITH CHECK (
   -- Ensure integrity constraint is respected (DB handles the CHECK constraint, but Policy can also limit scope)
   true
);

-- Check Trigger for Date Constraints (Hard Rule: Suite dates inside Project dates)
CREATE OR REPLACE FUNCTION check_suite_dates()
RETURNS TRIGGER AS $$
DECLARE
  proj_start DATE;
  proj_end DATE;
BEGIN
  SELECT data_inicio, data_fim INTO proj_start, proj_end
  FROM public.projetos
  WHERE id = NEW.projeto_id;

  IF NEW.data_inicio < proj_start OR NEW.data_fim > proj_end THEN
    RAISE EXCEPTION 'As datas da suíte devem estar dentro do intervalo do projeto.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_suite_dates
BEFORE INSERT OR UPDATE ON public.suites_testes
FOR EACH ROW EXECUTE FUNCTION check_suite_dates();

-- 6. Table: Falhas (Bugs)
CREATE TABLE public.falhas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    projeto_id UUID REFERENCES public.projetos(id) ON DELETE CASCADE NOT NULL,
    suite_id UUID REFERENCES public.suites_testes(id) ON DELETE SET NULL, -- Link para a suíte onde o bug foi encontrado
    issue_key TEXT NOT NULL, -- Ex: BUG-001, JIRA-123
    titulo TEXT NOT NULL,
    descricao TEXT,
    severidade TEXT CHECK (severidade IN ('Crítico', 'Alto', 'Médio', 'Baixo')) NOT NULL,
    prioridade TEXT CHECK (prioridade IN ('Alta', 'Média', 'Baixa')) NOT NULL,
    status TEXT CHECK (status IN ('Novo', 'Em Correção', 'Re-teste', 'Fechado', 'Reaberto', 'Cancelado')) DEFAULT 'Novo',
    categoria TEXT,
    responsavel TEXT,
    evidencia_url TEXT, -- Link para print, log ou anexo
    bloqueante BOOLEAN DEFAULT FALSE, -- Se bloqueia a execução
    ambiente TEXT, -- Ex: UAT, Homologação, Produção
    status_completude BOOLEAN DEFAULT FALSE, -- Se foi enriquecido com todos os dados
    enviado_para_dev BOOLEAN DEFAULT FALSE, -- Se já foi enviado/notificado ao Dev
    enviado_em TIMESTAMP WITH TIME ZONE, -- Quando foi enviado ao Dev
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    resolved_at TIMESTAMP WITH TIME ZONE -- Data/hora em que o bug foi resolvido (status = 'Fechado')
);

-- Índices para performance
CREATE INDEX idx_falhas_projeto ON public.falhas(projeto_id);
CREATE INDEX idx_falhas_suite ON public.falhas(suite_id);
CREATE INDEX idx_falhas_status ON public.falhas(status);
CREATE INDEX idx_falhas_severidade ON public.falhas(severidade);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_falhas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    
    -- Preencher resolved_at automaticamente quando status = 'Fechado'
    IF NEW.status = 'Fechado' AND OLD.status != 'Fechado' THEN
        NEW.resolved_at = timezone('utc'::text, now());
    END IF;
    
    -- Limpar resolved_at se o bug for reaberto
    IF NEW.status IN ('Novo', 'Em Correção', 'Re-teste', 'Reaberto') AND OLD.status = 'Fechado' THEN
        NEW.resolved_at = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_falhas_timestamp
BEFORE UPDATE ON public.falhas
FOR EACH ROW EXECUTE FUNCTION update_falhas_updated_at();

ALTER TABLE public.falhas ENABLE ROW LEVEL SECURITY;

-- Policies for 'falhas'
CREATE POLICY "Users can view falhas of their projects"
ON public.falhas FOR SELECT
USING (has_project_access(projeto_id));

CREATE POLICY "Everyone with access can report falhas"
ON public.falhas FOR INSERT
WITH CHECK (has_project_access(projeto_id));

CREATE POLICY "Everyone with access can update falhas"
ON public.falhas FOR UPDATE
USING (has_project_access(projeto_id));

CREATE POLICY "Only Admin can delete falhas"
ON public.falhas FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.user_project_access
    WHERE user_id = auth.uid() 
    AND project_id = falhas.projeto_id
    AND role = 'Admin'
  )
);
