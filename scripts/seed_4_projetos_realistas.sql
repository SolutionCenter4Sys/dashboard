-- =====================================================================
-- SEED REALÍSTICO — 4 clientes, 4 projetos com +2 meses de dados
-- Statuses: CRÍTICO | RISCO | EM PRAZO | CONCLUÍDO
-- Execute no Supabase: Dashboard > SQL Editor > New Query
-- ATENÇÃO: apaga todos os dados existentes antes de inserir os novos.
-- =====================================================================

-- ── 0. PRÉ-REQUISITOS: colunas adicionadas por migrations opcionais ──
-- (seguro executar múltiplas vezes — IF NOT EXISTS)
ALTER TABLE public.suites_testes
  ADD COLUMN IF NOT EXISTS status_publicacao text NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS publicado_em timestamptz,
  ADD COLUMN IF NOT EXISTS versao_planejamento int NOT NULL DEFAULT 1;

ALTER TABLE public.planejamento_diario
  ADD COLUMN IF NOT EXISTS em_execucao int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS liberado int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS nao_liberado int NOT NULL DEFAULT 0;

ALTER TABLE public.configuracao_time
  ADD COLUMN IF NOT EXISTS processar_capacidade smallint NOT NULL DEFAULT 1;

-- ── 1. LIMPEZA ────────────────────────────────────────────────────────
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas          CASCADE;
TRUNCATE TABLE public.suites_testes   CASCADE;
TRUNCATE TABLE public.projetos        CASCADE;
TRUNCATE TABLE public.clientes        CASCADE;

-- ── 2. CLIENTES ───────────────────────────────────────────────────────
INSERT INTO public.clientes (id, nome, cnpj) VALUES
  ('00000001-0001-0001-0001-000000000001', 'Banco Meridional S.A.',              '11222333000181'),
  ('00000002-0002-0002-0002-000000000002', 'VarejoMax Supermercados Ltda.',       '44555666000127'),
  ('00000003-0003-0003-0003-000000000003', 'TechNova Soluções Digitais',          '77888999000163'),
  ('00000004-0004-0004-0004-000000000004', 'Saúde Integrada S.A.',               '00111222000145');

-- ── 3. PROJETOS ───────────────────────────────────────────────────────
--  P1 → saúde ~32%  → STATUS: CRÍTICO
--  P2 → saúde ~79%  → STATUS: RISCO (Em Atenção)
--  P3 → saúde ~96%  → STATUS: EM PRAZO
--  P4 → realizado 100% → STATUS: CONCLUÍDO
INSERT INTO public.projetos
  (id, cliente_id, nome_projeto, fase, data_inicio, data_fim, uat_aprovado, qtd_replanejamento)
VALUES
  ('10000001-0001-0001-0001-000000000001',
   '00000001-0001-0001-0001-000000000001',
   'Plataforma PIX Corporativo', 'Execução',
   '2026-01-05', '2026-03-27', FALSE, 2),

  ('20000002-0002-0002-0002-000000000002',
   '00000002-0002-0002-0002-000000000002',
   'E-commerce v3.0 — Migração de Plataforma', 'Execução',
   '2026-01-12', '2026-03-20', FALSE, 1),

  ('30000003-0003-0003-0003-000000000003',
   '00000003-0003-0003-0003-000000000003',
   'API Gateway de Microserviços', 'Execução',
   '2026-02-02', '2026-04-10', FALSE, 0),

  ('40000004-0004-0004-0004-000000000004',
   '00000004-0004-0004-0004-000000000004',
   'Portal do Paciente Digital', 'Concluído',
   '2025-11-03', '2026-01-30', TRUE, 0);

-- ── 4. SUITES DE TESTES ───────────────────────────────────────────────

-- PROJETO 1 — Plataforma PIX Corporativo (4 suítes)
INSERT INTO public.suites_testes
  (id, projeto_id, nome, total_cts, data_inicio, data_fim, status, status_publicacao)
VALUES
  ('11000001-0001-0001-0001-000000000001',
   '10000001-0001-0001-0001-000000000001',
   'Autenticação Multi-Fator', 60, '2026-01-05', '2026-01-30', 'Concluído', 'published'),

  ('11000002-0001-0001-0001-000000000002',
   '10000001-0001-0001-0001-000000000001',
   'Transações PIX e TED', 80, '2026-02-02', '2026-02-27', 'Concluído', 'published'),

  ('11000003-0001-0001-0001-000000000003',
   '10000001-0001-0001-0001-000000000001',
   'Relatórios Regulatórios BACEN', 45, '2026-03-02', '2026-03-13', 'Concluído', 'published'),

  ('11000004-0001-0001-0001-000000000004',
   '10000001-0001-0001-0001-000000000001',
   'Integração Open Banking', 55, '2026-03-16', '2026-03-27', 'Em Progresso', 'published');

-- PROJETO 2 — E-commerce v3.0 (4 suítes)
INSERT INTO public.suites_testes
  (id, projeto_id, nome, total_cts, data_inicio, data_fim, status, status_publicacao)
VALUES
  ('21000001-0002-0002-0002-000000000001',
   '20000002-0002-0002-0002-000000000002',
   'Catálogo e Carrinho de Compras', 50, '2026-01-12', '2026-01-30', 'Concluído', 'published'),

  ('21000002-0002-0002-0002-000000000002',
   '20000002-0002-0002-0002-000000000002',
   'Checkout e Meios de Pagamento', 65, '2026-02-02', '2026-02-20', 'Concluído', 'published'),

  ('21000003-0002-0002-0002-000000000003',
   '20000002-0002-0002-0002-000000000002',
   'Gestão de Estoque e Logística', 40, '2026-02-23', '2026-03-13', 'Concluído', 'published'),

  ('21000004-0002-0002-0002-000000000004',
   '20000002-0002-0002-0002-000000000002',
   'Notificações e Marketing Push', 30, '2026-03-16', '2026-03-20', 'Em Progresso', 'published');

-- PROJETO 3 — API Gateway (3 suítes)
INSERT INTO public.suites_testes
  (id, projeto_id, nome, total_cts, data_inicio, data_fim, status, status_publicacao)
VALUES
  ('31000001-0003-0003-0003-000000000001',
   '30000003-0003-0003-0003-000000000003',
   'Endpoints REST e Contratos de API', 70, '2026-02-02', '2026-02-27', 'Concluído', 'published'),

  ('31000002-0003-0003-0003-000000000002',
   '30000003-0003-0003-0003-000000000003',
   'Autenticação OAuth2 e JWT', 40, '2026-03-02', '2026-03-20', 'Em Progresso', 'published'),

  ('31000003-0003-0003-0003-000000000003',
   '30000003-0003-0003-0003-000000000003',
   'Rate Limiting, Cache e Observabilidade', 35, '2026-03-23', '2026-04-10', 'Não Iniciado', 'published');

-- PROJETO 4 — Portal do Paciente Digital (4 suítes)
INSERT INTO public.suites_testes
  (id, projeto_id, nome, total_cts, data_inicio, data_fim, status, status_publicacao)
VALUES
  ('41000001-0004-0004-0004-000000000001',
   '40000004-0004-0004-0004-000000000004',
   'Agendamento Online', 55, '2025-11-03', '2025-11-28', 'Concluído', 'published'),

  ('41000002-0004-0004-0004-000000000002',
   '40000004-0004-0004-0004-000000000004',
   'Prontuário Eletrônico', 70, '2025-12-01', '2025-12-26', 'Concluído', 'published'),

  ('41000003-0004-0004-0004-000000000003',
   '40000004-0004-0004-0004-000000000004',
   'Telemedicina e Vídeo Consulta', 45, '2026-01-05', '2026-01-23', 'Concluído', 'published'),

  ('41000004-0004-0004-0004-000000000004',
   '40000004-0004-0004-0004-000000000004',
   'Integração com Planos de Saúde', 30, '2026-01-26', '2026-01-30', 'Concluído', 'published');

-- ── 5. PLANEJAMENTO DIÁRIO ────────────────────────────────────────────
-- Formato: (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
-- Projeto 1 → baixa saúde (~32%) → muitas falhas e bloqueios

-- ── Suite 11: Autenticação Multi-Fator (60 CTs, Jan 05–30) ─────────
-- pass=20, fail=33, block=8 → health=20/61=32.8% → CRÍTICO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('11000001-0001-0001-0001-000000000001','2026-01-05',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-06',3,3,0,2,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-07',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-08',3,3,1,1,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-09',3,3,0,2,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-12',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-13',3,3,2,1,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-14',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-15',3,3,0,2,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-16',3,3,1,1,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-19',3,3,2,1,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-20',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-21',3,3,0,2,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-22',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-23',3,3,2,1,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-26',3,3,0,2,1,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-27',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-28',3,3,2,1,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-29',3,3,1,2,0,0,0,0,0,0),
  ('11000001-0001-0001-0001-000000000001','2026-01-30',3,3,1,1,1,0,0,0,0,0);

-- ── Suite 12: Transações PIX e TED (80 CTs, Feb 02–27) ────────────
-- pass=26, fail=46, block=8 → health=26/80=32.5% → CRÍTICO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('11000002-0001-0001-0001-000000000002','2026-02-02',4,4,1,3,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-03',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-04',4,4,1,2,1,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-05',4,4,0,3,1,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-06',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-09',4,4,1,2,1,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-10',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-11',4,4,1,3,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-12',4,4,0,3,1,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-13',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-16',4,4,1,2,1,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-17',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-18',4,4,1,3,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-19',4,4,0,2,2,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-20',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-23',4,4,1,2,1,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-24',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-25',4,4,1,3,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-26',4,4,2,2,0,0,0,0,0,0),
  ('11000002-0001-0001-0001-000000000002','2026-02-27',4,4,1,3,0,0,0,0,0,0);

-- ── Suite 13: Relatórios Regulatórios BACEN (45 CTs, Mar 02–13) ───
-- pass=14, fail=26, block=5 → health=14/45=31.1% → CRÍTICO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('11000003-0001-0001-0001-000000000003','2026-03-02',5,5,2,3,0,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-03',5,5,1,3,1,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-04',4,4,2,2,0,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-05',4,4,1,2,1,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-06',5,5,0,4,1,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-09',4,4,2,2,0,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-10',5,5,1,3,1,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-11',4,4,2,2,0,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-12',5,5,1,3,1,0,0,0,0,0),
  ('11000003-0001-0001-0001-000000000003','2026-03-13',4,4,2,2,0,0,0,0,0,0);

-- ── Suite 14: Integração Open Banking (55 CTs, Mar 16–27 | Em Progresso)
-- Apenas dia 16/03 executado até o momento
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('11000004-0001-0001-0001-000000000004','2026-03-16',5,3,1,2,0,0,0,0,0,0),
  -- Dias futuros planejados (executado=0) — completa curva planejada até fim do projeto
  ('11000004-0001-0001-0001-000000000004','2026-03-17',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-18',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-19',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-20',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-23',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-24',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-25',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-26',5,0,0,0,0,0,0,0,0,0),
  ('11000004-0001-0001-0001-000000000004','2026-03-27',5,0,0,0,0,0,0,0,0,0);

-- ─────────────────────────────────────────────────────────────────────
-- Projeto 2 — VarejoMax → saúde ~80% → RISCO

-- ── Suite 21: Catálogo e Carrinho (50 CTs, Jan 12–30) ─────────────
-- pass=40, fail=9, block=1 → health=40/50=80% → RISCO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('21000001-0002-0002-0002-000000000001','2026-01-12',4,4,3,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-13',3,3,2,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-14',3,3,3,0,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-15',4,4,3,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-16',3,3,3,0,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-19',4,4,3,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-20',3,3,2,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-21',3,3,3,0,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-22',4,4,3,0,1,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-23',3,3,3,0,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-26',3,3,2,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-27',3,3,3,0,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-28',3,3,2,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-29',4,4,3,1,0,0,0,0,0,0),
  ('21000001-0002-0002-0002-000000000001','2026-01-30',3,3,2,1,0,0,0,0,0,0);

-- ── Suite 22: Checkout e Pagamentos (65 CTs, Feb 02–20) ──────────
-- pass=54, fail=10, block=1 → health=54/65=83.1% → RISCO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('21000002-0002-0002-0002-000000000002','2026-02-02',5,5,4,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-03',4,4,3,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-04',4,4,4,0,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-05',5,5,4,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-06',4,4,3,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-09',4,4,4,0,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-10',5,5,4,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-11',4,4,3,0,1,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-12',4,4,4,0,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-13',5,5,4,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-16',4,4,3,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-17',4,4,4,0,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-18',4,4,3,1,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-19',4,4,4,0,0,0,0,0,0,0),
  ('21000002-0002-0002-0002-000000000002','2026-02-20',5,5,3,2,0,0,0,0,0,0);

-- ── Suite 23: Gestão de Estoque e Logística (40 CTs, Feb 23–Mar 13) ─
-- pass=32, fail=6, block=1 → health=32/39=82.1% → RISCO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('21000003-0002-0002-0002-000000000003','2026-02-23',3,3,2,1,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-02-24',2,2,2,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-02-25',3,3,2,1,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-02-26',2,2,2,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-02-27',2,2,2,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-02',3,3,2,1,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-03',2,2,2,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-04',3,3,2,0,1,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-05',3,3,3,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-06',2,2,2,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-09',3,3,2,1,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-10',2,2,2,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-11',3,3,2,1,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-12',3,3,3,0,0,0,0,0,0,0),
  ('21000003-0002-0002-0002-000000000003','2026-03-13',3,3,2,1,0,0,0,0,0,0);

-- ── Suite 24: Notificações e Marketing Push (30 CTs, Mar 16–20 | Em Progresso)
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('21000004-0002-0002-0002-000000000004','2026-03-16',6,4,3,1,0,0,0,0,0,0),
  -- Dias futuros planejados
  ('21000004-0002-0002-0002-000000000004','2026-03-17',6,0,0,0,0,0,0,0,0,0),
  ('21000004-0002-0002-0002-000000000004','2026-03-18',6,0,0,0,0,0,0,0,0,0),
  ('21000004-0002-0002-0002-000000000004','2026-03-19',6,0,0,0,0,0,0,0,0,0),
  ('21000004-0002-0002-0002-000000000004','2026-03-20',6,0,0,0,0,0,0,0,0,0);

-- ─────────────────────────────────────────────────────────────────────
-- Projeto 3 — TechNova → saúde ~95% → EM PRAZO

-- ── Suite 31: Endpoints REST e Contratos (70 CTs, Feb 02–27) ───────
-- pass=66, fail=2, block=1 → health=66/69=95.7% → EM PRAZO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('31000001-0003-0003-0003-000000000001','2026-02-02',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-03',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-04',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-05',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-06',4,4,3,1,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-09',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-10',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-11',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-12',4,4,3,1,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-13',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-16',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-17',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-18',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-19',3,3,2,0,1,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-20',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-23',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-24',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-25',3,3,3,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-26',4,4,4,0,0,0,0,0,0,0),
  ('31000001-0003-0003-0003-000000000001','2026-02-27',3,3,3,0,0,0,0,0,0,0);

-- ── Suite 32: Autenticação OAuth2 e JWT (40 CTs, Mar 02–20 | Em Progresso)
-- pass=38, fail=2, block=0 → health=38/40=95% → EM PRAZO
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('31000002-0003-0003-0003-000000000002','2026-03-02',4,4,4,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-03',4,4,4,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-04',3,3,3,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-05',4,4,3,1,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-06',3,3,3,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-09',4,4,4,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-10',3,3,3,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-11',3,3,3,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-12',4,4,4,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-13',4,4,3,1,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-16',4,4,4,0,0,0,0,0,0,0),
  -- Dias futuros planejados para s32
  ('31000002-0003-0003-0003-000000000002','2026-03-17',4,0,0,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-18',4,0,0,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-19',4,0,0,0,0,0,0,0,0,0),
  ('31000002-0003-0003-0003-000000000002','2026-03-20',4,0,0,0,0,0,0,0,0,0);

-- ── Suite 33: Rate Limiting, Cache e Observabilidade (35 CTs, Mar 23–Abr 10 | Não Iniciado)
-- Apenas planejado — ainda não iniciado
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('31000003-0003-0003-0003-000000000003','2026-03-23',3,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-03-24',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-03-25',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-03-26',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-03-27',3,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-03-30',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-03-31',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-01',3,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-02',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-03',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-06',3,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-07',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-08',2,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-09',3,0,0,0,0,0,0,0,0,0),
  ('31000003-0003-0003-0003-000000000003','2026-04-10',2,0,0,0,0,0,0,0,0,0);

-- ─────────────────────────────────────────────────────────────────────
-- Projeto 4 — Saúde Integrada → realizado 100% → CONCLUÍDO
-- Obs: para macroStatus=CONCLUÍDO é necessário pass+fail = total_cts

-- ── Suite 41: Agendamento Online (55 CTs, Nov 03–28/2025) ─────────
-- pass=53, fail=2, health=96.4%, realPercent=55/55=100%
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('41000001-0004-0004-0004-000000000001','2025-11-03',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-04',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-05',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-06',2,2,2,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-07',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-10',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-11',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-12',2,2,2,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-13',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-14',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-17',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-18',3,3,2,1,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-19',2,2,2,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-20',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-21',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-24',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-25',2,2,2,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-26',3,3,3,0,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-27',3,3,2,1,0,0,0,0,0,0),
  ('41000001-0004-0004-0004-000000000001','2025-11-28',2,2,2,0,0,0,0,0,0,0);

-- ── Suite 42: Prontuário Eletrônico (70 CTs, Dez 01–26/2025) ─────
-- pass=68, fail=2, health=97.1%, realPercent=70/70=100%
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('41000002-0004-0004-0004-000000000002','2025-12-01',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-02',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-03',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-04',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-05',4,4,3,1,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-08',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-09',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-10',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-11',4,4,3,1,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-12',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-15',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-16',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-17',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-18',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-19',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-22',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-23',4,4,4,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-24',3,3,3,0,0,0,0,0,0,0),
  ('41000002-0004-0004-0004-000000000002','2025-12-26',4,4,4,0,0,0,0,0,0,0);

-- ── Suite 43: Telemedicina e Vídeo Consulta (45 CTs, Jan 05–23/2026)
-- pass=44, fail=1, health=97.8%, realPercent=45/45=100%
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('41000003-0004-0004-0004-000000000003','2026-01-05',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-06',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-07',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-08',3,3,2,1,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-09',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-12',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-13',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-14',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-15',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-16',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-19',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-20',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-21',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-22',3,3,3,0,0,0,0,0,0,0),
  ('41000003-0004-0004-0004-000000000003','2026-01-23',3,3,3,0,0,0,0,0,0,0);

-- ── Suite 44: Integração Planos de Saúde (30 CTs, Jan 26–30/2026)
-- pass=29, fail=1, health=96.7%, realPercent=30/30=100%
INSERT INTO public.planejamento_diario
  (suite_id, data, planejado, executado, passado, falha, bloqueado, na, cancelado, em_execucao, liberado, nao_liberado)
VALUES
  ('41000004-0004-0004-0004-000000000004','2026-01-26',6,6,6,0,0,0,0,0,0,0),
  ('41000004-0004-0004-0004-000000000004','2026-01-27',6,6,6,0,0,0,0,0,0,0),
  ('41000004-0004-0004-0004-000000000004','2026-01-28',6,6,5,1,0,0,0,0,0,0),
  ('41000004-0004-0004-0004-000000000004','2026-01-29',6,6,6,0,0,0,0,0,0,0),
  ('41000004-0004-0004-0004-000000000004','2026-01-30',6,6,6,0,0,0,0,0,0,0);

-- ── 6. BUGS (falhas) ──────────────────────────────────────────────────
-- P1 — Crítico: bugs de alta e média severidade (SEM Crítico → evita status 'Impedido')
INSERT INTO public.falhas
  (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status,
   categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
VALUES
  ('10000001-0001-0001-0001-000000000001',
   '11000001-0001-0001-0001-000000000001',
   'PIX-001', 'Falha na validação de CNPJ no formulário PIX corporativo',
   'CNPJs com dígito verificador 00 são aceitos como válidos incorretamente.',
   'Alto', 'Alta', 'Em Correção',
   'Validação', 'rodrigo.matos@meridional.com.br',
   TRUE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '35 days'),

  ('10000001-0001-0001-0001-000000000001',
   '11000001-0001-0001-0001-000000000001',
   'PIX-002', 'Timeout na integração com DICT após 10s sem resposta adequada',
   'Sistema não exibe mensagem amigável; exibe stack trace para o usuário.',
   'Alto', 'Alta', 'Novo',
   'Integração', 'rodrigo.matos@meridional.com.br',
   TRUE, 'Homologação', TRUE, FALSE,
   NOW() - INTERVAL '30 days'),

  ('10000001-0001-0001-0001-000000000001',
   '11000002-0001-0001-0001-000000000002',
   'PIX-003', 'Transação duplicada ao clicar duas vezes em "Confirmar"',
   'Débito duplo registrado no extrato sem rollback automático.',
   'Alto', 'Alta', 'Re-teste',
   'Transação', 'mariana.silva@meridional.com.br',
   TRUE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '20 days'),

  ('10000001-0001-0001-0001-000000000001',
   '11000002-0001-0001-0001-000000000002',
   'PIX-004', 'Horário de agendamento PIX não considera fuso horário BRT',
   'Agendamentos para 23h aparecem como D+1 para usuários de SP.',
   'Médio', 'Média', 'Em Correção',
   'Regra de Negócio', 'mariana.silva@meridional.com.br',
   FALSE, 'UAT', TRUE, TRUE,
   NOW() - INTERVAL '18 days'),

  ('10000001-0001-0001-0001-000000000001',
   '11000003-0001-0001-0001-000000000003',
   'PIX-005', 'Relatório BACEN exporta campos de valor com vírgula em vez de ponto',
   'Arquivo TXT gerado para remessa ao BACEN com separador decimal incorreto.',
   'Alto', 'Alta', 'Novo',
   'Relatório', 'joao.ferreira@meridional.com.br',
   TRUE, 'Homologação', TRUE, FALSE,
   NOW() - INTERVAL '10 days'),

  ('10000001-0001-0001-0001-000000000001',
   '11000003-0001-0001-0001-000000000003',
   'PIX-006', 'Paginação quebrada em relatórios com mais de 500 registros',
   'Ao navegar para a página 3+, os dados da página 1 são reexibidos.',
   'Médio', 'Média', 'Novo',
   'UI', 'joao.ferreira@meridional.com.br',
   FALSE, 'Homologação', FALSE, FALSE,
   NOW() - INTERVAL '7 days'),

  ('10000001-0001-0001-0001-000000000001',
   '11000004-0001-0001-0001-000000000004',
   'PIX-007', 'Endpoint Open Banking retorna 500 em contas com saldo zero',
   'GET /accounts/{id}/balance lança NullPointerException internamente.',
   'Alto', 'Alta', 'Novo',
   'Integração', 'rodrigo.matos@meridional.com.br',
   TRUE, 'Homologação', TRUE, FALSE,
   NOW() - INTERVAL '1 day');

-- P2 — VarejoMax: bugs moderados (saúde ~80%, sem bugs Crítico)
INSERT INTO public.falhas
  (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status,
   categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
VALUES
  ('20000002-0002-0002-0002-000000000002',
   '21000001-0002-0002-0002-000000000001',
   'ECO-001', 'Cupom de desconto não aplica para produtos em promoção',
   'Regra de negócio deveria permitir empilhamento em casos específicos.',
   'Médio', 'Alta', 'Re-teste',
   'Regra de Negócio', 'ana.costa@varejomax.com.br',
   FALSE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '28 days'),

  ('20000002-0002-0002-0002-000000000002',
   '21000001-0002-0002-0002-000000000001',
   'ECO-002', 'Imagem principal do produto não carrega em conexão 3G',
   'Timeout na CDN sem fallback para imagem placeholder.',
   'Baixo', 'Baixa', 'Em Correção',
   'Performance', 'pedro.lima@varejomax.com.br',
   FALSE, 'Homologação', FALSE, TRUE,
   NOW() - INTERVAL '22 days'),

  ('20000002-0002-0002-0002-000000000002',
   '21000002-0002-0002-0002-000000000002',
   'ECO-003', 'Boleto gerado com data de vencimento D+2 em vez de D+3',
   'Prazo de vencimento calculado incorretamente para dias úteis.',
   'Alto', 'Alta', 'Em Correção',
   'Financeiro', 'ana.costa@varejomax.com.br',
   TRUE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '15 days'),

  ('20000002-0002-0002-0002-000000000002',
   '21000002-0002-0002-0002-000000000002',
   'ECO-004', 'Checkout falha silenciosamente ao tentar 4 itens de fornecedores distintos',
   'Pedido não é criado mas o usuário é redirecionado para a página de sucesso.',
   'Alto', 'Alta', 'Novo',
   'Pedido', 'pedro.lima@varejomax.com.br',
   TRUE, 'UAT', FALSE, FALSE,
   NOW() - INTERVAL '8 days'),

  ('20000002-0002-0002-0002-000000000002',
   '21000003-0002-0002-0002-000000000003',
   'ECO-005', 'Estoque não é decrementado ao cancelar pedido em status "Separação"',
   'Restock automático não ocorre; SKU fica negativado.',
   'Médio', 'Média', 'Novo',
   'Estoque', 'ana.costa@varejomax.com.br',
   FALSE, 'Homologação', FALSE, FALSE,
   NOW() - INTERVAL '5 days');

-- P3 — TechNova: poucos bugs, projeto saudável
INSERT INTO public.falhas
  (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status,
   categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
VALUES
  ('30000003-0003-0003-0003-000000000003',
   '31000001-0003-0003-0003-000000000001',
   'GW-001', 'Rate limit não reseta corretamente após janela de 60s',
   'Contador permanece incrementado após o período de reset.',
   'Médio', 'Média', 'Re-teste',
   'Segurança', 'lucas.oliveira@technova.com.br',
   FALSE, 'Homologação', FALSE, TRUE,
   NOW() - INTERVAL '25 days'),

  ('30000003-0003-0003-0003-000000000003',
   '31000002-0003-0003-0003-000000000002',
   'GW-002', 'Token JWT com claim "exp" no passado aceito sem erro',
   'Middleware de validação ignora expiração em ambiente de staging.',
   'Baixo', 'Baixa', 'Em Correção',
   'Autenticação', 'lucas.oliveira@technova.com.br',
   FALSE, 'Staging', FALSE, TRUE,
   NOW() - INTERVAL '6 days');

-- P4 — Saúde Integrada: todos os bugs fechados (projeto concluído)
INSERT INTO public.falhas
  (projeto_id, suite_id, issue_key, titulo, descricao, severidade, prioridade, status,
   categoria, responsavel, bloqueante, ambiente, status_completude, enviado_para_dev, created_at)
VALUES
  ('40000004-0004-0004-0004-000000000004',
   '41000001-0004-0004-0004-000000000001',
   'PAC-001', 'Agendamento duplicado ao clicar rápido em "Confirmar"',
   'Proteção de duplo-clique não implementada no front-end.',
   'Médio', 'Alta', 'Fechado',
   'Agendamento', 'carla.souza@saudeintegrada.com.br',
   FALSE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '80 days'),

  ('40000004-0004-0004-0004-000000000004',
   '41000002-0004-0004-0004-000000000002',
   'PAC-002', 'PDF do prontuário gerado sem cabeçalho na segunda página',
   'Quebra de página não replica o cabeçalho do paciente.',
   'Baixo', 'Baixa', 'Fechado',
   'Relatório', 'carla.souza@saudeintegrada.com.br',
   FALSE, 'Homologação', FALSE, TRUE,
   NOW() - INTERVAL '65 days'),

  ('40000004-0004-0004-0004-000000000004',
   '41000003-0004-0004-0004-000000000003',
   'PAC-003', 'Vídeo de teleconsulta desconecta após 30 minutos sem atividade',
   'WebRTC session timeout não previne desconexão para consultas longas.',
   'Alto', 'Alta', 'Fechado',
   'Vídeo', 'marcos.alves@saudeintegrada.com.br',
   FALSE, 'Homologação', TRUE, TRUE,
   NOW() - INTERVAL '40 days');

-- ── 7. CONFIGURAÇÃO DO TIME (opcional) ───────────────────────────────
INSERT INTO public.configuracao_time (projeto_id, processar_capacidade, capacidade_dia, meta_reteste)
VALUES
  ('10000001-0001-0001-0001-000000000001', 1, 3,  1.8),
  ('20000002-0002-0002-0002-000000000002', 1, 5,  1.6),
  ('30000003-0003-0003-0003-000000000003', 1, 4,  1.5),
  ('40000004-0004-0004-0004-000000000004', 0, 4,  1.6)
ON CONFLICT (projeto_id) DO UPDATE
  SET processar_capacidade = EXCLUDED.processar_capacidade,
      capacidade_dia       = EXCLUDED.capacidade_dia,
      meta_reteste         = EXCLUDED.meta_reteste;

-- ── 8. VERIFICAÇÃO FINAL ──────────────────────────────────────────────
SELECT 'clientes'            AS tabela, COUNT(*) AS total FROM public.clientes
UNION ALL SELECT 'projetos',            COUNT(*) FROM public.projetos
UNION ALL SELECT 'suites_testes',       COUNT(*) FROM public.suites_testes
UNION ALL SELECT 'planejamento_diario', COUNT(*) FROM public.planejamento_diario
UNION ALL SELECT 'falhas',              COUNT(*) FROM public.falhas;
