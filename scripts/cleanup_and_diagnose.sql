-- =====================================================
-- SCRIPT DE LIMPEZA E DIAGNÓSTICO
-- Execute ANTES do seed_realistic_data.sql
-- =====================================================

-- 1. VERIFICAR REGISTROS INVÁLIDOS EXISTENTES
DO $$
DECLARE
    invalid_count INT;
BEGIN
    SELECT COUNT(*) INTO invalid_count
    FROM public.planejamento_diario
    WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado);
    
    IF invalid_count > 0 THEN
        RAISE NOTICE '⚠️ ATENÇÃO: % registros inválidos encontrados!', invalid_count;
        RAISE NOTICE 'Listando registros inválidos:';
    ELSE
        RAISE NOTICE '✅ Nenhum registro inválido encontrado.';
    END IF;
END $$;

-- 2. MOSTRAR REGISTROS INVÁLIDOS (se existirem)
SELECT 
    pd.id,
    pd.data,
    st.nome as suite,
    pd.executado,
    pd.passado,
    pd.falha,
    pd.bloqueado,
    pd.na,
    pd.cancelado,
    pd.em_execucao,
    pd.liberado,
    pd.nao_liberado,
    (pd.passado + pd.falha + pd.bloqueado + pd.na + pd.cancelado + pd.em_execucao + pd.liberado + pd.nao_liberado) as soma_status,
    pd.executado - (pd.passado + pd.falha + pd.bloqueado + pd.na + pd.cancelado + pd.em_execucao + pd.liberado + pd.nao_liberado) as diferenca
FROM public.planejamento_diario pd
LEFT JOIN public.suites_testes st ON st.id = pd.suite_id
WHERE pd.executado != (pd.passado + pd.falha + pd.bloqueado + pd.na + pd.cancelado + pd.em_execucao + pd.liberado + pd.nao_liberado)
ORDER BY pd.data DESC
LIMIT 50;

-- 3. OPÇÃO A: LIMPAR APENAS REGISTROS INVÁLIDOS
-- DESCOMENTE SE QUISER DELETAR APENAS OS INVÁLIDOS
/*
DELETE FROM public.planejamento_diario
WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado);
*/

-- 4. OPÇÃO B: LIMPAR TODOS OS DADOS (CUIDADO!)
-- DESCOMENTE SE QUISER LIMPAR TUDO E COMEÇAR DO ZERO
/*
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas CASCADE;
TRUNCATE TABLE public.suites_testes CASCADE;
TRUNCATE TABLE public.projetos CASCADE;
TRUNCATE TABLE public.clientes CASCADE;
*/

-- 5. OPÇÃO C: CORRIGIR AUTOMATICAMENTE OS REGISTROS INVÁLIDOS
-- DESCOMENTE SE QUISER CORRIGIR OS DADOS EXISTENTES
/*
UPDATE public.planejamento_diario
SET na = executado - (passado + falha + bloqueado + cancelado + em_execucao + liberado + nao_liberado)
WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)
  AND (executado - (passado + falha + bloqueado + cancelado + em_execucao + liberado + nao_liberado)) >= 0;

UPDATE public.planejamento_diario
SET passado = passado + (executado - (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado))
WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)
  AND (executado - (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado)) < 0;
*/

-- 6. VERIFICAR NOVAMENTE APÓS CORREÇÃO
DO $$
DECLARE
    invalid_count INT;
BEGIN
    SELECT COUNT(*) INTO invalid_count
    FROM public.planejamento_diario
    WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado);
    
    IF invalid_count > 0 THEN
        RAISE NOTICE '❌ Ainda existem % registros inválidos.', invalid_count;
    ELSE
        RAISE NOTICE '✅ Todos os registros estão válidos!';
    END IF;
END $$;

-- 7. DESABILITAR TEMPORARIAMENTE A CONSTRAINT (ÚLTIMA OPÇÃO)
-- CUIDADO: Use apenas se necessário para debugging
/*
ALTER TABLE public.planejamento_diario DROP CONSTRAINT IF EXISTS check_execution_integrity;
*/

-- 8. RECRIAR A CONSTRAINT APÓS CORRIGIR OS DADOS
/*
ALTER TABLE public.planejamento_diario 
ADD CONSTRAINT check_execution_integrity 
CHECK (executado = (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado));
*/

-- =====================================================
-- RESUMO DE COMANDOS ÚTEIS
-- =====================================================

-- Ver contagem de registros por tabela
SELECT 
    'clientes' as tabela, COUNT(*) as total FROM public.clientes
UNION ALL
SELECT 
    'projetos', COUNT(*) FROM public.projetos
UNION ALL
SELECT 
    'suites_testes', COUNT(*) FROM public.suites_testes
UNION ALL
SELECT 
    'planejamento_diario', COUNT(*) FROM public.planejamento_diario
UNION ALL
SELECT 
    'falhas', COUNT(*) FROM public.falhas;
