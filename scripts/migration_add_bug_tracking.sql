-- =====================================================
-- Migration: Add Bug Tracking & Enhanced Execution Columns
-- Date: 2026-02-12
-- Description: Adds columns for complete bug tracking and KPI calculations
-- =====================================================

-- 1. Drop the constraint FIRST before adding columns
ALTER TABLE public.planejamento_diario 
DROP CONSTRAINT IF EXISTS check_execution_integrity;

-- 2. Add missing columns to 'planejamento_diario'
ALTER TABLE public.planejamento_diario 
ADD COLUMN IF NOT EXISTS em_execucao INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS liberado INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS nao_liberado INT DEFAULT 0;

-- 3. Update existing rows to ensure data integrity
-- For existing rows, set the new columns to 0 (they default to this anyway)
UPDATE public.planejamento_diario 
SET em_execucao = COALESCE(em_execucao, 0),
    liberado = COALESCE(liberado, 0),
    nao_liberado = COALESCE(nao_liberado, 0)
WHERE em_execucao IS NULL OR liberado IS NULL OR nao_liberado IS NULL;

-- 4. Add new constraint with all status columns
ALTER TABLE public.planejamento_diario 
ADD CONSTRAINT check_execution_integrity CHECK (
    executado = (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)
);

-- 5. Add missing columns to 'falhas'
ALTER TABLE public.falhas
ADD COLUMN IF NOT EXISTS suite_id UUID REFERENCES public.suites_testes(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS evidencia_url TEXT,
ADD COLUMN IF NOT EXISTS bloqueante BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS ambiente TEXT,
ADD COLUMN IF NOT EXISTS status_completude BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS enviado_para_dev BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS enviado_em TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;

-- 6. Update status values in 'falhas' to match new schema
-- Old: 'Aberto', 'Validar', 'Concluído'
-- New: 'Novo', 'Re-teste', 'Fechado'
UPDATE public.falhas SET status = 'Novo' WHERE status = 'Aberto';
UPDATE public.falhas SET status = 'Re-teste' WHERE status = 'Validar';
UPDATE public.falhas SET status = 'Fechado' WHERE status = 'Concluído';

-- 7. Drop old constraint and add new one with updated status values
ALTER TABLE public.falhas 
DROP CONSTRAINT IF EXISTS falhas_status_check;

ALTER TABLE public.falhas 
ADD CONSTRAINT falhas_status_check CHECK (
    status IN ('Novo', 'Em Correção', 'Re-teste', 'Fechado', 'Reaberto', 'Cancelado')
);

-- 8. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_falhas_projeto ON public.falhas(projeto_id);
CREATE INDEX IF NOT EXISTS idx_falhas_suite ON public.falhas(suite_id);
CREATE INDEX IF NOT EXISTS idx_falhas_status ON public.falhas(status);
CREATE INDEX IF NOT EXISTS idx_falhas_severidade ON public.falhas(severidade);

-- 9. Create or replace trigger function for auto-updating timestamps
CREATE OR REPLACE FUNCTION update_falhas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    
    -- Preencher resolved_at automaticamente quando status = 'Fechado'
    IF NEW.status = 'Fechado' AND (OLD.status IS NULL OR OLD.status != 'Fechado') THEN
        NEW.resolved_at = timezone('utc'::text, now());
    END IF;
    
    -- Limpar resolved_at se o bug for reaberto
    IF NEW.status IN ('Novo', 'Em Correção', 'Re-teste', 'Reaberto') AND OLD.status = 'Fechado' THEN
        NEW.resolved_at = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 10. Create trigger
DROP TRIGGER IF EXISTS trg_update_falhas_timestamp ON public.falhas;

CREATE TRIGGER trg_update_falhas_timestamp
BEFORE UPDATE ON public.falhas
FOR EACH ROW EXECUTE FUNCTION update_falhas_updated_at();

-- 11. Populate resolved_at for existing 'Fechado' bugs
UPDATE public.falhas 
SET resolved_at = updated_at 
WHERE status = 'Fechado' AND resolved_at IS NULL;

-- =====================================================
-- Migration Complete!
-- =====================================================
-- Now you can:
-- 1. Track which suite found each bug (suite_id)
-- 2. Store evidence links (evidencia_url)
-- 3. Mark bugs as blocking (bloqueante)
-- 4. Calculate mean time to resolution (resolved_at - created_at)
-- 5. Track all execution statuses (em_execucao, liberado, nao_liberado)
-- 6. Auto-update timestamps and resolved_at on status changes
-- =====================================================
