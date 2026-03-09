-- =====================================================
-- QUERIES ÚTEIS PARA ANÁLISE DOS DADOS
-- Dashboard QA - Análises e Relatórios
-- =====================================================

-- =====================================================
-- 1. VISÃO GERAL DOS PROJETOS
-- =====================================================

-- Resumo executivo de todos os projetos
SELECT 
    c.nome as cliente,
    p.nome_projeto,
    p.fase,
    p.data_inicio,
    p.data_fim,
    p.qtd_replanejamento,
    COUNT(DISTINCT st.id) as total_suites,
    SUM(st.total_cts) as total_cts_planejados,
    COUNT(DISTINCT CASE WHEN st.status = 'Concluído' THEN st.id END) as suites_concluidas,
    COUNT(DISTINCT CASE WHEN st.status = 'Em Progresso' THEN st.id END) as suites_em_progresso,
    COUNT(f.id) as total_bugs
FROM clientes c
JOIN projetos p ON p.cliente_id = c.id
LEFT JOIN suites_testes st ON st.projeto_id = p.id
LEFT JOIN falhas f ON f.projeto_id = p.id
GROUP BY c.nome, p.nome_projeto, p.fase, p.data_inicio, p.data_fim, p.qtd_replanejamento
ORDER BY c.nome;

-- =====================================================
-- 2. EXECUÇÕES DIÁRIAS - ANÁLISE TEMPORAL
-- =====================================================

-- Execuções por semana
SELECT 
    p.nome_projeto,
    DATE_TRUNC('week', pd.data) as semana,
    SUM(pd.planejado) as planejado_semana,
    SUM(pd.executado) as executado_semana,
    SUM(pd.passado) as passou_semana,
    SUM(pd.falha) as falhou_semana,
    SUM(pd.bloqueado) as bloqueado_semana,
    ROUND(SUM(pd.passado)::NUMERIC / NULLIF(SUM(pd.executado), 0) * 100, 2) as taxa_sucesso_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
GROUP BY p.nome_projeto, DATE_TRUNC('week', pd.data)
ORDER BY semana DESC, p.nome_projeto;

-- Evolução diária do Santander
SELECT 
    pd.data,
    SUM(pd.planejado) as planejado,
    SUM(pd.executado) as executado,
    SUM(pd.passado) as passou,
    SUM(pd.falha) as falhou,
    SUM(pd.bloqueado) as bloqueado,
    ROUND(SUM(pd.executado)::NUMERIC / NULLIF(SUM(pd.planejado), 0) * 100, 2) as adherencia_pct,
    ROUND(SUM(pd.passado)::NUMERIC / NULLIF(SUM(pd.executado), 0) * 100, 2) as health_score_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
WHERE p.nome_projeto = 'Portal Digital Banking'
GROUP BY pd.data
ORDER BY pd.data;

-- =====================================================
-- 3. ANÁLISE DE BUGS
-- =====================================================

-- Bugs por projeto e severidade
SELECT 
    p.nome_projeto,
    f.severidade,
    COUNT(*) as quantidade,
    COUNT(CASE WHEN f.status = 'Fechado' THEN 1 END) as resolvidos,
    COUNT(CASE WHEN f.status != 'Fechado' THEN 1 END) as abertos,
    COUNT(CASE WHEN f.bloqueante = TRUE THEN 1 END) as bloqueantes
FROM projetos p
JOIN falhas f ON f.projeto_id = p.id
GROUP BY p.nome_projeto, f.severidade
ORDER BY p.nome_projeto, 
         CASE f.severidade 
             WHEN 'Crítico' THEN 1 
             WHEN 'Alto' THEN 2 
             WHEN 'Médio' THEN 3 
             WHEN 'Baixo' THEN 4 
         END;

-- MTTR (Mean Time To Resolution) por projeto
SELECT 
    p.nome_projeto,
    COUNT(*) as bugs_resolvidos,
    ROUND(AVG(EXTRACT(EPOCH FROM (f.resolved_at - f.created_at))/3600), 2) as mttr_horas,
    ROUND(AVG(EXTRACT(EPOCH FROM (f.resolved_at - f.created_at))/86400), 2) as mttr_dias,
    MIN(EXTRACT(EPOCH FROM (f.resolved_at - f.created_at))/3600) as resolucao_mais_rapida_hrs,
    MAX(EXTRACT(EPOCH FROM (f.resolved_at - f.created_at))/3600) as resolucao_mais_lenta_hrs
FROM projetos p
JOIN falhas f ON f.projeto_id = p.id
WHERE f.resolved_at IS NOT NULL
GROUP BY p.nome_projeto
ORDER BY mttr_horas;

-- Bugs críticos ainda abertos
SELECT 
    p.nome_projeto,
    st.nome as suite,
    f.issue_key,
    f.titulo,
    f.severidade,
    f.status,
    f.bloqueante,
    f.responsavel,
    f.created_at,
    EXTRACT(DAY FROM NOW() - f.created_at) as dias_aberto
FROM falhas f
JOIN projetos p ON p.id = f.projeto_id
LEFT JOIN suites_testes st ON st.id = f.suite_id
WHERE f.severidade IN ('Crítico', 'Alto')
  AND f.status NOT IN ('Fechado', 'Cancelado')
ORDER BY f.severidade, f.created_at;

-- Taxa de defeitos por suite (BUCT DFX)
SELECT 
    p.nome_projeto,
    st.nome as suite,
    st.total_cts,
    SUM(pd.executado) as cts_executados,
    COUNT(f.id) as bugs_encontrados,
    ROUND(COUNT(f.id)::NUMERIC / NULLIF(SUM(pd.executado), 0) * 100, 2) as densidade_defeitos_pct,
    ROUND(COUNT(f.id)::NUMERIC / NULLIF(st.total_cts, 0) * 100, 2) as defeitos_vs_total_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
LEFT JOIN planejamento_diario pd ON pd.suite_id = st.id
LEFT JOIN falhas f ON f.suite_id = st.id
GROUP BY p.nome_projeto, st.nome, st.total_cts
HAVING SUM(pd.executado) > 0
ORDER BY densidade_defeitos_pct DESC;

-- =====================================================
-- 4. HEALTH SCORE E QUALIDADE
-- =====================================================

-- Health Score por suite
SELECT 
    p.nome_projeto,
    st.nome,
    st.status as status_suite,
    SUM(pd.executado) as executado,
    SUM(pd.passado) as passou,
    SUM(pd.falha) as falhou,
    SUM(pd.bloqueado) as bloqueado,
    ROUND(
        SUM(pd.passado)::NUMERIC / 
        NULLIF(SUM(pd.passado + pd.falha + pd.bloqueado), 0) * 100
    , 2) as health_score_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
LEFT JOIN planejamento_diario pd ON pd.suite_id = st.id
WHERE pd.executado > 0
GROUP BY p.nome_projeto, st.nome, st.status
ORDER BY health_score_pct ASC;

-- Coverage (Cobertura de Testes)
SELECT 
    p.nome_projeto,
    SUM(st.total_cts) as total_cts_planejados,
    SUM(pd.executado) as total_cts_executados,
    SUM(pd.passado) as total_passou,
    SUM(pd.falha) as total_falhou,
    ROUND(
        SUM(pd.executado)::NUMERIC / NULLIF(SUM(st.total_cts), 0) * 100
    , 2) as coverage_pct,
    ROUND(
        SUM(pd.passado)::NUMERIC / NULLIF(SUM(pd.executado), 0) * 100
    , 2) as health_score_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
LEFT JOIN planejamento_diario pd ON pd.suite_id = st.id
GROUP BY p.nome_projeto
ORDER BY coverage_pct DESC;

-- =====================================================
-- 5. PERFORMANCE E PRODUTIVIDADE
-- =====================================================

-- Produtividade diária média
SELECT 
    p.nome_projeto,
    COUNT(DISTINCT pd.data) as dias_trabalhados,
    SUM(pd.executado) as total_executado,
    ROUND(SUM(pd.executado)::NUMERIC / NULLIF(COUNT(DISTINCT pd.data), 0), 2) as media_cts_dia,
    ROUND(SUM(pd.planejado)::NUMERIC / NULLIF(COUNT(DISTINCT pd.data), 0), 2) as media_planejado_dia,
    ROUND(
        (SUM(pd.executado)::NUMERIC / NULLIF(SUM(pd.planejado), 0) * 100)
    , 2) as adherencia_planejamento_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
GROUP BY p.nome_projeto
ORDER BY media_cts_dia DESC;

-- Gap Analysis (Desvio do Planejamento)
SELECT 
    p.nome_projeto,
    SUM(pd.planejado) as total_planejado,
    SUM(pd.executado) as total_executado,
    SUM(pd.executado - pd.planejado) as gap_absoluto,
    ROUND(
        ((SUM(pd.executado)::NUMERIC - SUM(pd.planejado)::NUMERIC) / 
         NULLIF(SUM(pd.planejado)::NUMERIC, 0) * 100)
    , 2) as gap_percentual,
    CASE 
        WHEN SUM(pd.executado) > SUM(pd.planejado) THEN 'Acima do Planejado'
        WHEN SUM(pd.executado) < SUM(pd.planejado) THEN 'Abaixo do Planejado'
        ELSE 'No Alvo'
    END as situacao
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
GROUP BY p.nome_projeto
ORDER BY gap_percentual DESC;

-- =====================================================
-- 6. ANÁLISE DE RISCO
-- =====================================================

-- Projetos em risco (alto número de bugs críticos)
SELECT 
    p.nome_projeto,
    p.fase,
    COUNT(DISTINCT st.id) as total_suites,
    COUNT(CASE WHEN f.severidade = 'Crítico' THEN 1 END) as bugs_criticos,
    COUNT(CASE WHEN f.bloqueante = TRUE THEN 1 END) as bugs_bloqueantes,
    COUNT(CASE WHEN f.status NOT IN ('Fechado', 'Cancelado') THEN 1 END) as bugs_abertos,
    ROUND(
        COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END)::NUMERIC / 
        NULLIF(COUNT(f.id), 0) * 100
    , 2) as pct_bugs_criticos_altos,
    CASE 
        WHEN COUNT(CASE WHEN f.bloqueante = TRUE AND f.status NOT IN ('Fechado') THEN 1 END) > 0 THEN '🔴 ALTO'
        WHEN COUNT(CASE WHEN f.severidade = 'Crítico' THEN 1 END) > 5 THEN '🟠 MÉDIO'
        WHEN COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END) > 10 THEN '🟡 BAIXO'
        ELSE '🟢 OK'
    END as nivel_risco
FROM projetos p
LEFT JOIN suites_testes st ON st.projeto_id = p.id
LEFT JOIN falhas f ON f.projeto_id = p.id
GROUP BY p.nome_projeto, p.fase
ORDER BY 
    CASE 
        WHEN COUNT(CASE WHEN f.bloqueante = TRUE AND f.status NOT IN ('Fechado') THEN 1 END) > 0 THEN 1
        WHEN COUNT(CASE WHEN f.severidade = 'Crítico' THEN 1 END) > 5 THEN 2
        WHEN COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END) > 10 THEN 3
        ELSE 4
    END;

-- Suítes com maior taxa de falha
SELECT 
    p.nome_projeto,
    st.nome,
    SUM(pd.executado) as executado,
    SUM(pd.falha) as falhas,
    SUM(pd.bloqueado) as bloqueados,
    ROUND(
        (SUM(pd.falha)::NUMERIC + SUM(pd.bloqueado)::NUMERIC) / 
        NULLIF(SUM(pd.executado), 0) * 100
    , 2) as taxa_problema_pct
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
WHERE pd.executado > 0
GROUP BY p.nome_projeto, st.nome
HAVING (SUM(pd.falha) + SUM(pd.bloqueado)) > 0
ORDER BY taxa_problema_pct DESC
LIMIT 10;

-- =====================================================
-- 7. MÉTRICAS EXECUTIVAS
-- =====================================================

-- Resumo executivo geral
SELECT 
    COUNT(DISTINCT p.id) as total_projetos,
    COUNT(DISTINCT CASE WHEN p.fase = 'Execução' THEN p.id END) as projetos_em_execucao,
    COUNT(DISTINCT st.id) as total_suites,
    SUM(st.total_cts) as total_cts_planejados,
    SUM(pd.executado) as total_cts_executados,
    COUNT(f.id) as total_bugs,
    COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END) as bugs_criticos_altos,
    COUNT(CASE WHEN f.status NOT IN ('Fechado', 'Cancelado') THEN 1 END) as bugs_abertos,
    ROUND(
        SUM(pd.executado)::NUMERIC / NULLIF(SUM(st.total_cts), 0) * 100
    , 2) as coverage_geral_pct,
    ROUND(
        SUM(pd.passado)::NUMERIC / NULLIF(SUM(pd.executado), 0) * 100
    , 2) as health_score_geral_pct
FROM projetos p
LEFT JOIN suites_testes st ON st.projeto_id = p.id
LEFT JOIN planejamento_diario pd ON pd.suite_id = st.id
LEFT JOIN falhas f ON f.projeto_id = p.id;

-- KPI - % Total de Impactos
SELECT 
    p.nome_projeto,
    COUNT(f.id) as total_bugs,
    COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END) as bugs_criticos_altos,
    ROUND(
        COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END)::NUMERIC / 
        NULLIF(COUNT(f.id), 0) * 100
    , 2) as pct_total_impactos,
    CASE 
        WHEN COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END)::NUMERIC / 
             NULLIF(COUNT(f.id), 0) >= 0.5 THEN 'Crítico'
        WHEN COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END)::NUMERIC / 
             NULLIF(COUNT(f.id), 0) >= 0.3 THEN 'Alto'
        ELSE 'Normal'
    END as classificacao_impacto
FROM projetos p
JOIN falhas f ON f.projeto_id = p.id
GROUP BY p.nome_projeto
ORDER BY pct_total_impactos DESC;

-- =====================================================
-- 8. TENDÊNCIAS E PREVISÕES
-- =====================================================

-- Tendência de bugs por semana
SELECT 
    p.nome_projeto,
    DATE_TRUNC('week', f.created_at) as semana,
    COUNT(*) as novos_bugs,
    COUNT(CASE WHEN f.severidade IN ('Crítico', 'Alto') THEN 1 END) as bugs_criticos_altos,
    COUNT(CASE WHEN f.resolved_at IS NOT NULL THEN 1 END) as bugs_resolvidos
FROM projetos p
JOIN falhas f ON f.projeto_id = p.id
GROUP BY p.nome_projeto, DATE_TRUNC('week', f.created_at)
ORDER BY semana DESC, p.nome_projeto;

-- Velocidade de resolução de bugs (últimos 7 dias)
SELECT 
    p.nome_projeto,
    COUNT(CASE WHEN f.resolved_at >= NOW() - INTERVAL '7 days' THEN 1 END) as resolvidos_7dias,
    COUNT(CASE WHEN f.created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as criados_7dias,
    COUNT(CASE WHEN f.status NOT IN ('Fechado', 'Cancelado') THEN 1 END) as backlog_atual,
    ROUND(
        COUNT(CASE WHEN f.resolved_at >= NOW() - INTERVAL '7 days' THEN 1 END)::NUMERIC / 
        NULLIF(COUNT(CASE WHEN f.created_at >= NOW() - INTERVAL '7 days' THEN 1 END), 0)
    , 2) as taxa_resolucao
FROM projetos p
LEFT JOIN falhas f ON f.projeto_id = p.id
GROUP BY p.nome_projeto
ORDER BY taxa_resolucao DESC;

-- =====================================================
-- FIM DAS QUERIES
-- =====================================================
