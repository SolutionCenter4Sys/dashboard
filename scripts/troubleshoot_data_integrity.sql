-- =====================================================
-- TROUBLESHOOTING: Check Data Integrity BEFORE Migration
-- =====================================================
-- Execute este script PRIMEIRO para verificar se há problemas nos dados existentes

-- 1. Verificar se a constraint atual está causando problemas
SELECT 
    id,
    executado,
    passado,
    falha,
    bloqueado,
    na,
    cancelado,
    (passado + falha + bloqueado + na + cancelado) as soma_atual,
    (executado - (passado + falha + bloqueado + na + cancelado)) as diferenca
FROM public.planejamento_diario
WHERE executado != (passado + falha + bloqueado + na + cancelado);

-- Se retornar linhas, significa que há dados inconsistentes!
-- Nesse caso, você precisa corrigir ANTES de executar a migration.

-- 2. Opção A: Corrigir automaticamente (ajustar 'executado' para bater com a soma)
-- CUIDADO: Isso vai alterar dados!
-- Descomente as linhas abaixo se quiser corrigir automaticamente:

-- UPDATE public.planejamento_diario
-- SET executado = (passado + falha + bloqueado + na + cancelado)
-- WHERE executado != (passado + falha + bloqueado + na + cancelado);

-- 3. Opção B: Corrigir manualmente (se preferir revisar caso a caso)
-- Use o resultado da query acima para identificar e corrigir manualmente cada linha.

-- =====================================================
-- Após corrigir os dados, execute a migration principal:
-- migration_add_bug_tracking.sql
-- =====================================================
