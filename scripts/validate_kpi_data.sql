-- =====================================================
-- KPI DATA VALIDATION + MINIMAL AUTO-FILL
-- Purpose:
-- 1) Validate if data is compatible to feed dashboard KPIs
-- 2) Auto-create minimal missing data when needed
-- Idempotent: safe to run multiple times
-- =====================================================

DO $$
DECLARE
    p RECORD;
    v_first_suite UUID;
    v_has_suites BOOLEAN;
    v_has_plans BOOLEAN;
    v_has_bugs BOOLEAN;
    v_has_cts BOOLEAN;
    v_has_status_reopened BOOLEAN;
    v_has_status_cancelled BOOLEAN;
    v_has_bug_category BOOLEAN;
    v_has_bug_owner BOOLEAN;
    v_has_critical_or_blocking BOOLEAN;
    v_today DATE := current_date;
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'KPI DATA VALIDATION STARTED';
    RAISE NOTICE '========================================';

    -- 1) Global integrity check for execution distribution
    IF EXISTS (
        SELECT 1
        FROM public.planejamento_diario pd
        WHERE pd.executado <> (
            pd.passado + pd.falha + pd.bloqueado + pd.na + pd.cancelado + pd.em_execucao + pd.liberado + pd.nao_liberado
        )
    ) THEN
        RAISE WARNING 'Found invalid execution distribution rows in planejamento_diario.';
    ELSE
        RAISE NOTICE 'Execution distribution integrity OK.';
    END IF;

    -- 2) Per-project validation and minimal auto-fill
    FOR p IN
        SELECT id, nome_projeto
        FROM public.projetos
        ORDER BY created_at
    LOOP
        SELECT EXISTS (SELECT 1 FROM public.suites_testes s WHERE s.projeto_id = p.id) INTO v_has_suites;

        IF NOT v_has_suites THEN
            RAISE WARNING '[%] Project has no suites. Cannot auto-fill KPIs for this project.', p.nome_projeto;
            CONTINUE;
        END IF;

        SELECT s.id
        INTO v_first_suite
        FROM public.suites_testes s
        WHERE s.projeto_id = p.id
        ORDER BY s.created_at
        LIMIT 1;

        SELECT EXISTS (
            SELECT 1
            FROM public.suites_testes s
            WHERE s.projeto_id = p.id
              AND COALESCE(s.total_cts, 0) > 0
        ) INTO v_has_cts;

        IF NOT v_has_cts THEN
            UPDATE public.suites_testes
            SET total_cts = 30
            WHERE id = v_first_suite
              AND COALESCE(total_cts, 0) = 0;

            RAISE NOTICE '[%] Added total_cts baseline on first suite.', p.nome_projeto;
        END IF;

        SELECT EXISTS (
            SELECT 1
            FROM public.planejamento_diario pd
            JOIN public.suites_testes s ON s.id = pd.suite_id
            WHERE s.projeto_id = p.id
        ) INTO v_has_plans;

        IF NOT v_has_plans THEN
            INSERT INTO public.planejamento_diario
            (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES
            (v_first_suite, v_today, 12, 12, 9, 1, 1, 1, 0, 0, 0, 0);

            RAISE NOTICE '[%] Added baseline planejamento_diario row.', p.nome_projeto;
        END IF;

        SELECT EXISTS (
            SELECT 1
            FROM public.falhas f
            WHERE f.projeto_id = p.id
        ) INTO v_has_bugs;

        IF NOT v_has_bugs THEN
            INSERT INTO public.falhas
            (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at, resolved_at)
            VALUES
            (p.id, v_first_suite, 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-001', 'Bug baseline aberto', 'Registro minimo para alimentar KPIs', 'Médio', 'Média', 'Novo', 'Funcional', 'Dev Backend', FALSE, 'UAT', TRUE, FALSE, timezone('utc', now()), NULL),
            (p.id, v_first_suite, 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-002', 'Bug baseline em correcao', 'Registro minimo para alimentar KPIs', 'Alto', 'Alta', 'Em Correção', 'Integracao', 'Dev Frontend', TRUE, 'Homologação', TRUE, TRUE, timezone('utc', now()), NULL),
            (p.id, v_first_suite, 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-003', 'Bug baseline fechado', 'Registro minimo para MTTR', 'Baixo', 'Baixa', 'Fechado', 'UX/UI', 'Dev QA', FALSE, 'UAT', TRUE, TRUE, timezone('utc', now()) - interval '2 days', timezone('utc', now()) - interval '1 day');

            RAISE NOTICE '[%] Added baseline falhas rows.', p.nome_projeto;
        END IF;

        -- Ensure status variety for charts
        SELECT EXISTS (SELECT 1 FROM public.falhas f WHERE f.projeto_id = p.id AND f.status = 'Reaberto') INTO v_has_status_reopened;
        IF NOT v_has_status_reopened THEN
            INSERT INTO public.falhas
            (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
            SELECT p.id, v_first_suite,
                   'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-004',
                   'Bug baseline reaberto', 'Registro minimo para distribuicao por status',
                   'Médio', 'Média', 'Reaberto', 'Regressao', 'Dev Backend', FALSE, 'UAT', FALSE, FALSE, timezone('utc', now())
            WHERE NOT EXISTS (
                SELECT 1 FROM public.falhas x
                WHERE x.projeto_id = p.id
                  AND x.issue_key = 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-004'
            );
        END IF;

        SELECT EXISTS (SELECT 1 FROM public.falhas f WHERE f.projeto_id = p.id AND f.status = 'Cancelado') INTO v_has_status_cancelled;
        IF NOT v_has_status_cancelled THEN
            INSERT INTO public.falhas
            (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
            SELECT p.id, v_first_suite,
                   'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-005',
                   'Bug baseline cancelado', 'Registro minimo para distribuicao por status',
                   'Baixo', 'Baixa', 'Cancelado', 'Processo', 'Dev QA', FALSE, 'Homologação', FALSE, FALSE, timezone('utc', now())
            WHERE NOT EXISTS (
                SELECT 1 FROM public.falhas x
                WHERE x.projeto_id = p.id
                  AND x.issue_key = 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-005'
            );
        END IF;

        -- Ensure category and owner dimensions exist
        SELECT EXISTS (
            SELECT 1 FROM public.falhas f
            WHERE f.projeto_id = p.id AND COALESCE(trim(f.categoria), '') <> ''
        ) INTO v_has_bug_category;

        SELECT EXISTS (
            SELECT 1 FROM public.falhas f
            WHERE f.projeto_id = p.id AND COALESCE(trim(f.responsavel), '') <> ''
        ) INTO v_has_bug_owner;

        IF NOT v_has_bug_category OR NOT v_has_bug_owner THEN
            INSERT INTO public.falhas
            (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
            SELECT p.id, v_first_suite,
                   'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-006',
                   'Bug baseline dimensoes', 'Registro minimo para pie charts de categoria e frente',
                   'Médio', 'Média', 'Novo', 'Observabilidade', 'Dev Plataforma', FALSE, 'UAT', FALSE, FALSE, timezone('utc', now())
            WHERE NOT EXISTS (
                SELECT 1 FROM public.falhas x
                WHERE x.projeto_id = p.id
                  AND x.issue_key = 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-006'
            );
        END IF;

        -- Ensure impact KPI has meaningful non-zero input (critical or blocking)
        SELECT EXISTS (
            SELECT 1
            FROM public.falhas f
            WHERE f.projeto_id = p.id
              AND (f.severidade = 'Crítico' OR COALESCE(f.bloqueante, FALSE))
        ) INTO v_has_critical_or_blocking;

        IF NOT v_has_critical_or_blocking THEN
            INSERT INTO public.falhas
            (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
            SELECT p.id, v_first_suite,
                   'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-007',
                   'Bug baseline critico', 'Registro minimo para KPI de impacto',
                   'Crítico', 'Alta', 'Novo', 'Core', 'Dev Backend', TRUE, 'UAT', FALSE, TRUE, timezone('utc', now())
            WHERE NOT EXISTS (
                SELECT 1 FROM public.falhas x
                WHERE x.projeto_id = p.id
                  AND x.issue_key = 'KPIAUTO-' || substring(replace(p.id::text, '-', '') from 1 for 8) || '-007'
            );
        END IF;

        RAISE NOTICE '[%] KPI data validation done.', p.nome_projeto;
    END LOOP;

    RAISE NOTICE '========================================';
    RAISE NOTICE 'KPI DATA VALIDATION FINISHED';
    RAISE NOTICE '========================================';
END $$;

-- Final audit summary by project (quick read)
SELECT
    p.nome_projeto AS projeto,
    COUNT(DISTINCT s.id) AS suites,
    COALESCE(SUM(s.total_cts), 0) AS total_cts,
    COUNT(DISTINCT pd.id) AS linhas_execucao,
    COALESCE(SUM(pd.planejado), 0) AS planejado,
    COALESCE(SUM(pd.executado), 0) AS executado,
    COUNT(DISTINCT f.id) AS bugs_total,
    COUNT(DISTINCT CASE WHEN f.status = 'Fechado' THEN f.id END) AS bugs_fechados,
    COUNT(DISTINCT CASE WHEN f.status = 'Reaberto' THEN f.id END) AS bugs_reabertos,
    COUNT(DISTINCT CASE WHEN f.status = 'Cancelado' THEN f.id END) AS bugs_cancelados,
    COUNT(DISTINCT CASE WHEN f.severidade = 'Crítico' OR f.bloqueante THEN f.id END) AS bugs_impacto
FROM public.projetos p
LEFT JOIN public.suites_testes s ON s.projeto_id = p.id
LEFT JOIN public.planejamento_diario pd ON pd.suite_id = s.id
LEFT JOIN public.falhas f ON f.projeto_id = p.id
GROUP BY p.id, p.nome_projeto
ORDER BY p.nome_projeto;
