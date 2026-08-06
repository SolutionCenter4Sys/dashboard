-- P0 Status Report — campos alinhados à reunião 30/06 e US FE/BE
-- entra_nos_totais (suíte) + data_hora_corte (projeto)

ALTER TABLE public.suites_testes
  ADD COLUMN IF NOT EXISTS entra_nos_totais BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN public.suites_testes.entra_nos_totais IS
  'Sim = participa dos totais oficiais da Home; Não = fase futura / fora do cálculo (RN entrada nos totais).';

ALTER TABLE public.projetos
  ADD COLUMN IF NOT EXISTS data_hora_corte TIMESTAMPTZ NULL;

COMMENT ON COLUMN public.projetos.data_hora_corte IS
  'Instante da foto oficial do status perante o cliente (RN-HOME-13 / V-10).';
