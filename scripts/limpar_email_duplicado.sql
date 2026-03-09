-- ==================================================
-- SCRIPT: Limpar E-mail Duplicado no Supabase
-- ==================================================
-- USO: Quando receber erro "A user with this email address has already been registered"
-- COMO USAR: Substitua 'SEU-EMAIL-AQUI@empresa.com' pelo e-mail real
-- ==================================================

-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- PASSO 1: DIAGNÓSTICO
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- 1.1 Verificar se o usuário existe em auth.users
SELECT 
    '🔍 DIAGNÓSTICO' as etapa,
    id, 
    email, 
    created_at,
    deleted_at,
    CASE 
        WHEN deleted_at IS NOT NULL THEN '🗑️ SOFT DELETED (ainda reservado)'
        ELSE '✅ ATIVO'
    END as status
FROM auth.users 
WHERE email = 'SEU-EMAIL-AQUI@empresa.com';

-- 1.2 Verificar se existe em profiles
SELECT 
    '🔍 DIAGNÓSTICO (Profiles)' as etapa,
    id, 
    email, 
    role,
    created_at
FROM public.profiles 
WHERE email = 'SEU-EMAIL-AQUI@empresa.com';


-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- PASSO 2: LIMPEZA (Hard Delete)
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- 2.1 Deletar de auth.users (HARD DELETE)
DELETE FROM auth.users 
WHERE email = 'SEU-EMAIL-AQUI@empresa.com';

-- 2.2 Deletar de profiles (caso exista registro órfão)
DELETE FROM public.profiles 
WHERE email = 'SEU-EMAIL-AQUI@empresa.com';


-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- PASSO 3: VERIFICAÇÃO FINAL
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- 3.1 Confirmar que e-mail foi liberado
SELECT 
    '✅ VERIFICAÇÃO FINAL' as etapa,
    COUNT(*) as registros_restantes,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ E-MAIL LIBERADO! Pode criar o usuário agora.'
        ELSE '❌ AINDA EXISTEM REGISTROS. Execute a limpeza novamente.'
    END as resultado
FROM auth.users 
WHERE email = 'SEU-EMAIL-AQUI@empresa.com';


-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- INSTRUÇÕES DE USO
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/*
📋 COMO USAR ESTE SCRIPT:

1. SUBSTITUA O E-MAIL:
   - Procure todas as ocorrências de 'SEU-EMAIL-AQUI@empresa.com'
   - Substitua pelo e-mail que está dando erro
   - Use Ctrl+H (Find & Replace) para facilitar

2. EXECUTE OS PASSOS EM ORDEM:
   
   a) PASSO 1 (Diagnóstico):
      - Selecione as queries do PASSO 1
      - Clique "Run" ou pressione Ctrl+Enter
      - Veja se o usuário existe e qual o status

   b) PASSO 2 (Limpeza):
      - Selecione as queries do PASSO 2
      - Clique "Run"
      - Isso vai DELETAR PERMANENTEMENTE o usuário

   c) PASSO 3 (Verificação):
      - Selecione a query do PASSO 3
      - Clique "Run"
      - Deve retornar: "✅ E-MAIL LIBERADO!"

3. APÓS EXECUTAR:
   - Aguarde 2-3 minutos
   - Volte ao Dashboard QA
   - Tente criar o usuário novamente

4. SE AINDA DER ERRO:
   - Aguarde mais 5-10 minutos (cache do Supabase)
   - Ou use e-mail temporário: usuario+teste@empresa.com


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXEMPLOS DE USO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

EXEMPLO 1: Limpar um único e-mail
   Substitua: 'SEU-EMAIL-AQUI@empresa.com'
   Por: 'joao.silva@foursys.com.br'

EXEMPLO 2: Limpar múltiplos e-mails (modifique as queries)
   DELETE FROM auth.users WHERE email IN (
       'usuario1@empresa.com',
       'usuario2@empresa.com',
       'usuario3@empresa.com'
   );

EXEMPLO 3: Buscar sem case-sensitive
   WHERE LOWER(email) = LOWER('Usuario@Empresa.com')


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ AVISOS IMPORTANTES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

❌ NÃO delete a conta Master Admin:
   Email: leticia.goncalves@foursys.com.br
   (Esta conta é protegida no código também)

✅ SEMPRE execute o PASSO 1 primeiro (diagnóstico)
   Para confirmar que vai deletar o usuário certo

⏱️ AGUARDE 2-3 minutos após executar
   Deixe o Supabase processar completamente

🔄 Se o erro persistir após 10 minutos:
   Entre em contato com suporte do Supabase


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📞 SUPORTE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Documentação completa: TROUBLESHOOTING_EMAIL_DUPLICADO.md
- Supabase Support: https://supabase.com/support
- Discord Supabase: https://discord.supabase.com

*/


-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- SCRIPT ALTERNATIVO: Limpar Todos os Soft Deleted
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/*
Se você quer limpar TODOS os usuários soft-deleted de uma vez:

-- Ver todos os soft deleted
SELECT 
    id, 
    email, 
    deleted_at,
    AGE(NOW(), deleted_at) as tempo_desde_delete
FROM auth.users 
WHERE deleted_at IS NOT NULL
ORDER BY deleted_at DESC;

-- Deletar TODOS os soft deleted (CUIDADO!)
DELETE FROM auth.users 
WHERE deleted_at IS NOT NULL;

⚠️ Use com CAUTELA! Isso deleta TODOS os usuários soft-deleted.
*/


-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- FIM DO SCRIPT
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- Criado em: 09/02/2026
-- Versão: 1.0.0
-- Para: Dashboard QA - Gestão de Usuários
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
