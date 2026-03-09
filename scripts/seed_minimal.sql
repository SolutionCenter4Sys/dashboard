-- =====================================================================
-- SEED MÍNIMO — 2 clientes, projetos curtos (~3-4 semanas)
-- Execute no Supabase: Dashboard > SQL Editor > New Query
-- =====================================================================
-- ATENÇÃO: Este script APAGA todos os dados existentes nas tabelas
-- de projeto antes de inserir os novos.
-- =====================================================================

-- ── 1. LIMPEZA ────────────────────────────────────────────────────────
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas          CASCADE;
TRUNCATE TABLE public.suites_testes   CASCADE;
TRUNCATE TABLE public.projetos        CASCADE;
TRUNCATE TABLE public.clientes        CASCADE;

-- ── 2. CLIENTES ───────────────────────────────────────────────────────

INSERT INTO public.clientes (id, nome, cnpj) VALUES
  ('aaaaaaaa-0001-0001-0001-000000000001', 'Foursys Interno',     '12345678000100'),
  ('aaaaaaaa-0002-0002-0002-000000000002', 'Cliente Demo Ltda',   '98765432000199');

-- ── 3. PROJETOS ───────────────────────────────────────────────────────
-- Projetos curtos: ~3 a 4 semanas, período em março/2026

INSERT INTO public.projetos (id, cliente_id, nome_projeto, fase, data_inicio, data_fim, uat_aprovado, qtd_replanejamento) VALUES
  -- Foursys Interno
  ('bbbbbbbb-0001-0001-0001-000000000001',
   'aaaaaaaa-0001-0001-0001-000000000001',
   'Portal QA Interno', 'Execução',
   '2026-03-03', '2026-03-28', FALSE, 0),

  ('bbbbbbbb-0002-0002-0002-000000000002',
   'aaaaaaaa-0001-0001-0001-000000000001',
   'Automação de Testes', 'Planejamento',
   '2026-03-10', '2026-04-04', FALSE, 0),

  -- Cliente Demo
  ('bbbbbbbb-0003-0003-0003-000000000003',
   'aaaaaaaa-0002-0002-0002-000000000002',
   'App Mobile v1', 'Execução',
   '2026-03-03', '2026-03-25', FALSE, 1);

-- ── 4. SUITES DE TESTES ───────────────────────────────────────────────

INSERT INTO public.suites_testes (id, projeto_id, nome, total_cts, data_inicio, data_fim, status) VALUES
  -- Portal QA Interno
  ('cccccccc-0001-0001-0001-000000000001',
   'bbbbbbbb-0001-0001-0001-000000000001',
   'Módulo de Login',       30, '2026-03-03', '2026-03-14', 'Em Progresso'),

  ('cccccccc-0002-0002-0002-000000000002',
   'bbbbbbbb-0001-0001-0001-000000000001',
   'Módulo de Relatórios',  25, '2026-03-17', '2026-03-28', 'Não Iniciado'),

  -- App Mobile v1
  ('cccccccc-0003-0003-0003-000000000003',
   'bbbbbbbb-0003-0003-0003-000000000003',
   'Smoke Tests',           20, '2026-03-03', '2026-03-10', 'Em Progresso'),

  ('cccccccc-0004-0004-0004-000000000004',
   'bbbbbbbb-0003-0003-0003-000000000003',
   'Regressão Completa',    40, '2026-03-11', '2026-03-25', 'Não Iniciado');

-- ── 5. PLANEJAMENTO DIÁRIO ────────────────────────────────────────────
-- Suite: Módulo de Login (30 CTs, 10 dias úteis de 3 CT/dia)

INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-03', 3, 3, 3, 0, 0, 0, 0, 0, 3, 0),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-04', 3, 3, 2, 1, 0, 0, 0, 0, 2, 1),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-05', 3, 3, 3, 0, 0, 0, 0, 0, 3, 0),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-06', 3, 2, 2, 0, 0, 0, 0, 0, 2, 0),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-07', 3, 3, 3, 0, 0, 0, 0, 0, 3, 0),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-10', 3, 3, 2, 0, 1, 0, 0, 0, 2, 1),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-11', 3, 3, 3, 0, 0, 0, 0, 0, 3, 0),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-12', 3, 3, 3, 0, 0, 0, 0, 0, 3, 0),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-13', 3, 3, 2, 1, 0, 0, 0, 0, 2, 1),
  ('cccccccc-0001-0001-0001-000000000001', '2026-03-14', 3, 3, 3, 0, 0, 0, 0, 0, 3, 0);

-- Suite: Smoke Tests (20 CTs, 6 dias úteis)
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('cccccccc-0003-0003-0003-000000000003', '2026-03-03', 4, 4, 4, 0, 0, 0, 0, 0, 4, 0),
  ('cccccccc-0003-0003-0003-000000000003', '2026-03-04', 4, 4, 3, 1, 0, 0, 0, 0, 3, 1),
  ('cccccccc-0003-0003-0003-000000000003', '2026-03-05', 4, 3, 3, 0, 0, 0, 0, 0, 3, 0),
  ('cccccccc-0003-0003-0003-000000000003', '2026-03-06', 4, 4, 4, 0, 0, 0, 0, 0, 4, 0),
  ('cccccccc-0003-0003-0003-000000000003', '2026-03-07', 4, 4, 3, 0, 1, 0, 0, 0, 3, 1);

-- ── 6. BUGS (falhas) ──────────────────────────────────────────────────

INSERT INTO public.falhas
  (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status,
   categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
VALUES
  -- Portal QA Interno
  ('bbbbbbbb-0001-0001-0001-000000000001',
   'cccccccc-0001-0001-0001-000000000001',
   'BUG-001', 'Login falha com senha contendo caracteres especiais',
   'Ao usar @, # ou ! na senha, o login retorna erro 500.',
   'Crítico', 'Alta', 'Em Correção',
   'Autenticação', 'leticia.goncalves@foursys.com.br',
   TRUE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '5 days'),

  ('bbbbbbbb-0001-0001-0001-000000000001',
   'cccccccc-0001-0001-0001-000000000001',
   'BUG-002', 'Sessão não expira após 30 minutos de inatividade',
   'O token deveria expirar mas o usuário permanece logado.',
   'Alto', 'Alta', 'Novo',
   'Autenticação', 'leticia.goncalves@foursys.com.br',
   FALSE, 'Homologação', TRUE, FALSE,
   NOW() - INTERVAL '3 days'),

  ('bbbbbbbb-0001-0001-0001-000000000001',
   'cccccccc-0001-0001-0001-000000000001',
   'BUG-003', 'Filtro de data ignora fuso horário do usuário',
   'Datas exibidas com 3h de diferença em relação ao fuso local.',
   'Médio', 'Média', 'Re-teste',
   'UI', 'leticia.goncalves@foursys.com.br',
   FALSE, 'UAT', TRUE, TRUE,
   NOW() - INTERVAL '2 days'),

  -- App Mobile v1
  ('bbbbbbbb-0003-0003-0003-000000000003',
   'cccccccc-0003-0003-0003-000000000003',
   'BUG-004', 'App trava ao abrir notificações no iOS 17',
   'Crash imediato ao tocar no ícone de notificações.',
   'Crítico', 'Alta', 'Em Correção',
   'Mobile', 'leticia.goncalves@foursys.com.br',
   TRUE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '4 days'),

  ('bbbbbbbb-0003-0003-0003-000000000003',
   'cccccccc-0003-0003-0003-000000000003',
   'BUG-005', 'Layout quebrado em telas menores que 375px',
   'Elementos se sobrepõem em telas pequenas.',
   'Baixo', 'Baixa', 'Novo',
   'UI', 'leticia.goncalves@foursys.com.br',
   FALSE, 'Homologação', FALSE, FALSE,
   NOW() - INTERVAL '1 day');

-- ── 7. VERIFICAÇÃO FINAL ──────────────────────────────────────────────

SELECT 'clientes'           AS tabela, COUNT(*) AS total FROM public.clientes
UNION ALL
SELECT 'projetos',          COUNT(*) FROM public.projetos
UNION ALL
SELECT 'suites_testes',     COUNT(*) FROM public.suites_testes
UNION ALL
SELECT 'planejamento_diario', COUNT(*) FROM public.planejamento_diario
UNION ALL
SELECT 'falhas',            COUNT(*) FROM public.falhas;
