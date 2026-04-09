-- ============================================================
-- FIX COMPLETO: RLS + Acesso + Trigger de datas
-- Execute PASSO A PASSO no Supabase SQL Editor
-- ============================================================

-- ── PASSO 1: Diagnóstico rápido ──────────────────────────────
-- Verifique quais policies existem hoje em suites_testes:
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'suites_testes';

-- Verifique se RLS está habilitado:
SELECT relname, relrowsecurity
FROM pg_class
WHERE relname = 'suites_testes';
-- relrowsecurity = true → RLS habilitado (pode estar bloqueando)

-- ── PASSO 2: Criar tabela user_project_access (se não existe) ─
CREATE TABLE IF NOT EXISTS public.user_project_access (
    user_id   UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES public.projetos(id) ON DELETE CASCADE NOT NULL,
    role TEXT CHECK (role IN ('Admin', 'QA Lead', 'QA Analyst')) NOT NULL DEFAULT 'Admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (user_id, project_id)
);

ALTER TABLE public.user_project_access ENABLE ROW LEVEL SECURITY;

-- Admins veem tudo
DROP POLICY IF EXISTS "Admins can manage project access" ON public.user_project_access;
CREATE POLICY "Admins can manage project access" ON public.user_project_access
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'Admin'));

-- ── PASSO 3: Recriar políticas RLS de suites_testes ──────────
-- Remove políticas antigas (que podem estar referenciando user_project_access inexistente)
DROP POLICY IF EXISTS "QA Lead+ can manage suites"         ON public.suites_testes;
DROP POLICY IF EXISTS "Users can view suites of their projects" ON public.suites_testes;
DROP POLICY IF EXISTS "Admins can manage all suites"       ON public.suites_testes;
DROP POLICY IF EXISTS "Users can view all suites"          ON public.suites_testes;

-- Garante que RLS está habilitado
ALTER TABLE public.suites_testes ENABLE ROW LEVEL SECURITY;

-- Política simples: Admin e Supervisor podem fazer tudo
CREATE POLICY "Admin/Supervisor can manage suites"
ON public.suites_testes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('Admin', 'Supervisor')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('Admin', 'Supervisor')
  )
);

-- Política de leitura: todos os usuários autenticados veem suítes
CREATE POLICY "Authenticated users can view suites"
ON public.suites_testes FOR SELECT
USING (auth.uid() IS NOT NULL);

-- ── PASSO 4: Recriar políticas de planejamento_diario ─────────
DROP POLICY IF EXISTS "Users can view daily plans of their projects" ON public.planejamento_diario;
DROP POLICY IF EXISTS "Analysts can update execution"                ON public.planejamento_diario;
DROP POLICY IF EXISTS "Admin/Supervisor can manage daily plans"      ON public.planejamento_diario;

ALTER TABLE public.planejamento_diario ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin/Supervisor can manage daily plans"
ON public.planejamento_diario FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('Admin', 'Supervisor')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role IN ('Admin', 'Supervisor')
  )
);

CREATE POLICY "All users can view daily plans"
ON public.planejamento_diario FOR SELECT
USING (auth.uid() IS NOT NULL);

-- ── PASSO 5: Adicionar usuário admin a todos os projetos ──────
-- Isso garante acesso via user_project_access também (para compatibilidade futura)
INSERT INTO public.user_project_access (user_id, project_id, role)
SELECT
    u.id AS user_id,
    p.id AS project_id,
    'Admin' AS role
FROM auth.users u
CROSS JOIN public.projetos p
WHERE u.email = 'leticia.goncalves@foursys.com.br'
ON CONFLICT (user_id, project_id) DO UPDATE SET role = 'Admin';

-- ── PASSO 6 (OPCIONAL): Desabilitar o trigger de datas ────────
-- O trigger check_suite_dates bloqueia suítes com datas fora do projeto.
-- Se suas suítes importadas têm datas fora do range do projeto, desabilite:
-- ALTER TABLE public.suites_testes DISABLE TRIGGER trg_check_suite_dates;

-- Para ver o range de datas do projeto ativo:
SELECT id, nome_projeto, data_inicio, data_fim FROM public.projetos;

-- ── PASSO 7: Verificar resultado ──────────────────────────────
-- Confira se as políticas foram criadas corretamente:
SELECT policyname, cmd
FROM pg_policies
WHERE tablename IN ('suites_testes', 'planejamento_diario')
ORDER BY tablename, policyname;
