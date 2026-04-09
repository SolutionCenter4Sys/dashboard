-- ============================================================
-- DIAGNÓSTICO: Por que o insert de suítes falha?
-- Execute no Supabase SQL Editor
-- ============================================================

-- 1. Verifique se as colunas da migration existem na tabela:
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'suites_testes'
ORDER BY ordinal_position;

-- Colunas esperadas (migration_family_style_architecture + migration_add_frente_responsavel):
--   status_publicacao, publicado_em, versao_planejamento, frente_responsavel, cenario, total_cenarios
-- Se alguma estiver faltando, rode as migrations correspondentes.

-- ============================================================
-- 2. Verifique se o usuário está em user_project_access:
-- (substitua pelo email do usuário que está falhando)
SELECT upa.user_id, upa.project_id, upa.role, p.nome_projeto
FROM public.user_project_access upa
JOIN public.projetos p ON p.id = upa.project_id
JOIN auth.users u ON u.id = upa.user_id
WHERE u.email = 'leticia.goncalves@foursys.com.br';

-- Se nenhuma linha aparecer, o usuário não tem acesso a nenhum projeto → inserts bloqueados por RLS.

-- ============================================================
-- 3. CORREÇÃO: Adiciona o admin a todos os projetos existentes
-- (só execute se o diagnóstico 2 mostrou 0 linhas para os projetos)

INSERT INTO public.user_project_access (user_id, project_id, role)
SELECT
    u.id AS user_id,
    p.id AS project_id,
    'Admin' AS role
FROM auth.users u
CROSS JOIN public.projetos p
WHERE u.email = 'leticia.goncalves@foursys.com.br'
ON CONFLICT (user_id, project_id) DO UPDATE SET role = 'Admin';

-- ============================================================
-- 4. Correção automática: trigger para garantir que o criador 
--    do projeto seja adicionado como Admin em user_project_access
--    (evita o problema no futuro)

CREATE OR REPLACE FUNCTION public.add_project_creator_access()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_project_access (user_id, project_id, role)
  VALUES (auth.uid(), NEW.id, 'Admin')
  ON CONFLICT (user_id, project_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_project_created ON public.projetos;
CREATE TRIGGER on_project_created
  AFTER INSERT ON public.projetos
  FOR EACH ROW EXECUTE FUNCTION public.add_project_creator_access();
