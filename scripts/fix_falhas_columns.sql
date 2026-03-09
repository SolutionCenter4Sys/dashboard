-- =====================================================
-- VERIFICAÇÃO: Checar quais colunas existem
-- =====================================================
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'falhas'
ORDER BY ordinal_position;

-- =====================================================
-- Se a query acima mostrar que faltam colunas,
-- execute os comandos abaixo:
-- =====================================================

-- Adicionar TODAS as colunas necessárias (uma por vez)
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS suite_id UUID REFERENCES public.suites_testes(id) ON DELETE SET NULL;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS evidencia_url TEXT;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS bloqueante BOOLEAN DEFAULT FALSE;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS ambiente TEXT;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS status_completude BOOLEAN DEFAULT FALSE;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS enviado_para_dev BOOLEAN DEFAULT FALSE;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS enviado_em TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());
ALTER TABLE public.falhas ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;

-- =====================================================
-- VERIFICAÇÃO FINAL
-- =====================================================
SELECT column_name 
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'falhas'
  AND column_name IN ('suite_id', 'evidencia_url', 'bloqueante', 'ambiente', 'status_completude', 'enviado_para_dev', 'enviado_em', 'updated_at', 'resolved_at')
ORDER BY column_name;
