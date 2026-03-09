-- =====================================================
-- SCRIPT DE ALIMENTAO DE DADOS REALISTAS
-- Período: 01/01/2026 a 13/02/2026 (45 dias úteis)
-- Objetivo: Popular todos os KPIs do Dashboard
-- =====================================================

-- =====================================================
-- IMPORTANTE: LIMPEZA DE DADOS EXISTENTES
-- =====================================================
-- Execute este bloco para limpar dados antigos que possam
-- estar violando constraints

-- 1. Deletar apenas registros inválidos de planejamento_diario
DELETE FROM public.planejamento_diario
WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado);

-- 2. OPO: Limpar TODOS os dados para começar do zero
-- DESCOMENTE SE QUISER FAZER UMA LIMPEZA COMPLETA:
/*
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas CASCADE;
TRUNCATE TABLE public.suites_testes CASCADE;
TRUNCATE TABLE public.projetos CASCADE;
TRUNCATE TABLE public.clientes CASCADE;
*/

-- Verificar limpeza
DO $$
DECLARE
    invalid_count INT;
BEGIN
    SELECT COUNT(*) INTO invalid_count
    FROM public.planejamento_diario
    WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado);
    
    IF invalid_count > 0 THEN
        RAISE EXCEPTION ' ERRO: Ainda existem % registros inválidos. Execute o script cleanup_and_diagnose.sql primeiro!', invalid_count;
    ELSE
        RAISE NOTICE ' Banco de dados limpo e pronto para receber novos dados!';
    END IF;
END $$;

-- =====================================================
-- 1. CLIENTES
-- =====================================================

INSERT INTO public.clientes (id, nome, cnpj, created_at) VALUES
('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', 'Banco Santander', '90400888000142', '2025-12-01 10:00:00+00'),
('b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e', 'Sompo Seguros', '21990001000198', '2025-12-01 11:00:00+00'),
('c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f', 'Magazine Luiza', '47960950000121', '2025-12-10 09:00:00+00'),
('d4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f8a', 'Ambev S.A.', '07526557000162', '2025-12-15 14:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 2. PROJETOS
-- =====================================================

INSERT INTO public.projetos (id, cliente_id, nome_projeto, fase, data_inicio, data_fim, uat_aprovado, qtd_replanejamento, created_at) VALUES
-- Projeto Santander (Em Execução - Alta atividade)
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', 'Portal Digital Banking', 'Execução', '2026-01-02', '2026-03-31', FALSE, 2, '2025-12-20 10:00:00+00'),

-- Projeto Sompo (Execução - Média atividade)
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e', 'Sistema de Cotação de Seguros', 'Execução', '2026-01-08', '2026-04-15', FALSE, 1, '2025-12-28 11:00:00+00'),

-- Projeto Magazine Luiza (Quase concluído)
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f', 'App Mobile E-commerce', 'Execução', '2025-12-15', '2026-02-28', TRUE, 0, '2025-12-15 09:00:00+00'),

-- Projeto Ambev (Início)
('b8c9d0e1-f2a3-4b4c-5d6e-7f8a9b0c1d2e', 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f8a', 'Sistema de Gestão de Frotas', 'Planejamento', '2026-02-10', '2026-05-30', FALSE, 0, '2026-01-15 14:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 3. SUITES DE TESTES
-- =====================================================

-- PROJETO SANTANDER (10 suites - alta complexidade)
INSERT INTO public.suites_testes (id, projeto_id, nome, total_cts, status, data_inicio, data_fim, created_at) VALUES
('c9d0e1f2-a3b4-4c5d-6e7f-8a9b0c1d2e3f', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Autenticação e Login', 150, 'Fechado', '2026-01-02', '2026-01-15', '2026-01-02 08:00:00+00'),
('d0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Abertura de Conta Digital', 200, 'Fechado', '2026-01-08', '2026-01-25', '2026-01-08 08:00:00+00'),
('e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Transferências e PIX', 180, 'Em Progresso', '2026-01-15', '2026-02-10', '2026-01-15 08:00:00+00'),
('f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Pagamentos de Contas', 120, 'Em Progresso', '2026-01-20', '2026-02-15', '2026-01-20 08:00:00+00'),
('a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Investimentos', 250, 'Em Progresso', '2026-01-25', '2026-02-20', '2026-01-25 08:00:00+00'),
('b4c5d6e7-f8a9-4b0c-1d2e-3f4a5b6c7d8e', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Cartões de Crédito', 160, 'Não Iniciado', '2026-02-05', '2026-02-25', '2026-02-05 08:00:00+00'),
('c5d6e7f8-a9b0-4c1d-2e3f-4a5b6c7d8e9f', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Empréstimos Pessoais', 140, 'Não Iniciado', '2026-02-10', '2026-03-05', '2026-02-10 08:00:00+00'),
('d6e7f8a9-b0c1-4d2e-3f4a-5b6c7d8e9f0a', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Seguros', 100, 'Não Iniciado', '2026-02-15', NULL, '2026-02-15 08:00:00+00'),
('e7f8a9b0-c1d2-4e3f-4a5b-6c7d8e9f0a1b', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Notificações Push', 80, 'Não Iniciado', NULL, NULL, '2026-02-01 08:00:00+00'),
('f8a9b0c1-d2e3-4f4a-5b6c-7d8e9f0a1b2c', 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'Relatórios e Extratos', 130, 'Não Iniciado', NULL, NULL, '2026-02-01 08:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- PROJETO SOMPO (8 suites - média complexidade)
INSERT INTO public.suites_testes (id, projeto_id, nome, total_cts, status, data_inicio, data_fim, created_at) VALUES
('a9b0c1d2-e3f4-4a5b-6c7d-8e9f0a1b2c3d', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Cadastro de Clientes', 100, 'Fechado', '2026-01-08', '2026-01-20', '2026-01-08 08:00:00+00'),
('b0c1d2e3-f4a5-4b6c-7d8e-9f0a1b2c3d4e', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Simulação de Seguros', 150, 'Fechado', '2026-01-15', '2026-01-30', '2026-01-15 08:00:00+00'),
('c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Cotação Online', 120, 'Em Progresso', '2026-01-22', '2026-02-12', '2026-01-22 08:00:00+00'),
('d2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Emissão de Apólices', 180, 'Em Progresso', '2026-01-28', '2026-02-18', '2026-01-28 08:00:00+00'),
('e3f4a5b6-c7d8-4e9f-0a1b-2c3d4e5f6a7b', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Sinistros', 200, 'Não Iniciado', '2026-02-05', NULL, '2026-02-05 08:00:00+00'),
('f4a5b6c7-d8e9-4f0a-1b2c-3d4e5f6a7b8c', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Renovação de Seguros', 90, 'Não Iniciado', '2026-02-10', NULL, '2026-02-10 08:00:00+00'),
('a5b6c7d8-e9f0-4a1b-2c3d-4e5f6a7b8c9d', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Portal do Segurado', 110, 'Não Iniciado', NULL, NULL, '2026-02-01 08:00:00+00'),
('b6c7d8e9-f0a1-4b2c-3d4e-5f6a7b8c9d0e', 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'Integração com Corretoras', 140, 'Não Iniciado', NULL, NULL, '2026-02-01 08:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- PROJETO MAGAZINE LUIZA (6 suites - quase concluído)
INSERT INTO public.suites_testes (id, projeto_id, nome, total_cts, status, data_inicio, data_fim, created_at) VALUES
('11a1b1c1-d1e1-4111-a111-111111111111', 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'Cadastro e Login', 80, 'Fechado', '2025-12-16', '2025-12-28', '2025-12-16 08:00:00+00'),
('22b2c2d2-e2f2-4222-b222-222222222222', 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'Catálogo de Produtos', 120, 'Fechado', '2026-01-02', '2026-01-18', '2026-01-02 08:00:00+00'),
('33c3d3e3-f3a3-4333-c333-333333333333', 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'Carrinho de Compras', 100, 'Fechado', '2026-01-10', '2026-01-25', '2026-01-10 08:00:00+00'),
('44d4e4f4-a4b4-4444-d444-444444444444', 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'Checkout e Pagamento', 150, 'Fechado', '2026-01-18', '2026-02-05', '2026-01-18 08:00:00+00'),
('55e5f5a5-b5c5-4555-e555-555555555555', 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'Rastreamento de Pedidos', 90, 'Em Progresso', '2026-01-28', '2026-02-15', '2026-01-28 08:00:00+00'),
('66f6a6b6-c6d6-4666-f666-666666666666', 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', 'Avaliações e Reviews', 70, 'Em Progresso', '2026-02-03', '2026-02-20', '2026-02-03 08:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- PROJETO AMBEV (4 suites - início)
INSERT INTO public.suites_testes (id, projeto_id, nome, total_cts, status, data_inicio, data_fim, created_at) VALUES
('77a7b7c7-d7e7-4777-a777-777777777777', 'b8c9d0e1-f2a3-4b4c-5d6e-7f8a9b0c1d2e', 'Cadastro de Veículos', 60, 'Não Iniciado', NULL, NULL, '2026-02-10 08:00:00+00'),
('88b8c8d8-e8f8-4888-b888-888888888888', 'b8c9d0e1-f2a3-4b4c-5d6e-7f8a9b0c1d2e', 'Rastreamento GPS', 80, 'Não Iniciado', NULL, NULL, '2026-02-10 08:00:00+00'),
('99c9d9e9-f9a9-4999-c999-999999999999', 'b8c9d0e1-f2a3-4b4c-5d6e-7f8a9b0c1d2e', 'Manutenção Preventiva', 100, 'Não Iniciado', NULL, NULL, '2026-02-10 08:00:00+00'),
('00d0e0f0-a0b0-4000-d000-000000000000', 'b8c9d0e1-f2a3-4b4c-5d6e-7f8a9b0c1d2e', 'Relatórios de Consumo', 70, 'Não Iniciado', NULL, NULL, '2026-02-10 08:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- 4. PLANEJAMENTO DIÁRIO - EXECUES REALISTAS
-- =====================================================

-- Função auxiliar para gerar datas úteis (Segunda a Sexta)
-- Vamos inserir dados manualmente para controle total

-- SANTANDER - Suite 1: Autenticação (Concluída - 02/01 a 15/01)
DO $$
DECLARE
    suite_id UUID := 'c9d0e1f2-a3b4-4c5d-6e7f-8a9b0c1d2e3f';
    exec_date DATE;
    day_count INT := 0;
    total_planned INT := 150;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    -- 10 dias úteis (02/01 a 15/01)
    FOR day_count IN 1..10 LOOP
        exec_date := '2026-01-02'::DATE + (day_count - 1);
        
        -- Pular fins de semana
        CONTINUE WHEN EXTRACT(DOW FROM exec_date) IN (0, 6);
        
        -- Distribuição realística
        executed := 15 + floor(random() * 3)::INT; -- 15-17 por dia
        passed := floor(executed * (0.85 + random() * 0.1))::INT; -- 85-95% passa
        failed := floor(executed * (0.03 + random() * 0.04))::INT; -- 3-7% falha
        blocked := floor(executed * (0.01 + random() * 0.02))::INT; -- 1-3% bloqueado
        
        -- Garantir que a soma seja exata (resto vai para NA)
        na_value := executed - passed - failed - blocked;
        
        -- Se na_value for negativo (por arredondamento), ajustar
        IF na_value < 0 THEN
            passed := passed + na_value;
            na_value := 0;
        END IF;
        
        INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
        VALUES (
            suite_id,
            exec_date,
            15,
            executed,
            passed,
            failed,
            blocked,
            na_value,
            0, 0, 0, 0
        );
    END LOOP;
END $$;

-- SANTANDER - Suite 2: Abertura de Conta (Concluída - 08/01 a 25/01)
DO $$
DECLARE
    suite_id UUID := 'd0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a';
    exec_date DATE;
    day_count INT := 0;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    -- 13 dias úteis
    FOR day_count IN 1..18 LOOP
        exec_date := '2026-01-08'::DATE + (day_count - 1);
        CONTINUE WHEN EXTRACT(DOW FROM exec_date) IN (0, 6);
        
        executed := 15 + floor(random() * 4)::INT;
        passed := floor(executed * 0.88)::INT;
        failed := floor(executed * 0.05)::INT;
        blocked := floor(executed * 0.02)::INT;
        na_value := executed - passed - failed - blocked;
        
        IF na_value < 0 THEN
            passed := passed + na_value;
            na_value := 0;
        END IF;
        
        INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
        VALUES (
            suite_id,
            exec_date,
            16,
            executed,
            passed,
            failed,
            blocked,
            na_value,
            0, 0, 0, 0
        );
    END LOOP;
END $$;

-- SANTANDER - Suite 3: Transferências e PIX (Em andamento - 15/01 a 13/02)
DO $$
DECLARE
    suite_id UUID := 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-15'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 12 + floor(random() * 4)::INT;
            passed := floor(executed * 0.80)::INT; -- Mais bugs nesta suite
            failed := floor(executed * 0.10)::INT;
            blocked := floor(executed * 0.03)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                15,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- SANTANDER - Suite 4: Pagamentos (Em andamento - 20/01 a 13/02)
DO $$
DECLARE
    suite_id UUID := 'f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-20'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 8 + floor(random() * 4)::INT;
            passed := floor(executed * 0.85)::INT;
            failed := floor(executed * 0.08)::INT;
            blocked := floor(executed * 0.02)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                10,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- SANTANDER - Suite 5: Investimentos (Em andamento - 25/01 a 13/02)
DO $$
DECLARE
    suite_id UUID := 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-25'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 14 + floor(random() * 5)::INT;
            passed := floor(executed * 0.82)::INT;
            failed := floor(executed * 0.10)::INT;
            blocked := floor(executed * 0.03)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                18,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- SOMPO - Suite 1: Cadastro (Concluída - 08/01 a 20/01)
DO $$
DECLARE
    suite_id UUID := 'a9b0c1d2-e3f4-4a5b-6c7d-8e9f0a1b2c3d';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-08'::DATE;
    WHILE exec_date <= '2026-01-20'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 11 + floor(random() * 3)::INT;
            passed := floor(executed * 0.92)::INT;
            failed := floor(executed * 0.04)::INT;
            blocked := floor(executed * 0.01)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                12,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- SOMPO - Suite 2: Simulação (Concluída - 15/01 a 30/01)
DO $$
DECLARE
    suite_id UUID := 'b0c1d2e3-f4a5-4b6c-7d8e-9f0a1b2c3d4e';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-15'::DATE;
    WHILE exec_date <= '2026-01-30'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 13 + floor(random() * 3)::INT;
            passed := floor(executed * 0.90)::INT;
            failed := floor(executed * 0.05)::INT;
            blocked := floor(executed * 0.02)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                14,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- SOMPO - Suite 3: Cotação (Em andamento - 22/01 a 13/02)
DO $$
DECLARE
    suite_id UUID := 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-22'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 8 + floor(random() * 4)::INT;
            passed := floor(executed * 0.87)::INT;
            failed := floor(executed * 0.07)::INT;
            blocked := floor(executed * 0.02)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                10,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- SOMPO - Suite 4: Emissão (Em andamento - 28/01 a 13/02)
DO $$
DECLARE
    suite_id UUID := 'd2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a';
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    exec_date := '2026-01-28'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 12 + floor(random() * 5)::INT;
            passed := floor(executed * 0.84)::INT;
            failed := floor(executed * 0.09)::INT;
            blocked := floor(executed * 0.03)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                suite_id,
                exec_date,
                15,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- MAGAZINE LUIZA - Todas as suites concluídas ou em andamento
-- Suite 1 a 4 já concluídas (Dez/Jan)
-- Suite 5 e 6 em andamento (Fev)

DO $$
DECLARE
    exec_date DATE;
    executed INT;
    passed INT;
    failed INT;
    blocked INT;
    na_value INT;
BEGIN
    -- Suite 5: Rastreamento (28/01 a 13/02)
    exec_date := '2026-01-28'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 7 + floor(random() * 3)::INT;
            passed := floor(executed * 0.93)::INT;
            failed := floor(executed * 0.03)::INT;
            blocked := floor(executed * 0.01)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                '55e5f5a5-b5c5-4555-e555-555555555555',
                exec_date,
                8,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
    
    -- Suite 6: Reviews (03/02 a 13/02)
    exec_date := '2026-02-03'::DATE;
    WHILE exec_date <= '2026-02-13'::DATE LOOP
        IF EXTRACT(DOW FROM exec_date) NOT IN (0, 6) THEN
            executed := 8 + floor(random() * 4)::INT;
            passed := floor(executed * 0.91)::INT;
            failed := floor(executed * 0.04)::INT;
            blocked := floor(executed * 0.02)::INT;
            na_value := executed - passed - failed - blocked;
            
            IF na_value < 0 THEN
                passed := passed + na_value;
                na_value := 0;
            END IF;
            
            INSERT INTO public.planejamento_diario (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
            VALUES (
                '66f6a6b6-c6d6-4666-f666-666666666666',
                exec_date,
                10,
                executed,
                passed,
                failed,
                blocked,
                na_value,
                0, 0, 0, 0
            );
        END IF;
        exec_date := exec_date + 1;
    END LOOP;
END $$;

-- =====================================================
-- 5. BUGS/FALHAS - DISTRIBUÍDOS AO LONGO DO TEMPO
-- =====================================================

-- SANTANDER - Bugs críticos e variados
INSERT INTO public.falhas (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, evidencia_url, bloqueante, ambiente, status_completude, enviado_para_dev, enviado_em, created_at, resolved_at) VALUES
-- Suite 1
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'c9d0e1f2-a3b4-4c5d-6e7f-8a9b0c1d2e3f', 'SANT-001', 'Erro ao validar senha com caracteres especiais', 'Sistema não aceita senhas com @, #, $ no login', 'Crítico', 'Alta', 'Fechado', 'Autenticação', 'Dev Backend', 'https://evidence.com/001', TRUE, 'UAT', TRUE, TRUE, '2026-01-05 10:30:00+00', '2026-01-04 14:20:00+00', '2026-01-08 16:45:00+00'),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'c9d0e1f2-a3b4-4c5d-6e7f-8a9b0c1d2e3f', 'SANT-002', 'Timeout na autenticação biométrica', 'App trava ao tentar usar digital', 'Alto', 'Alta', 'Fechado', 'Biometria', 'Dev Mobile', NULL, FALSE, 'Homologação', TRUE, TRUE, '2026-01-06 11:00:00+00', '2026-01-05 09:15:00+00', '2026-01-10 14:20:00+00'),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'c9d0e1f2-a3b4-4c5d-6e7f-8a9b0c1d2e3f', 'SANT-003', 'Mensagem de erro genérica no login', 'Não especifica se é usuário ou senha incorreta', 'Médio', 'Média', 'Fechado', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-07 15:30:00+00', '2026-01-07 10:00:00+00', '2026-01-12 11:00:00+00'),

-- Suite 2
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'd0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a', 'SANT-004', 'CPF duplicado não é validado', 'Permite criar duas contas com mesmo CPF', 'Crítico', 'Alta', 'Fechado', 'Validação', 'Dev Backend', 'https://evidence.com/004', TRUE, 'UAT', TRUE, TRUE, '2026-01-12 09:00:00+00', '2026-01-10 13:40:00+00', '2026-01-15 17:30:00+00'),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'd0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a', 'SANT-005', 'Erro ao enviar email de verificação', 'Email não chega após cadastro', 'Alto', 'Alta', 'Fechado', 'Integração', 'Dev Backend', NULL, TRUE, 'UAT', TRUE, TRUE, '2026-01-13 14:20:00+00', '2026-01-11 16:50:00+00', '2026-01-18 10:15:00+00'),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'd0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a', 'SANT-006', 'Layout quebrado no campo de endereço', 'Campos sobrepostos em telas pequenas', 'Médio', 'Média', 'Fechado', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'Homologação', TRUE, TRUE, '2026-01-14 10:30:00+00', '2026-01-14 11:20:00+00', '2026-01-20 09:00:00+00'),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'd0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a', 'SANT-007', 'CEP inválido aceito no cadastro', 'Sistema aceita CEP com formato incorreto', 'Alto', 'Alta', 'Fechado', 'Validação', 'Dev Frontend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-16 15:00:00+00', '2026-01-15 14:10:00+00', '2026-01-22 16:00:00+00'),

-- Suite 3 (Em andamento - bugs abertos e fechados)
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-008', 'PIX não processa valores acima de R$ 5.000', 'Erro ao tentar transferir valores altos', 'Crítico', 'Alta', 'Em Correção', 'PIX', 'Dev Backend', 'https://evidence.com/008', TRUE, 'UAT', TRUE, TRUE, '2026-01-20 10:00:00+00', '2026-01-18 11:30:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-009', 'Chave PIX email não é validada', 'Aceita emails em formato incorreto', 'Alto', 'Alta', 'Em Correção', 'Validação', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-22 14:30:00+00', '2026-01-21 09:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-010', 'TED demora mais de 2 minutos', 'Performance ruim em transferências TED', 'Médio', 'Média', 'Novo', 'Performance', 'Dev Backend', NULL, FALSE, 'Homologação', TRUE, FALSE, NULL, '2026-01-25 16:45:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-011', 'Falha ao consultar extrato da conta', 'API retorna 500 ao buscar últimas transações', 'Alto', 'Alta', 'Re-teste', 'API', 'Dev Backend', 'https://evidence.com/011', TRUE, 'UAT', TRUE, TRUE, '2026-01-28 09:15:00+00', '2026-01-26 10:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-012', 'Comprovante de transferência sem logo', 'PDF gerado sem logo do banco', 'Baixo', 'Baixa', 'Novo', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'UAT', TRUE, FALSE, NULL, '2026-02-03 11:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-013', 'Transferência agendada não executa', 'Agendamento não é processado na data correta', 'Crítico', 'Alta', 'Novo', 'Scheduler', 'Dev Backend', 'https://evidence.com/013', TRUE, 'UAT', TRUE, FALSE, NULL, '2026-02-07 08:30:00+00', NULL),

-- Suite 4 (Em andamento)
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c', 'SANT-014', 'Boleto não gera código de barras', 'Código de barras vazio no PDF', 'Alto', 'Alta', 'Em Correção', 'Boleto', 'Dev Backend', 'https://evidence.com/014', TRUE, 'UAT', TRUE, TRUE, '2026-01-25 10:00:00+00', '2026-01-23 14:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c', 'SANT-015', 'Pagamento duplicado ao clicar 2x', 'Falta debounce no botão de pagar', 'Crítico', 'Alta', 'Novo', 'Pagamento', 'Dev Frontend', NULL, TRUE, 'Homologação', TRUE, TRUE, '2026-02-02 15:30:00+00', '2026-01-30 11:20:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c', 'SANT-016', 'Histórico de pagamentos vazio', 'Lista não carrega após 10 transações', 'Médio', 'Média', 'Novo', 'Performance', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, FALSE, NULL, '2026-02-05 09:00:00+00', NULL),

-- Suite 5 (Em andamento - muitos bugs)
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d', 'SANT-017', 'Saldo em investimentos incorreto', 'Valor exibido não bate com real', 'Crítico', 'Alta', 'Em Correção', 'Cálculo', 'Dev Backend', 'https://evidence.com/017', TRUE, 'UAT', TRUE, TRUE, '2026-02-01 10:30:00+00', '2026-01-28 13:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d', 'SANT-018', 'Rentabilidade não atualiza em tempo real', 'Dados desatualizados por horas', 'Alto', 'Alta', 'Novo', 'Integração', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-02-03 14:15:00+00', '2026-02-02 16:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d', 'SANT-019', 'Erro ao resgatar CDB', 'Timeout na operação de resgate', 'Crítico', 'Alta', 'Novo', 'Investimento', 'Dev Backend', 'https://evidence.com/019', TRUE, 'UAT', TRUE, FALSE, NULL, '2026-02-06 09:45:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d', 'SANT-020', 'Gráfico de rentabilidade quebrado', 'Não exibe últimos 12 meses', 'Médio', 'Média', 'Novo', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'Homologação', TRUE, FALSE, NULL, '2026-02-10 11:00:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d', 'SANT-021', 'Aplicação em fundos sem confirmação', 'Não pede confirmação antes de aplicar', 'Alto', 'Alta', 'Novo', 'UX/Segurança', 'Dev Frontend', NULL, FALSE, 'UAT', TRUE, FALSE, NULL, '2026-02-12 15:20:00+00', NULL);

-- SOMPO - Bugs moderados
INSERT INTO public.falhas (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, evidencia_url, bloqueante, ambiente, status_completude, enviado_para_dev, enviado_em, created_at, resolved_at) VALUES
-- Suite 1
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'a9b0c1d2-e3f4-4a5b-6c7d-8e9f0a1b2c3d', 'SOMP-001', 'CPF não é validado no cadastro', 'Aceita CPF com dígitos incorretos', 'Alto', 'Alta', 'Fechado', 'Validação', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-12 10:00:00+00', '2026-01-10 14:00:00+00', '2026-01-16 15:00:00+00'),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'a9b0c1d2-e3f4-4a5b-6c7d-8e9f0a1b2c3d', 'SOMP-002', 'Campo telefone aceita letras', 'Validação de telefone não funciona', 'Médio', 'Média', 'Fechado', 'Validação', 'Dev Frontend', NULL, FALSE, 'Homologação', TRUE, TRUE, '2026-01-15 11:30:00+00', '2026-01-14 09:20:00+00', '2026-01-18 10:00:00+00'),

-- Suite 2
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'b0c1d2e3-f4a5-4b6c-7d8e-9f0a1b2c3d4e', 'SOMP-003', 'Simulação retorna valor incorreto', 'Prêmio calculado com erro', 'Crítico', 'Alta', 'Fechado', 'Cálculo', 'Dev Backend', 'https://evidence.com/somp003', TRUE, 'UAT', TRUE, TRUE, '2026-01-20 09:00:00+00', '2026-01-18 13:00:00+00', '2026-01-25 16:00:00+00'),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'b0c1d2e3-f4a5-4b6c-7d8e-9f0a1b2c3d4e', 'SOMP-004', 'Cobertura não exibida corretamente', 'Valores de cobertura truncados', 'Médio', 'Média', 'Fechado', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-22 14:30:00+00', '2026-01-21 10:00:00+00', '2026-01-28 11:00:00+00'),

-- Suite 3 (Em andamento)
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'SOMP-005', 'Cotação não é salva automaticamente', 'Usuário perde dados ao sair', 'Alto', 'Alta', 'Em Correção', 'Funcionalidade', 'Dev Frontend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-28 10:00:00+00', '2026-01-26 15:00:00+00', NULL),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'SOMP-006', 'Desconto não aplicado na cotação', 'Cupom de desconto não funciona', 'Alto', 'Alta', 'Novo', 'Cálculo', 'Dev Backend', 'https://evidence.com/somp006', FALSE, 'UAT', TRUE, TRUE, '2026-02-03 11:00:00+00', '2026-02-01 09:30:00+00', NULL),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'SOMP-007', 'PDF da cotação sem formatação', 'Documento gerado ilegível', 'Médio', 'Média', 'Novo', 'UX/UI', 'Dev Backend', NULL, FALSE, 'Homologação', TRUE, FALSE, NULL, '2026-02-08 14:00:00+00', NULL),

-- Suite 4 (Em andamento)
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'd2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a', 'SOMP-008', 'Apólice não é enviada por email', 'Integração com email quebrada', 'Crítico', 'Alta', 'Em Correção', 'Integração', 'Dev Backend', 'https://evidence.com/somp008', TRUE, 'UAT', TRUE, TRUE, '2026-02-05 09:00:00+00', '2026-02-03 10:00:00+00', NULL),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'd2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a', 'SOMP-009', 'Número da apólice duplicado', 'Sistema gera mesmo número para 2 apólices', 'Crítico', 'Alta', 'Novo', 'Backend', 'Dev Backend', 'https://evidence.com/somp009', TRUE, 'UAT', TRUE, FALSE, NULL, '2026-02-10 11:30:00+00', NULL),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'd2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a', 'SOMP-010', 'Dados do segurado incorretos na apólice', 'Nome vem com caracteres especiais', 'Alto', 'Alta', 'Novo', 'Formatação', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, FALSE, NULL, '2026-02-12 15:00:00+00', NULL);

-- MAGAZINE LUIZA - Poucos bugs (projeto quase concluído)
INSERT INTO public.falhas (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, evidencia_url, bloqueante, ambiente, status_completude, enviado_para_dev, enviado_em, created_at, resolved_at) VALUES
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', '33c3d3e3-f3a3-4333-c333-333333333333', 'MAGALU-001', 'Carrinho não salva após logout', 'Itens somem ao fazer logout', 'Alto', 'Alta', 'Fechado', 'Sessão', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-01-15 10:00:00+00', '2026-01-12 14:00:00+00', '2026-01-20 11:00:00+00'),
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', '44d4e4f4-a4b4-4444-d444-444444444444', 'MAGALU-002', 'Erro ao processar pagamento com 2 cartões', 'Checkout não aceita split de pagamento', 'Médio', 'Média', 'Fechado', 'Pagamento', 'Dev Backend', 'https://evidence.com/mag002', FALSE, 'UAT', TRUE, TRUE, '2026-01-28 11:00:00+00', '2026-01-25 15:00:00+00', '2026-02-03 10:00:00+00'),
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', '55e5f5a5-b5c5-4555-e555-555555555555', 'MAGALU-003', 'Rastreamento não atualiza', 'Status de entrega desatualizado', 'Médio', 'Média', 'Novo', 'Integração', 'Dev Backend', NULL, FALSE, 'UAT', TRUE, TRUE, '2026-02-08 09:00:00+00', '2026-02-05 11:00:00+00', NULL),
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', '66f6a6b6-c6d6-4666-f666-666666666666', 'MAGALU-004', 'Avaliação não é salva', 'Usuário não consegue avaliar produto', 'Baixo', 'Baixa', 'Novo', 'Funcionalidade', 'Dev Frontend', NULL, FALSE, 'Homologação', TRUE, FALSE, NULL, '2026-02-10 14:00:00+00', NULL);

-- Complemento para ampliar dados de KPI (status variados, categorias e frentes)
INSERT INTO public.falhas (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status, categoria, responsavel, evidencia_url, bloqueante, ambiente, status_completude, enviado_para_dev, enviado_em, created_at, resolved_at) VALUES
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b', 'SANT-022', 'Falha intermitente no QR Code PIX', 'Leitura do QR Code falha em parte das tentativas', 'Médio', 'Média', 'Re-teste', 'PIX', 'Dev Mobile', 'https://evidence.com/022', FALSE, 'UAT', FALSE, TRUE, '2026-02-11 10:40:00+00', '2026-02-09 09:10:00+00', NULL),
('e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b', 'f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c', 'SANT-023', 'Regressao no filtro de boletos', 'Filtro por vencimento parou apos release recente', 'Alto', 'Alta', 'Reaberto', 'Regressao', 'Dev Backend', 'https://evidence.com/023', TRUE, 'Homologacao', FALSE, TRUE, '2026-02-12 15:30:00+00', '2026-02-10 08:50:00+00', NULL),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'd2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a', 'SOMP-011', 'Divergencia de premio em cotacao', 'Variacao pequena sem impacto funcional', 'Baixo', 'Baixa', 'Cancelado', 'Calculo', 'Dev QA Automation', NULL, FALSE, 'UAT', FALSE, FALSE, NULL, '2026-02-11 13:20:00+00', NULL),
('f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c', 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', 'SOMP-012', 'Campo CEP sem mascara no mobile', 'Mascara nao aplicada em iOS', 'Médio', 'Média', 'Re-teste', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'Homologacao', FALSE, TRUE, '2026-02-12 09:10:00+00', '2026-02-10 10:20:00+00', NULL),
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', '55e5f5a5-b5c5-4555-e555-555555555555', 'MAGALU-005', 'Instabilidade no webhook de entrega', 'Eventos de entrega chegam duplicados', 'Alto', 'Alta', 'Reaberto', 'Integracao', 'Dev Backend', 'https://evidence.com/mag005', FALSE, 'UAT', FALSE, TRUE, '2026-02-12 17:10:00+00', '2026-02-11 14:00:00+00', NULL),
('a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d', '66f6a6b6-c6d6-4666-f666-666666666666', 'MAGALU-006', 'Comentario com emoji quebra layout', 'Comentario longo com emoji estoura card', 'Baixo', 'Baixa', 'Cancelado', 'UX/UI', 'Dev Frontend', NULL, FALSE, 'Homologacao', FALSE, FALSE, NULL, '2026-02-13 10:05:00+00', NULL);

-- =====================================================
-- 6. ÍNDICES E OTIMIZAES (Já existem no schema)
-- =====================================================

-- Verificar integridade dos dados
DO $$
DECLARE
    invalid_records INT;
BEGIN
    SELECT COUNT(*) INTO invalid_records
    FROM public.planejamento_diario
    WHERE executado != (passado + falha + bloqueado + na + cancelado + em_execucao + liberado + nao_liberado);
    
    IF invalid_records > 0 THEN
        RAISE NOTICE 'ATENO: % registros com integridade comprometida encontrados!', invalid_records;
    ELSE
        RAISE NOTICE 'Sucesso! Todos os registros estão íntegros.';
    END IF;
END $$;

-- =====================================================
-- RESUMO DOS DADOS INSERIDOS
-- =====================================================

-- Estatísticas finais
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'RESUMO DA CARGA DE DADOS';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Clientes: %', (SELECT COUNT(*) FROM public.clientes);
    RAISE NOTICE 'Projetos: %', (SELECT COUNT(*) FROM public.projetos);
    RAISE NOTICE 'Suites: %', (SELECT COUNT(*) FROM public.suites_testes);
    RAISE NOTICE 'Execuções diárias: %', (SELECT COUNT(*) FROM public.planejamento_diario);
    RAISE NOTICE 'Bugs registrados: %', (SELECT COUNT(*) FROM public.falhas);
    RAISE NOTICE '';
    RAISE NOTICE 'Bugs por Status:';
    RAISE NOTICE '  - Novo: %', (SELECT COUNT(*) FROM public.falhas WHERE status = 'Novo');
    RAISE NOTICE '  - Em Correção: %', (SELECT COUNT(*) FROM public.falhas WHERE status = 'Em Correção');
    RAISE NOTICE '  - Re-teste: %', (SELECT COUNT(*) FROM public.falhas WHERE status = 'Re-teste');
    RAISE NOTICE '  - Reaberto: %', (SELECT COUNT(*) FROM public.falhas WHERE status = 'Reaberto');
    RAISE NOTICE '  - Cancelado: %', (SELECT COUNT(*) FROM public.falhas WHERE status = 'Cancelado');
    RAISE NOTICE '  - Fechado: %', (SELECT COUNT(*) FROM public.falhas WHERE status = 'Fechado');
    RAISE NOTICE '';
    RAISE NOTICE 'Bugs por Severidade:';
    RAISE NOTICE '  - Crítico: %', (SELECT COUNT(*) FROM public.falhas WHERE severidade = 'Crítico');
    RAISE NOTICE '  - Alto: %', (SELECT COUNT(*) FROM public.falhas WHERE severidade = 'Alto');
    RAISE NOTICE '  - Médio: %', (SELECT COUNT(*) FROM public.falhas WHERE severidade = 'Médio');
    RAISE NOTICE '  - Baixo: %', (SELECT COUNT(*) FROM public.falhas WHERE severidade = 'Baixo');
    RAISE NOTICE '========================================';
END $$;


