-- =====================================================
-- STEP 1: Remove constraint (FORCE)
-- =====================================================
DO $$ 
BEGIN
    -- Remove constraint if exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'check_execution_integrity' 
        AND table_name = 'planejamento_diario'
    ) THEN
        ALTER TABLE public.planejamento_diario DROP CONSTRAINT check_execution_integrity;
        RAISE NOTICE 'Constraint check_execution_integrity removed successfully';
    ELSE
        RAISE NOTICE 'Constraint check_execution_integrity does not exist';
    END IF;
END $$;

-- =====================================================
-- STEP 2: Add new columns
-- =====================================================
ALTER TABLE public.planejamento_diario 
ADD COLUMN IF NOT EXISTS em_execucao INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS liberado INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS nao_liberado INT DEFAULT 0;

-- =====================================================
-- STEP 3: Ensure all values are valid
-- =====================================================
UPDATE public.planejamento_diario 
SET em_execucao = COALESCE(em_execucao, 0),
    liberado = COALESCE(liberado, 0),
    nao_liberado = COALESCE(nao_liberado, 0);

-- =====================================================
-- STEP 4: Set NOT NULL on new columns
-- =====================================================
ALTER TABLE public.planejamento_diario 
ALTER COLUMN em_execucao SET NOT NULL,
ALTER COLUMN liberado SET NOT NULL,
ALTER COLUMN nao_liberado SET NOT NULL;

-- =====================================================
-- STEP 5: Recreate constraint with new columns
-- =====================================================
ALTER TABLE public.planejamento_diario 
ADD CONSTRAINT check_execution_integrity CHECK (
    executado = (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)
);

-- =====================================================
-- STEP 6: Bug tracking columns
-- =====================================================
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

-- =====================================================
-- STEP 7: Update bug status values
-- =====================================================
UPDATE public.falhas SET status = 'Novo' WHERE status = 'Aberto';
UPDATE public.falhas SET status = 'Re-teste' WHERE status = 'Validar';
UPDATE public.falhas SET status = 'Fechado' WHERE status = 'Concluído';

-- =====================================================
-- STEP 8: Update bug status constraint
-- =====================================================
ALTER TABLE public.falhas DROP CONSTRAINT IF EXISTS falhas_status_check;
ALTER TABLE public.falhas 
ADD CONSTRAINT falhas_status_check CHECK (
    status IN ('Novo', 'Em Correção', 'Re-teste', 'Fechado', 'Reaberto', 'Cancelado')
);

-- =====================================================
-- STEP 9: Create indexes
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_falhas_projeto ON public.falhas(projeto_id);
CREATE INDEX IF NOT EXISTS idx_falhas_suite ON public.falhas(suite_id);
CREATE INDEX IF NOT EXISTS idx_falhas_status ON public.falhas(status);
CREATE INDEX IF NOT EXISTS idx_falhas_severidade ON public.falhas(severidade);
CREATE INDEX IF NOT EXISTS idx_falhas_status_completude ON public.falhas(status_completude);

-- =====================================================
-- STEP 10: Create trigger function
-- =====================================================
CREATE OR REPLACE FUNCTION update_falhas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    
    IF NEW.status = 'Fechado' AND (OLD.status IS NULL OR OLD.status != 'Fechado') THEN
        NEW.resolved_at = timezone('utc'::text, now());
    END IF;
    
    IF NEW.status IN ('Novo', 'Em Correção', 'Re-teste', 'Reaberto') AND OLD.status = 'Fechado' THEN
        NEW.resolved_at = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- STEP 11: Create trigger
-- =====================================================
DROP TRIGGER IF EXISTS trg_update_falhas_timestamp ON public.falhas;
CREATE TRIGGER trg_update_falhas_timestamp
BEFORE UPDATE ON public.falhas
FOR EACH ROW EXECUTE FUNCTION update_falhas_updated_at();

-- =====================================================
-- STEP 12: Populate resolved_at
-- =====================================================
UPDATE public.falhas 
SET resolved_at = COALESCE(updated_at, created_at)
WHERE status = 'Fechado' AND resolved_at IS NULL;

-- =====================================================
-- ✅ MIGRATION COMPLETE!
-- =====================================================
