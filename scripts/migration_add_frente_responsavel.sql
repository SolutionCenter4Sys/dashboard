-- Migration: adiciona colunas frente_responsavel, cenario e total_cenarios em suites_testes
-- Execute no Supabase SQL Editor ou psql

ALTER TABLE public.suites_testes
  ADD COLUMN IF NOT EXISTS frente_responsavel TEXT,
  ADD COLUMN IF NOT EXISTS cenario           TEXT,
  ADD COLUMN IF NOT EXISTS total_cenarios    INT DEFAULT 0;

COMMENT ON COLUMN public.suites_testes.frente_responsavel IS 'Frente/equipe responsável pela suíte de testes';
COMMENT ON COLUMN public.suites_testes.cenario            IS 'Descrição do cenário / contexto da suíte';
COMMENT ON COLUMN public.suites_testes.total_cenarios     IS 'Total de cenários mapeados (pode diferir do total de CTs executáveis)';
