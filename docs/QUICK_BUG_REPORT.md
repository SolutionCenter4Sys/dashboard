# 🐛 Sistema de Registro Rápido de Bugs

## Visão Geral

O **Registro Rápido de Bugs** foi projetado para economizar tempo do QA durante a execução de testes, permitindo que bugs sejam capturados rapidamente sem interromper o fluxo de trabalho. O sistema usa uma abordagem híbrida:

1. **Captura Rápida** (durante execução) → Registro mínimo
2. **Enriquecimento Posterior** (na aba Bugs) → Completar informações detalhadas
3. **Notificações Inteligentes** → Lembrar o QA de enriquecer os bugs

---

## 🎯 Fluxo de Trabalho

### 1. Durante a Execução (Tela: Execution)

Quando o QA está executando uma suíte e encontra um bug:

1. Clica no botão **"🐛 Reportar Bug Rápido"** (no painel de edição da suíte)
2. Preenche apenas 2 campos essenciais:
   - **Título do Bug** (obrigatório)
   - **Severidade** (Crítico, Alto, Médio, Baixo)
3. Pressiona **Enter** ou clica em **"Salvar e Continuar"**
4. O bug é salvo com `status_completude = false`
5. Uma notificação aparece confirmando o registro

**Vantagens:**
- ⚡ Registro em **< 10 segundos**
- 🎯 QA não perde o contexto da execução
- 🔄 Não esquece de registrar o bug

---

### 2. Após a Execução (Tela: Bugs)

O QA recebe notificações visuais:

- **Badge com contador** no botão "Bugs Pendentes" (header da tela Execution)
- **Número de bugs incompletos** no badge

Ao clicar no botão, é redirecionado para a **aba Bugs**, onde pode:

1. Filtrar bugs com `status_completude = false`
2. Enriquecer cada bug com informações detalhadas:
   - **Descrição completa** (passos para reproduzir, comportamento esperado vs. observado)
   - **Categoria** (UI, Funcional, Performance, etc.)
   - **Responsável** (Dev que vai corrigir)
   - **Evidência** (link para print, vídeo, log)
   - **Ambiente** (UAT, Homologação, Produção)
   - **Prioridade** (Alta, Média, Baixa)
3. Marcar como **completo** → `status_completude = true`

---

## 🗄️ Estrutura do Banco de Dados

### Tabela: `public.falhas`

Novos campos adicionados para suportar o fluxo híbrido:

| Campo               | Tipo      | Descrição                                                    |
|---------------------|-----------|--------------------------------------------------------------|
| `status_completude` | `BOOLEAN` | `false` = bug incompleto, precisa enriquecimento             |
| `enviado_para_dev`  | `BOOLEAN` | `true` = bug já foi notificado/enviado ao desenvolvedor      |
| `enviado_em`        | `TIMESTAMP` | Data/hora em que foi enviado ao Dev                        |
| `suite_id`          | `UUID`    | Vínculo com a suíte onde o bug foi encontrado                |
| `evidencia_url`     | `TEXT`    | Link para screenshot, vídeo ou log                           |
| `bloqueante`        | `BOOLEAN` | Se bloqueia a execução (auto-definido para `Crítico`)       |
| `ambiente`          | `TEXT`    | Ex: UAT, Homologação, Produção                               |

---

## 🔔 Sistema de Notificações

### Badge de Notificação

Localizado no **header da tela Execution**, ao lado dos filtros:

```tsx
<button onClick={onOpenBugsTab}>
  <Bell size={18} />
  Bugs Pendentes
  {pendingBugsCount > 0 && (
    <span className="badge-counter">
      {pendingBugsCount}
    </span>
  )}
</button>
```

**Comportamento:**
- Badge **pulsa** em vermelho quando `pendingBugsCount > 0`
- Contador é atualizado em **tempo real** via Supabase Realtime
- Ao clicar, navega para a aba **Bugs**

---

## 🧮 Contagem de Bugs Pendentes

### Query SQL

```sql
SELECT COUNT(*) 
FROM public.falhas
WHERE projeto_id = :activeProjectId
  AND status_completude = false;
```

### Implementação no Frontend

```typescript
useEffect(() => {
  if (!activeProjectId) {
    setPendingBugsCount(0);
    return;
  }

  const fetchPendingBugs = async () => {
    const { count, error } = await supabase
      .from('falhas')
      .select('*', { count: 'exact', head: true })
      .eq('projeto_id', activeProjectId)
      .eq('status_completude', false);

    if (!error && count !== null) {
      setPendingBugsCount(count);
    }
  };

  fetchPendingBugs();

  // Realtime subscription
  const channel = supabase
    .channel('pending-bugs-execution')
    .on('postgres_changes', { 
      event: '*', 
      schema: 'public', 
      table: 'falhas',
      filter: `projeto_id=eq.${activeProjectId}`
    }, () => {
      fetchPendingBugs();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [activeProjectId]);
```

---

## 🎨 Interface: Modal de Registro Rápido

### Componentes

1. **Trigger Button** (no painel de edição da suíte)
   ```tsx
   <button onClick={() => setShowQuickBugModal(true)}>
     <BugIcon size={16} />
     🐛 Reportar Bug Rápido
   </button>
   ```

2. **Modal** (overlay fullscreen)
   - Campo de texto: **Título do Bug** (obrigatório)
   - Botões de severidade: **Crítico** 🔴, **Alto** 🟠, **Médio** 🟡, **Baixo** 🟢
   - Dica: "Pressione **Enter** para salvar rapidamente"
   - Informação: Explica que o bug será salvo com dados mínimos

3. **Validação**
   - Botão "Salvar" desabilitado se `titulo.trim() === ''`
   - Atalho de teclado: **Enter** para salvar

---

## 🔗 Integração com Aba Bugs

A aba **Bugs** deve implementar:

1. **Filtro de Status de Completude**
   - Toggle: "Mostrar apenas bugs incompletos"
   - Filtro padrão: `status_completude = false`

2. **Badge Visual**
   - Bugs com `status_completude = false` exibem badge vermelho "⚠️ INCOMPLETO"

3. **Formulário de Enriquecimento**
   - Ao clicar em um bug incompleto, abrir modal/painel com todos os campos
   - Botão: "Marcar como Completo" → atualiza `status_completude = true`

4. **Validação de Completude**
   - Não permitir marcar como completo se campos essenciais estiverem vazios:
     - `descricao` (mínimo 20 caracteres)
     - `categoria`
     - `responsavel`

---

## 📊 Impacto nos KPIs

### Health Score

Bugs **incompletos** ainda contam para o cálculo do Health Score:

```sql
Health Score = (Passou / (Passou + Falhou + Bloqueado)) * 100
```

**Motivo:** O bug existe e impacta a qualidade, mesmo que as informações estejam incompletas.

### BUCT DFX (Densidade de Defeitos)

```sql
BUCT DFX = (Total de Bugs / Total de CTs Executados) * 100
```

Bugs rápidos são contabilizados imediatamente.

### MTTR (Mean Time to Resolution)

**Cálculo começa** quando `status_completude = true` (bug enriquecido).

**Motivo:** O Dev só começa a trabalhar com informações completas.

---

## 🚀 Benefícios do Sistema

| Benefício                  | Descrição                                                    |
|---------------------------|--------------------------------------------------------------|
| ⚡ **Velocidade**          | QA registra bugs em < 10 segundos durante execução           |
| 🎯 **Contexto Preservado** | Não interrompe o fluxo de execução de testes                 |
| 🔔 **Zero Esquecimento**   | Notificações garantem que bugs sejam enriquecidos depois    |
| 📈 **KPIs Precisos**       | Bugs são contabilizados imediatamente nos dashboards        |
| 🤝 **Melhor Comunicação**  | Bugs completos chegam ao Dev com todas as informações       |

---

## 🧪 Casos de Uso

### Caso 1: Bug Crítico em Produção

1. QA encontra bug **bloqueante** durante execução em Produção
2. Clica em "Reportar Bug Rápido"
3. Título: "Sistema trava ao processar pagamento"
4. Severidade: **Crítico** 🔴
5. Salva → Bug automaticamente marcado como `bloqueante = true`
6. Após finalizar execução, vai na aba Bugs e enriquece com:
   - Passos detalhados para reproduzir
   - Evidência: link para vídeo do erro
   - Responsável: Dev Backend
   - Envia para o Dev

### Caso 2: Bug Menor de UI

1. QA nota problema visual (botão desalinhado)
2. Registra rápido: "Botão Login desalinhado na tela"
3. Severidade: **Baixo** 🟢
4. Continua execução
5. Ao final do dia, enriquece todos os bugs de UI de uma vez

---

## 🔧 Manutenção e Monitoramento

### Métricas a Acompanhar

1. **Taxa de Enriquecimento**
   ```sql
   (Bugs com status_completude = true / Total de Bugs) * 100
   ```
   **Meta:** > 90% em 24h

2. **Tempo Médio para Enriquecer**
   ```sql
   AVG(updated_at - created_at) 
   WHERE status_completude = true
   ```
   **Meta:** < 4 horas

3. **Bugs Abandonados**
   ```sql
   COUNT(*) 
   WHERE status_completude = false 
     AND created_at < NOW() - INTERVAL '7 days'
   ```
   **Meta:** 0

---

## 📝 Checklist de Implementação

### ✅ Backend (SQL)
- [x] Adicionar coluna `status_completude` à tabela `falhas`
- [x] Adicionar coluna `enviado_para_dev` à tabela `falhas`
- [x] Adicionar coluna `enviado_em` à tabela `falhas`
- [x] Criar índice em `status_completude` para performance
- [x] Script de migração criado: `migration_add_bug_tracking.sql`

### ✅ Frontend - Execution
- [x] Botão "Reportar Bug Rápido" no painel de edição
- [x] Modal de registro rápido (título + severidade)
- [x] Função `handleQuickBugSave()`
- [x] Badge de notificações com contador
- [x] Subscription realtime para atualizar contador
- [x] Navegação para aba Bugs via prop `onOpenBugsTab`

### 🔲 Frontend - Bugs (Pendente)
- [ ] Filtro "Bugs Incompletos"
- [ ] Badge visual "⚠️ INCOMPLETO" em bugs com `status_completude = false`
- [ ] Modal/painel de enriquecimento
- [ ] Botão "Marcar como Completo"
- [ ] Validação de campos obrigatórios antes de marcar como completo

### 🔲 Documentação (Pendente)
- [x] Documentação técnica (este arquivo)
- [ ] Tutorial em vídeo para os QAs
- [ ] FAQ: Perguntas frequentes sobre o sistema

---

## 🎓 Treinamento para QAs

### Mensagem Chave

> "Registre agora, complete depois. O sistema lembra você!"

### Fluxo Recomendado

1. **Durante a execução:** Registre apenas título + severidade
2. **Após a execução:** Acesse a aba Bugs e enriqueça todos de uma vez
3. **Antes de enviar ao Dev:** Certifique-se que `status_completude = true`

---

## 🔒 Regras de Negócio

1. **Bugs Críticos → Bloqueantes**
   - Severidade "Crítico" define automaticamente `bloqueante = true`

2. **Envio ao Dev → Completude Obrigatória**
   - Não permitir `enviado_para_dev = true` se `status_completude = false`

3. **Reabrir Bug → Reset de Completude**
   - Se bug é reaberto após fechamento, exigir nova validação de completude

4. **Auditoria**
   - Manter log de quem criou, enriqueceu e enviou cada bug
   - Usar `created_at`, `updated_at`, `enviado_em` para rastreabilidade

---

## 🏆 Melhores Práticas

### Para QAs

1. ✅ Registre bugs **imediatamente** quando encontrar
2. ✅ Use títulos **descritivos** (não genéricos como "Erro no sistema")
3. ✅ Enriqueça bugs **no mesmo dia** (máximo 24h)
4. ✅ Adicione **evidências visuais** sempre que possível
5. ✅ Classifique severidade **corretamente** (impacta priorização)

### Para Devs

1. ✅ Só trabalhe em bugs com `status_completude = true`
2. ✅ Peça ao QA para enriquecer se algo não estiver claro
3. ✅ Atualize o status do bug conforme progresso
4. ✅ Solicite re-teste quando corrigir

---

## 📞 Suporte

Para dúvidas ou sugestões sobre o sistema de registro rápido de bugs:

- **Documentação Técnica:** `docs/CONTROLE_FALHAS_KPI.md`
- **Issues:** Reportar problemas no sistema de bugs via GitHub/Jira
- **Contato:** Time de Qualidade QA Nexus

---

**Versão:** 1.0  
**Data:** 2026-02-11  
**Autor:** QA Nexus Team
