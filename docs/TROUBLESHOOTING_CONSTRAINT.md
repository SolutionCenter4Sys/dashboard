# 🔧 Solução de Problemas - Constraint Violation

## ❌ Erro: check_execution_integrity violated

```
ERROR: 23514: check constraint "check_execution_integrity" 
of relation "planejamento_diario" is violated by some row
```

### 🔍 Causa

Este erro ocorre quando existem **registros inválidos** no banco de dados onde a soma dos status não é igual ao total executado:

```sql
executado ≠ (passado + falha + bloqueado + na + cancelado + 
             em_execucao + liberado + nao_liberado)
```

---

## ✅ Solução Rápida (3 Passos)

### **Passo 1: Diagnosticar**

Execute o script de diagnóstico:

```bash
scripts/cleanup_and_diagnose.sql
```

Ele mostrará:
- ✅ Quantos registros inválidos existem
- 📋 Lista dos registros problemáticos
- 📊 Diferença entre executado e soma

### **Passo 2: Escolher Estratégia**

#### **Opção A: Limpar Apenas Inválidos** (Recomendado)
```sql
-- No arquivo cleanup_and_diagnose.sql, DESCOMENTE:
DELETE FROM public.planejamento_diario
WHERE executado != (passado + falha + bloqueado + na + 
                    cancelado + em_execucao + liberado + nao_liberado);
```

#### **Opção B: Limpar Tudo e Começar do Zero**
```sql
-- No arquivo seed_realistic_data.sql, DESCOMENTE:
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas CASCADE;
TRUNCATE TABLE public.suites_testes CASCADE;
TRUNCATE TABLE public.projetos CASCADE;
TRUNCATE TABLE public.clientes CASCADE;
```

#### **Opção C: Corrigir Automaticamente**
```sql
-- No arquivo cleanup_and_diagnose.sql, DESCOMENTE:
UPDATE public.planejamento_diario
SET na = executado - (passado + falha + bloqueado + cancelado + 
                      em_execucao + liberado + nao_liberado)
WHERE executado != (passado + falha + bloqueado + na + 
                    cancelado + em_execucao + liberado + nao_liberado)
  AND (executado - (passado + falha + bloqueado + cancelado + 
                    em_execucao + liberado + nao_liberado)) >= 0;
```

### **Passo 3: Executar Seed**

Agora execute o script principal:

```bash
scripts/seed_realistic_data.sql
```

---

## 🛠️ Solução Detalhada

### 1️⃣ Via Supabase Dashboard

**a) Executar Diagnóstico:**
1. Vá em **SQL Editor**
2. Cole o conteúdo de `cleanup_and_diagnose.sql`
3. Clique em **Run** (F5)
4. Veja quantos registros inválidos existem

**b) Limpar Dados:**
1. No mesmo SQL Editor
2. Descomente a opção desejada (A, B ou C)
3. Execute novamente

**c) Executar Seed:**
1. Abra nova query
2. Cole `seed_realistic_data.sql`
3. Execute

### 2️⃣ Via Script Único

Cole este script e execute tudo de uma vez:

```sql
-- LIMPEZA COMPLETA + SEED
BEGIN;

-- Limpar tudo
TRUNCATE TABLE public.planejamento_diario CASCADE;
TRUNCATE TABLE public.falhas CASCADE;
TRUNCATE TABLE public.suites_testes CASCADE;
TRUNCATE TABLE public.projetos CASCADE;
TRUNCATE TABLE public.clientes CASCADE;

-- Depois cole todo o conteúdo de seed_realistic_data.sql
-- (a partir da linha "1. CLIENTES")

COMMIT;
```

---

## 📋 Checklist de Troubleshooting

- [ ] **1. Verificar se há registros inválidos**
  ```sql
  SELECT COUNT(*) FROM public.planejamento_diario
  WHERE executado != (passado + falha + bloqueado + na + 
                      cancelado + em_execucao + liberado + nao_liberado);
  ```

- [ ] **2. Ver quais registros estão inválidos**
  ```sql
  SELECT id, data, executado, 
         (passado + falha + bloqueado + na + cancelado + 
          em_execucao + liberado + nao_liberado) as soma
  FROM public.planejamento_diario
  WHERE executado != (passado + falha + bloqueado + na + 
                      cancelado + em_execucao + liberado + nao_liberado)
  LIMIT 10;
  ```

- [ ] **3. Deletar registros inválidos**
  ```sql
  DELETE FROM public.planejamento_diario
  WHERE executado != (passado + falha + bloqueado + na + 
                      cancelado + em_execucao + liberado + nao_liberado);
  ```

- [ ] **4. Verificar se limpou**
  ```sql
  -- Deve retornar 0
  SELECT COUNT(*) FROM public.planejamento_diario
  WHERE executado != (passado + falha + bloqueado + na + 
                      cancelado + em_execucao + liberado + nao_liberado);
  ```

- [ ] **5. Executar seed_realistic_data.sql**

- [ ] **6. Verificar sucesso**
  ```sql
  SELECT 
      COUNT(*) as total_registros,
      SUM(CASE WHEN executado = (passado + falha + bloqueado + na + 
                                  cancelado + em_execucao + liberado + nao_liberado) 
               THEN 1 ELSE 0 END) as registros_validos
  FROM public.planejamento_diario;
  ```

---

## 🚨 Se Nada Funcionar

### Última Opção: Desabilitar Temporariamente a Constraint

**⚠️ CUIDADO: Use apenas para debugging!**

```sql
-- 1. Remover constraint
ALTER TABLE public.planejamento_diario 
DROP CONSTRAINT IF EXISTS check_execution_integrity;

-- 2. Executar seed
-- (cole o conteúdo de seed_realistic_data.sql)

-- 3. Verificar dados
SELECT COUNT(*) FROM public.planejamento_diario
WHERE executado != (passado + falha + bloqueado + na + 
                    cancelado + em_execucao + liberado + nao_liberado);

-- 4. Se TUDO estiver OK (retornar 0), recriar constraint
ALTER TABLE public.planejamento_diario 
ADD CONSTRAINT check_execution_integrity 
CHECK (executado = (passado + falha + bloqueado + na + 
                    cancelado + em_execucao + liberado + nao_liberado));
```

---

## 💡 Prevenção

Para evitar este erro no futuro:

1. **Sempre validar antes de inserir:**
   ```sql
   WHERE executado = (passado + falha + bloqueado + na + 
                      cancelado + em_execucao + liberado + nao_liberado)
   ```

2. **Usar a lógica correta de cálculo:**
   ```sql
   na_value := executado - (passed + failed + blocked);
   IF na_value < 0 THEN
       passed := passed + na_value;
       na_value := 0;
   END IF;
   ```

3. **Testar em ambiente local primeiro**

4. **Fazer backup antes de popular dados**
   ```sql
   -- Backup
   CREATE TABLE planejamento_diario_backup AS 
   SELECT * FROM public.planejamento_diario;
   
   -- Restaurar se necessário
   -- INSERT INTO public.planejamento_diario 
   -- SELECT * FROM planejamento_diario_backup;
   ```

---

## 📞 Ajuda Adicional

Se o erro persistir:

1. **Verifique a versão do PostgreSQL**
   ```sql
   SELECT version();
   ```

2. **Verifique se a constraint existe**
   ```sql
   SELECT conname, contype, condeferrable, condeferred
   FROM pg_constraint
   WHERE conrelid = 'public.planejamento_diario'::regclass;
   ```

3. **Verifique permissões**
   ```sql
   SELECT current_user, current_database();
   ```

---

**Última atualização:** 13/02/2026  
**Versão:** 1.0
