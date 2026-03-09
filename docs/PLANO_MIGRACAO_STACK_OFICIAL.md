# Plano de Migracao para Stack Oficial

Este documento transforma o direcionamento de migracao de linguagem/stack em execucao pratica para o projeto.

## Objetivo

Convergir todo desenvolvimento para a stack oficial:

- Frontend: TypeScript + React (Vite) + Tailwind em `frontend/src/**`
- Backend: SQL em `scripts/**/*.sql` e Supabase/Edge Functions em TypeScript quando necessario
- Sem criacao de apps paralelos ou novas stacks fora desse padrao

## Estado Atual (inventario rapido)

- Frontend principal em TypeScript: `frontend/src/**` (42 arquivos TS/TSX)
- Banco e migracoes SQL presentes: `backend/schema.sql` + `scripts/**/*.sql` (13 scripts)
- Nao foram encontrados servicos ativos em Python/Java/C#/Go/PHP/Ruby no codigo principal
- Existe projeto paralelo de template/sandbox: `gentle-wave-decor-main/**` (67 arquivos TS/TSX)

## Decisao de Governanca

Para evitar divergencia arquitetural:

1. O unico app valido para evolucao de produto e `frontend/`
2. `gentle-wave-decor-main/` deve ser tratado como referencia/sandbox (nao produto)
3. Nenhuma feature nova deve nascer fora de `frontend/src/**`

## Fases de Execucao

## Fase 1 - Congelamento de Desvios (imediata)

- Marcar `gentle-wave-decor-main/` como nao produtivo (somente referencia)
- Bloquear mentalmente "feature nova em pasta paralela"
- Usar este documento como checklist de PR/review

Criterio de pronto:
- Time alinhado que `frontend/` e a unica base oficial para feature

## Fase 2 - Consolidacao Tecnica (curto prazo)

- Garantir que componentes reutilizaveis estejam em `frontend/src/components/**`
- Regras de negocio compartilhadas em `frontend/src/utils/**` ou `frontend/src/services/**`
- Evitar duplicacao de logica entre paginas (`Management`, `Execution`, `Bugs`, `Dashboard`)
- Manter tipagem estrita e evitar `any` sem justificativa tecnica

Criterio de pronto:
- Nenhuma regra critica duplicada em 2+ paginas sem fonte unica

## Fase 3 - Fechamento de Legado Paralelo (medio prazo)

- Decidir com o time: arquivar ou remover `gentle-wave-decor-main/`
- Se houver ativos uteis la, migrar para `frontend/src/**` com padrao atual
- Atualizar documentacao final de arquitetura apos consolidacao

Criterio de pronto:
- Somente uma base de frontend ativa para produto

## Politica para Novas Demandas

Ao receber qualquer melhoria:

1. Implementar em `frontend/src/**`
2. Se precisar de regra de dados, criar/ajustar SQL em `scripts/**/*.sql`
3. Se regra de servidor for alem de SQL, usar Edge Function TypeScript
4. Nao abrir excecoes de stack sem aprovacao explicita

## Backlog Prioritario de Migracao

- [ ] Registrar no README que `frontend/` e a base oficial de produto
- [ ] Revisar componentes duplicados entre paginas e extrair reutilizaveis
- [ ] Revisar calculos de KPI e centralizar funcoes em utilitarios unicos
- [ ] Definir destino de `gentle-wave-decor-main/` (arquivar/remover/migrar partes)

## Riscos se nao seguir este plano

- Divergencia visual e tecnica entre apps
- Retrabalho por manutencao em bases duplicadas
- KPI inconsistente por regras espalhadas
- Aumento de custo de onboarding e suporte

