-- ============================================================
-- Migration: Integração com Azure DevOps / Jira
-- Execute no Supabase SQL Editor
-- ============================================================

-- 1. Tabela de configuração de integração por projeto
CREATE TABLE IF NOT EXISTS public.configuracao_integracao (
    project_id       UUID PRIMARY KEY REFERENCES public.projetos(id) ON DELETE CASCADE,
    integration_type TEXT NOT NULL DEFAULT 'manual'
        CHECK (integration_type IN ('manual', 'azure', 'jira')),
    api_url          TEXT,
    api_token        TEXT,
    last_sync_at     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.configuracao_integracao ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin/Supervisor gerenciam integracao" ON public.configuracao_integracao;
CREATE POLICY "Admin/Supervisor gerenciam integracao"
ON public.configuracao_integracao FOR ALL
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('Admin', 'Supervisor'))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('Admin', 'Supervisor'))
);

-- 2. Novas colunas em falhas
ALTER TABLE public.falhas
    ADD COLUMN IF NOT EXISTS source      TEXT NOT NULL DEFAULT 'manual'
        CHECK (source IN ('manual', 'azure', 'jira')),
    ADD COLUMN IF NOT EXISTS external_id TEXT,
    ADD COLUMN IF NOT EXISTS frente      TEXT;

-- 3. Índice único: mesmo WorkItemId não duplica no mesmo projeto
CREATE UNIQUE INDEX IF NOT EXISTS idx_falhas_external_id_unico
    ON public.falhas(projeto_id, external_id)
    WHERE external_id IS NOT NULL;

-- 4. Verificação
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name IN ('falhas', 'configuracao_integracao')
ORDER BY table_name, ordinal_position;
