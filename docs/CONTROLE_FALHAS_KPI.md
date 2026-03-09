# 📊 Controle de Falhas - KPIs e Cálculos

## 🎯 Visão Geral

A aba **Controle de Falhas** é o cérebro da qualidade no dashboard. Ela não apenas lista erros, mas traduz o impacto técnico em visão executiva.

---

## 🗂️ Estrutura da Tabela `falhas`

### Campos Principais

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | UUID | Identificador único |
| `projeto_id` | UUID | Projeto relacionado |
| `suite_id` | UUID | Suíte onde o bug foi encontrado |
| `issue_key` | TEXT | Chave do bug (ex: BUG-001, JIRA-123) |
| `titulo` | TEXT | Título descritivo |
| `descricao` | TEXT | Descrição detalhada |
| `severidade` | ENUM | Crítico \| Alto \| Médio \| Baixo |
| `prioridade` | ENUM | Alta \| Média \| Baixa |
| `status` | ENUM | Novo \| Em Correção \| Re-teste \| Fechado \| Reaberto \| Cancelado |
| `categoria` | TEXT | Categoria/Tipo do bug |
| `responsavel` | TEXT | Responsável pela correção |
| `evidencia_url` | TEXT | Link para print/log/anexo |
| `bloqueante` | BOOLEAN | Se bloqueia a execução |
| `ambiente` | TEXT | UAT, Homologação, Produção |
| `created_at` | TIMESTAMP | Data/hora de criação |
| `updated_at` | TIMESTAMP | Última atualização (auto) |
| `resolved_at` | TIMESTAMP | Data/hora da resolução (auto quando status = Fechado) |

---

## 📈 KPIs Impactados pela Aba de Falhas

### 1. **Health Score (Saúde do Projeto)**

**Descrição:** Métrica principal de qualidade. Mostra a proporção de testes bem-sucedidos.

**Fórmula:**
```
Health Score = (Passou / (Passou + Falhou + Bloqueado)) × 100
```

**Impacto:**
- Cada bug **"Novo"** ou **"Em Correção"** diminui o Health Score
- Quando o bug muda para **"Fechado"**, o Health Score melhora automaticamente

**Visual:** Emoji muda de 😊 para 😐 ou ☹️

---

### 2. **% Total de Impactos (Criticidade)**

**Descrição:** Mede a gravidade dos bugs. 10 bugs "Baixos" ≠ 1 bug "Crítico".

**Fórmula:**
```
% Impactos Críticos = ((Bugs Críticos + Bugs Altos) / Total de Bugs) × 100
```

**Query SQL:**
```sql
SELECT 
  COUNT(*) FILTER (WHERE severidade IN ('Crítico', 'Alto')) AS bugs_criticos,
  COUNT(*) AS total_bugs,
  ROUND(
    (COUNT(*) FILTER (WHERE severidade IN ('Crítico', 'Alto'))::NUMERIC / 
     NULLIF(COUNT(*), 0) * 100), 
    2
  ) AS percentual_impacto
FROM falhas
WHERE projeto_id = :projeto_id 
  AND status NOT IN ('Fechado', 'Cancelado');
```

**Visual:** Card que mostra se o projeto está "impeditivo"

---

### 3. **BUCT DFX (Densidade de Defeitos)**

**Descrição:** Mede a eficiência do código entregue ao QA. Quantidade de bugs por 100 CTs executados.

**Fórmula:**
```
BUCT DFX = (Total de Bugs / Total de CTs Executados) × 100
```

**Query SQL:**
```sql
SELECT 
  COUNT(DISTINCT f.id) AS total_bugs,
  SUM(pd.executado) AS total_cts_executados,
  ROUND(
    (COUNT(DISTINCT f.id)::NUMERIC / 
     NULLIF(SUM(pd.executado), 0) * 100), 
    2
  ) AS buct_dfx
FROM falhas f
JOIN planejamento_diario pd ON pd.suite_id = f.suite_id
WHERE f.projeto_id = :projeto_id
  AND f.status NOT IN ('Cancelado');
```

**Interpretação:**
- **< 5%**: Código estável ✅
- **5-10%**: Atenção ⚠️
- **> 10%**: Código instável 🚨

---

### 4. **Status de Bloqueio (GAP)**

**Descrição:** Bugs marcados como `bloqueante = TRUE` impedem execução e aumentam o GAP.

**Impacto:**
- Execução para, mas o tempo continua correndo
- GAP = Diferença entre CTs planejados e executados acumula

**Query SQL:**
```sql
SELECT 
  COUNT(*) AS bugs_bloqueantes
FROM falhas
WHERE projeto_id = :projeto_id
  AND bloqueante = TRUE
  AND status NOT IN ('Fechado', 'Cancelado');
```

---

### 5. **Tempo Médio de Resolução (MTTR)**

**Descrição:** Quanto tempo leva para resolver um bug em média.

**Fórmula:**
```
MTTR = AVG(resolved_at - created_at) para bugs com status = 'Fechado'
```

**Query SQL:**
```sql
SELECT 
  AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600) AS mttr_horas,
  AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 86400) AS mttr_dias
FROM falhas
WHERE projeto_id = :projeto_id
  AND status = 'Fechado'
  AND resolved_at IS NOT NULL;
```

---

### 6. **Taxa de Reincidência**

**Descrição:** Bugs que foram fechados mas reabertos.

**Fórmula:**
```
Taxa Reincidência = (Bugs Reabertos / Total Bugs Fechados) × 100
```

**Query SQL:**
```sql
SELECT 
  COUNT(*) FILTER (WHERE status = 'Reaberto') AS bugs_reabertos,
  COUNT(*) FILTER (WHERE status = 'Fechado') AS bugs_fechados,
  ROUND(
    (COUNT(*) FILTER (WHERE status = 'Reaberto')::NUMERIC / 
     NULLIF(COUNT(*) FILTER (WHERE status = 'Fechado'), 0) * 100), 
    2
  ) AS taxa_reincidencia
FROM falhas
WHERE projeto_id = :projeto_id;
```

---

## 🔄 Regra de Ouro: Bidirecionalidade

### Fluxo Automático

1. **QA encontra bug** → Cria registro na aba Falhas
   - `status = 'Novo'`
   - `created_at` preenchido automaticamente
   - Health Score **diminui**

2. **Dev corrige bug** → QA atualiza para "Re-teste"
   - `status = 'Re-teste'`
   - `updated_at` atualizado automaticamente

3. **QA valida correção** → Marca como "Fechado"
   - `status = 'Fechado'`
   - `resolved_at` preenchido **automaticamente** pelo trigger
   - Health Score **aumenta**

4. **Bug reaparece** → Marca como "Reaberto"
   - `status = 'Reaberto'`
   - `resolved_at` = NULL (limpo pelo trigger)
   - Health Score **diminui novamente**

---

## 🛠️ Triggers Automáticos

### Trigger: `update_falhas_updated_at`

**Função:**
- Atualiza `updated_at` em toda mudança
- Preenche `resolved_at` quando `status = 'Fechado'`
- Limpa `resolved_at` quando bug é reaberto

**Código:**
```sql
CREATE OR REPLACE FUNCTION update_falhas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    
    -- Auto-preencher resolved_at
    IF NEW.status = 'Fechado' AND OLD.status != 'Fechado' THEN
        NEW.resolved_at = timezone('utc'::text, now());
    END IF;
    
    -- Limpar resolved_at se reaberto
    IF NEW.status IN ('Novo', 'Em Correção', 'Re-teste', 'Reaberto') 
       AND OLD.status = 'Fechado' THEN
        NEW.resolved_at = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## 📊 Queries Prontas para Dashboard

### Health Score por Projeto

```sql
SELECT 
  p.nome_projeto,
  SUM(pd.passado) AS total_passou,
  SUM(pd.falha) AS total_falhou,
  SUM(pd.bloqueado) AS total_bloqueado,
  ROUND(
    (SUM(pd.passado)::NUMERIC / 
     NULLIF(SUM(pd.passado + pd.falha + pd.bloqueado), 0) * 100), 
    2
  ) AS health_score
FROM projetos p
JOIN suites_testes st ON st.projeto_id = p.id
JOIN planejamento_diario pd ON pd.suite_id = st.id
WHERE p.id = :projeto_id
GROUP BY p.nome_projeto;
```

### Dashboard de Falhas

```sql
SELECT 
  status,
  severidade,
  COUNT(*) AS quantidade,
  ROUND(AVG(EXTRACT(EPOCH FROM (
    COALESCE(resolved_at, NOW()) - created_at
  )) / 86400), 1) AS dias_medio_aberto
FROM falhas
WHERE projeto_id = :projeto_id
GROUP BY status, severidade
ORDER BY 
  CASE severidade 
    WHEN 'Crítico' THEN 1 
    WHEN 'Alto' THEN 2 
    WHEN 'Médio' THEN 3 
    WHEN 'Baixo' THEN 4 
  END,
  status;
```

---

## ✅ Próximos Passos

1. **Execute a migration:** `scripts/migration_add_bug_tracking.sql`
2. **Atualize os tipos TypeScript:** Adicione os novos campos no `types/index.ts`
3. **Implemente a página Bugs:** Use os queries acima
4. **Conecte aos KPIs:** Health Score, BUCT DFX, % Impactos devem reagir aos dados da aba Falhas

---

**Documentação criada em:** 2026-02-12  
**Última atualização:** 2026-02-12
