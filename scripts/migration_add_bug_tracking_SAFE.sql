-- =====================================================
-- Migration SAFE: Add Bug Tracking with Auto-Fix
-- Date: 2026-02-12
-- Description: Safely adds columns with automatic data correction
-- =====================================================

-- STEP 1: Remove constraint temporarily
ALTER TABLE public.planejamento_diario 
DROP CONSTRAINT IF EXISTS check_execution_integrity;

-- STEP 2: Fix any existing data inconsistencies
-- This ensures 'executado' matches the sum before adding new columns
UPDATE public.planejamento_diario
SET executado = (passado + falha + bloqueado + COALESCE(na, 0) + COALESCE(cancelado, 0))
WHERE executado != (passado + falha + bloqueado + COALESCE(na, 0) + COALESCE(cancelado, 0));

-- STEP 3: Add new columns to 'planejamento_diario'
ALTER TABLE public.planejamento_diario 
ADD COLUMN IF NOT EXISTS em_execucao INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS liberado INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS nao_liberado INT DEFAULT 0;

-- STEP 4: Ensure new columns have valid values
UPDATE public.planejamento_diario 
SET em_execucao = COALESCE(em_execucao, 0),
    liberado = COALESCE(liberado, 0),
    nao_liberado = COALESCE(nao_liberado, 0);

-- STEP 5: Set NOT NULL constraints on new columns
ALTER TABLE public.planejamento_diario 
ALTER COLUMN em_execucao SET DEFAULT 0,
ALTER COLUMN em_execucao SET NOT NULL,
ALTER COLUMN liberado SET DEFAULT 0,
ALTER COLUMN liberado SET NOT NULL,
ALTER COLUMN nao_liberado SET DEFAULT 0,
ALTER COLUMN nao_liberado SET NOT NULL;

-- STEP 6: Add back the constraint with new columns
ALTER TABLE public.planejamento_diario 
ADD CONSTRAINT check_execution_integrity CHECK (
    executado = (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)
);

-- =====================================================
-- BUG TRACKING COLUMNS
-- =====================================================

-- STEP 7: Add missing columns to 'falhas'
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

-- STEP 8: Update status values in 'falhas' to match new schema
-- Old: 'Aberto', 'Validar', 'Concluído'
-- New: 'Novo', 'Re-teste', 'Fechado'
UPDATE public.falhas SET status = 'Novo' WHERE status = 'Aberto';
UPDATE public.falhas SET status = 'Re-teste' WHERE status = 'Validar';
UPDATE public.falhas SET status = 'Fechado' WHERE status = 'Concluído';

-- STEP 9: Drop old constraint and add new one with updated status values
ALTER TABLE public.falhas 
DROP CONSTRAINT IF EXISTS falhas_status_check;

ALTER TABLE public.falhas 
ADD CONSTRAINT falhas_status_check CHECK (
    status IN ('Novo', 'Em Correção', 'Re-teste', 'Fechado', 'Reaberto', 'Cancelado')
);

-- STEP 10: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_falhas_projeto ON public.falhas(projeto_id);
CREATE INDEX IF NOT EXISTS idx_falhas_suite ON public.falhas(suite_id);
CREATE INDEX IF NOT EXISTS idx_falhas_status ON public.falhas(status);
CREATE INDEX IF NOT EXISTS idx_falhas_severidade ON public.falhas(severidade);
CREATE INDEX IF NOT EXISTS idx_falhas_status_completude ON public.falhas(status_completude);

-- STEP 11: Create or replace trigger function for auto-updating timestamps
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

-- STEP 12: Create trigger
DROP TRIGGER IF EXISTS trg_update_falhas_timestamp ON public.falhas;

CREATE TRIGGER trg_update_falhas_timestamp
BEFORE UPDATE ON public.falhas
FOR EACH ROW EXECUTE FUNCTION update_falhas_updated_at();

-- STEP 13: Populate resolved_at for existing 'Fechado' bugs
UPDATE public.falhas 
SET resolved_at = COALESCE(updated_at, created_at)
WHERE status = 'Fechado' AND resolved_at IS NULL;

-- =====================================================
-- Migration Complete! ✅
-- =====================================================
-- Verification Query:
SELECT 
    'planejamento_diario' as table_name,
    COUNT(*) as total_rows,
    COUNT(*) FILTER (WHERE em_execucao IS NOT NULL) as has_em_execucao,
    COUNT(*) FILTER (WHERE liberado IS NOT NULL) as has_liberado,
    COUNT(*) FILTER (WHERE nao_liberado IS NOT NULL) as has_nao_liberado
FROM public.planejamento_diario
UNION ALL
SELECT 
    'falhas' as table_name,
    COUNT(*) as total_rows,
    COUNT(*) FILTER (WHERE status_completude IS NOT NULL) as has_status_completude,
    COUNT(*) FILTER (WHERE evidencia_url IS NOT NULL) as has_evidencia,
    COUNT(*) FILTER (WHERE ambiente IS NOT NULL) as has_ambiente
FROM public.falhas;
