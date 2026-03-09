-- =====================================================
-- MIGRAÇÃO: Renomear coluna 'titulo' para 'nome'
-- Tabela: suites_testes
-- =====================================================

-- Verificar se a coluna 'titulo' existe antes de renomear
DO $$ 
BEGIN
    -- Tentar renomear se a coluna 'titulo' existir
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'suites_testes' 
        AND column_name = 'titulo'
    ) THEN
        ALTER TABLE public.suites_testes 
        RENAME COLUMN titulo TO nome;
        
        RAISE NOTICE 'Coluna "titulo" renomeada para "nome" com sucesso!';
    ELSE
        RAISE NOTICE 'Coluna "titulo" não encontrada. Provavelmente já está como "nome".';
    END IF;
    
    -- Verificar se a coluna 'nome' existe
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'suites_testes' 
        AND column_name = 'nome'
    ) THEN
        RAISE NOTICE '✅ Coluna "nome" existe e está pronta para uso!';
    ELSE
        RAISE WARNING '⚠️ ATENÇÃO: Coluna "nome" não existe! Verifique o schema.';
    END IF;
    
END $$;

-- Verificar estrutura final da tabela
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'suites_testes'
ORDER BY ordinal_position;
