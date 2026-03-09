# 📊 Guia de Alimentação de Dados Realistas

## 🎯 Objetivo

Popular o banco de dados com **dados realistas** que cobrem **2 meses de execução** (01/01/2026 a 13/02/2026), alimentando todos os KPIs do dashboard QA.

---

## 📈 Dados Inseridos

### 1. **Clientes (4)**
- ✅ Banco Santander
- ✅ Sompo Seguros  
- ✅ Magazine Luiza
- ✅ Ambev S.A.

### 2. **Projetos (4)**

| Cliente | Projeto | Fase | Período | Replan. |
|---------|---------|------|---------|---------|
| Santander | Portal Digital Banking | Execução | 02/01 - 31/03 | 2 |
| Sompo | Sistema de Cotação | Execução | 08/01 - 15/04 | 1 |
| Magazine Luiza | App Mobile | Execução | 15/12 - 28/02 | 0 |
| Ambev | Gestão de Frotas | Planejamento | 10/02 - 30/05 | 0 |

### 3. **Suítes de Teste (28)**

**Santander (10 suítes - 1.510 CTs)**
- ✅ Autenticação e Login (150 CTs) - Concluído
- ✅ Abertura de Conta (200 CTs) - Concluído
- 🔄 Transferências e PIX (180 CTs) - Em Progresso
- 🔄 Pagamentos (120 CTs) - Em Progresso
- 🔄 Investimentos (250 CTs) - Em Progresso
- ⏳ Cartões de Crédito (160 CTs) - Não Iniciado
- ⏳ Empréstimos (140 CTs) - Não Iniciado
- ⏳ Seguros (100 CTs) - Não Iniciado
- ⏳ Notificações (80 CTs) - Não Iniciado
- ⏳ Relatórios (130 CTs) - Não Iniciado

**Sompo (8 suítes - 1.090 CTs)**
- ✅ Cadastro (100 CTs) - Concluído
- ✅ Simulação (150 CTs) - Concluído
- 🔄 Cotação Online (120 CTs) - Em Progresso
- 🔄 Emissão de Apólices (180 CTs) - Em Progresso
- ⏳ Sinistros (200 CTs) - Não Iniciado
- ⏳ Renovação (90 CTs) - Não Iniciado
- ⏳ Portal do Segurado (110 CTs) - Não Iniciado
- ⏳ Integração Corretoras (140 CTs) - Não Iniciado

**Magazine Luiza (6 suítes - 610 CTs)**
- ✅ Cadastro e Login (80 CTs) - Concluído
- ✅ Catálogo (120 CTs) - Concluído
- ✅ Carrinho (100 CTs) - Concluído
- ✅ Checkout (150 CTs) - Concluído
- 🔄 Rastreamento (90 CTs) - Em Progresso
- 🔄 Avaliações (70 CTs) - Em Progresso

**Ambev (4 suítes - 310 CTs)**
- ⏳ Cadastro de Veículos (60 CTs) - Planejamento
- ⏳ Rastreamento GPS (80 CTs) - Planejamento
- ⏳ Manutenção (100 CTs) - Planejamento
- ⏳ Relatórios (70 CTs) - Planejamento

### 4. **Execuções Diárias (~450 registros)**

- **Período:** 02/01/2026 a 13/02/2026
- **Dias úteis:** ~32 dias (excluindo fins de semana)
- **Distribuição realística:**
  - 85-95% Passou
  - 3-10% Falhou
  - 1-3% Bloqueado
  - 2-5% N/A

### 5. **Bugs/Falhas (40 bugs)**

**Por Projeto:**
- Santander: 21 bugs (projeto crítico)
- Sompo: 10 bugs (complexidade média)
- Magazine Luiza: 4 bugs (quase concluído)
- Ambev: 0 bugs (ainda não iniciou testes)

**Por Severidade:**
- Crítico: 11 bugs (27,5%)
- Alto: 16 bugs (40%)
- Médio: 10 bugs (25%)
- Baixo: 3 bugs (7,5%)

**Por Status:**
- Fechado: 15 bugs (37,5%)
- Em Correção: 7 bugs (17,5%)
- Novo: 16 bugs (40%)
- Re-teste: 2 bugs (5%)

**Bugs Bloqueantes:** 13 (32,5%)

---

## 🚀 Como Executar

### ⚠️ IMPORTANTE - Antes de Executar

Se você já tem a tabela `suites_testes` criada com a coluna `titulo`, execute primeiro:

```bash
# Execute o script de migração
scripts/migration_rename_titulo_to_nome.sql
```

Ou via Supabase Dashboard:
1. Vá em **SQL Editor**
2. Cole o conteúdo de `migration_rename_titulo_to_nome.sql`
3. Clique em **Run**

### Opção 1: Via Supabase Dashboard (Recomendado)

1. Acesse o **Supabase Dashboard**
2. Vá em **SQL Editor**
3. Clique em **New Query**
4. Cole o conteúdo de `seed_realistic_data.sql`
5. Clique em **Run** ou **F5**
6. Aguarde a execução (~30-60 segundos)
7. Verifique o **output** com o resumo

### Opção 2: Via CLI do Supabase

```bash
# Na pasta do projeto
cd backend

# Executar o script
supabase db execute --file ../scripts/seed_realistic_data.sql
```

### Opção 3: Via psql

```bash
psql -h seu-projeto.supabase.co -U postgres -d postgres -f scripts/seed_realistic_data.sql
```

---

## ⚠️ ATENÇÃO - Limpeza de Dados

O script **NÃO limpa** os dados existentes por padrão. Se quiser limpar:

```sql
-- DESCOMENTE estas linhas no início do script:
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas CASCADE;
TRUNCATE TABLE public.suites_testes CASCADE;
TRUNCATE TABLE public.projetos CASCADE;
TRUNCATE TABLE public.clientes CASCADE;
```

---

## 📊 KPIs Alimentados

Com estes dados, **TODOS** os KPIs do dashboard serão populados:

### Dashboard Principal
- ✅ **Health Score** (75-90% dependendo do projeto)
- ✅ **Gap de Produção** (variável por projeto)
- ✅ **Coverage** (50-80% dependendo do andamento)
- ✅ **Total de Bugs** (40 bugs distribuídos)
- ✅ **Bugs Críticos** (11 bugs)
- ✅ **BUCT DFX** (densidade de defeitos calculável)
- ✅ **MTTR** (tempo médio de resolução)

### Controle de Falhas
- ✅ **Total de Bugs** por projeto
- ✅ **Bugs por Severidade** (Crítico, Alto, Médio, Baixo)
- ✅ **Bugs por Status** (Novo, Em Correção, Fechado, etc.)
- ✅ **Taxa de Reincidência** (através de resolved_at)
- ✅ **% Total de Impactos** (bugs críticos/altos vs total)
- ✅ **Bugs Bloqueantes** (13 bugs)

### Execução
- ✅ **Progresso Planejado vs Realizado**
- ✅ **Taxa de Execução** diária
- ✅ **Distribuição de Status** (Passou, Falhou, Bloqueado, N/A)
- ✅ **Histórico Temporal** (2 meses de dados)

### Planejamento
- ✅ **Suítes Ativas** por projeto
- ✅ **Total de CTs** planejados
- ✅ **Status das Suítes** (Concluído, Em Progresso, Não Iniciado)
- ✅ **Datas de Início/Fim**

---

## 🎨 Características dos Dados

### Realismo
- ✅ Períodos temporais coerentes (2 meses)
- ✅ Progressão natural dos projetos
- ✅ Distribuição realística de bugs por severidade
- ✅ Taxa de resolução variável por projeto
- ✅ Bugs bloqueantes em suítes críticas
- ✅ Execuções diárias apenas em dias úteis
- ✅ Performance variável (85-95% de sucesso)

### Complexidade Variada
- **Santander:** Projeto grande, alta atividade, muitos bugs
- **Sompo:** Projeto médio, atividade moderada, bugs controlados
- **Magazine Luiza:** Projeto maduro, poucos bugs, quase concluído
- **Ambev:** Projeto novo, em planejamento, sem execuções

### Bugs Realistas
- Títulos e descrições específicos
- Categorias técnicas (Autenticação, Validação, Performance, UX/UI)
- Evidências em bugs críticos
- Responsáveis atribuídos (Dev Backend/Frontend)
- Ambientes de teste (UAT, Homologação, Produção)
- Status de completude e envio para dev
- Timestamps realistas de criação e resolução

---

## 🔍 Validações Implementadas

O script inclui validações automáticas:

```sql
-- Verificação de integridade
WHERE executado = (passado + falha + bloqueado + na + cancelado + 
                   em_execucao + liberado + nao_liberado)
```

Se houver registros inválidos, o script reporta no output.

---

## 📝 Notas Importantes

### IDs Fixos
Os UUIDs de clientes, projetos e suítes são **fixos** para facilitar:
- Testes repetíveis
- Debug
- Referências cruzadas
- Queries manuais

### Randomização
- Números de execução têm variação aleatória (`random()`)
- Distribuição de status tem percentuais realísticos
- Bugs têm timestamps distribuídos ao longo do tempo

### Compatibilidade
- ✅ PostgreSQL 12+
- ✅ Supabase
- ✅ RLS (Row Level Security) habilitado
- ✅ Triggers e constraints respeitados

---

## 🧪 Teste Rápido

Após executar, teste com estas queries:

```sql
-- Ver resumo de execuções por projeto
SELECT 
    p.nome_projeto,
    SUM(pd.executado) as total_executado,
    SUM(pd.passado) as total_passou,
    SUM(pd.falha) as total_falhou,
    COUNT(DISTINCT pd.data) as dias_executados
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
GROUP BY p.nome_projeto;

-- Ver bugs críticos abertos
SELECT 
    p.nome_projeto,
    f.issue_key,
    f.titulo,
    f.status,
    f.created_at
FROM falhas f
JOIN projetos p ON p.id = f.projeto_id
WHERE f.severidade = 'Crítico' 
  AND f.status != 'Fechado'
ORDER BY f.created_at DESC;
```

---

## 🎯 Resultado Esperado

Após a execução bem-sucedida:

```
========================================
RESUMO DA CARGA DE DADOS
========================================
Clientes: 4
Projetos: 4
Suites: 28
Execuções diárias: ~450
Bugs registrados: 40

Bugs por Status:
  - Novo: 16
  - Em Correção: 7
  - Re-teste: 2
  - Fechado: 15

Bugs por Severidade:
  - Crítico: 11
  - Alto: 16
  - Médio: 10
  - Baixo: 3
========================================
```

---

## 📊 Próximos Passos

1. ✅ Execute o script
2. ✅ Verifique o dashboard
3. ✅ Teste todos os KPIs
4. ✅ Valide gráficos e métricas
5. ✅ Apresente para o cliente

---

**Criado em:** 13/02/2026  
**Versão:** 1.0  
**Autor:** Dashboard QA Team
