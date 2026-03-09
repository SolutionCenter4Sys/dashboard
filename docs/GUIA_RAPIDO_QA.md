# 🚀 Guia Rápido: Como Usar o Sistema de Registro Rápido de Bugs

## Para QAs: 3 Passos Simples

---

## 📍 **Passo 1: Encontrou um bug? Registre AGORA!**

### Durante a Execução:

1. Você está testando uma suíte na tela **Execution**
2. Encontrou um bug? **NÃO PARE** para preencher um formulário longo!
3. Clique no botão vermelho **🐛 Reportar Bug Rápido**
4. Preencha apenas:
   - **Título:** Ex: "Botão login não responde ao clique"
   - **Severidade:** Crítico / Alto / Médio / Baixo
5. Pressione **Enter** ou clique em **"Salvar e Continuar"**

✅ **Pronto! Bug registrado em < 10 segundos**

---

## 🔔 **Passo 2: Veja Quantos Bugs Ficaram Pendentes**

### No Header da Tela Execution:

- **Badge "Bugs Pendentes"** com um número vermelho
- Esse número mostra quantos bugs você registrou rapidamente e ainda não completou
- O número atualiza **automaticamente** em tempo real

**Exemplo:**
```
🔔 Bugs Pendentes  [3]
```
👆 Você tem 3 bugs que precisam ser enriquecidos!

---

## 📝 **Passo 3: Complete os Bugs (Enriquecimento)**

### Quando Terminar a Execução:

1. Clique no badge **"Bugs Pendentes"**
2. Você será levado para a aba **Bugs**
3. O card **"⚠️ Pendentes Enriquecimento"** mostra quantos bugs precisam ser completados
4. **Clique no card** para filtrar apenas os bugs incompletos
5. Para cada bug incompleto (marcado com **⚠️ INCOMPLETO** na tabela):
   - Clique no ícone de **Editar** (lápis)
   - Preencha os campos adicionais:
     - **Descrição Detalhada** (mínimo 20 caracteres)
       - Como reproduzir o bug
       - O que você esperava ver
       - O que aconteceu
     - **Evidência:** Link para print, vídeo ou log
     - **Ambiente:** UAT, Homologação, Produção
     - **Bloqueante?** Marque se o bug impede a execução
   - O formulário mostra se o bug está **completo** ou **incompleto**
   - Clique em **"Atualizar"**

✅ **Bug agora está completo e pronto para o Dev!**

---

## 💡 Dicas de Ouro

### ⏱️ **Quando Registrar Rápido?**
- Durante a execução de testes
- Quando você precisa manter o foco
- Quando o bug é simples e você quer ganhar tempo

### 📸 **Sempre Adicione Evidências!**
- Screenshots são essenciais
- Use ferramentas como:
  - **Windows:** Ferramenta de Captura (Win + Shift + S)
  - **Print Screen** + colar no Paint
  - **Gravação de tela:** OBS, ShareX, Loom
- Salve no Google Drive / OneDrive / S3
- Cole o link no campo **Evidência**

### 🎯 **Boas Práticas para Descrição**

**❌ Descrição Ruim:**
```
"Erro no sistema"
```

**✅ Descrição Boa:**
```
Passos para reproduzir:
1. Acessar tela de Login
2. Digitar email válido: test@example.com
3. Digitar senha: 123456
4. Clicar em "Entrar"

Esperado: Sistema redireciona para Dashboard
Observado: Tela fica congelada, botão não responde

Navegador: Chrome 120
Sistema: Windows 11
```

### 🚫 **Bugs Bloqueantes**

Marque como **bloqueante** quando:
- ✅ Impede a execução de outros testes
- ✅ Crash do sistema
- ✅ Perda de dados
- ✅ Funcionalidade crítica quebrada

**NÃO** marque como bloqueante:
- ❌ Bugs visuais (desalinhamento, cores)
- ❌ Bugs de baixa severidade
- ❌ Bugs que têm workaround

---

## 🎬 Exemplo Prático

### Cenário: Você está testando a tela de Pagamento

**1. Durante a Execução (10h30):**
```
🐛 Reportar Bug Rápido
Título: "Botão Confirmar Pagamento não responde"
Severidade: Crítico
[Enter]
```
✅ Bug BUG-042 registrado!

**Você continua testando...** ⏩

**2. Final do Dia (17h00):**
```
🔔 Clica em "Bugs Pendentes [5]"
```

**3. Aba Bugs:**
```
⚠️ Pendentes Enriquecimento: 5
[Clica no card para filtrar]
```

**4. Enriquece BUG-042:**
```
✏️ Editar Bug

Descrição:
"Passos:
1. Adicionar produto ao carrinho
2. Ir para checkout
3. Preencher dados do cartão
4. Clicar em 'Confirmar Pagamento'

Esperado: Pagamento processado, exibe mensagem de sucesso
Observado: Botão não responde, nada acontece

Console do navegador: 
TypeError: Cannot read property 'amount' of undefined
at processPayment (checkout.js:42)"

Evidência: https://drive.google.com/file/d/xxx

Ambiente: UAT

☑️ Bloqueante: SIM

[Atualizar]
```
✅ Bug agora está completo!

**Badge atualiza:** 🔔 Bugs Pendentes **[4]**

---

## ❓ Perguntas Frequentes (FAQ)

### **Q: E se eu esquecer de enriquecer um bug?**
**A:** O badge vai continuar mostrando o contador. Ele não vai sumir até você completar! 😊

### **Q: Posso registrar vários bugs rápidos de uma vez?**
**A:** Sim! Registre quantos quiser. O sistema conta todos e você pode enriquecer depois em lote.

### **Q: O que acontece se eu não preencher a descrição com 20 caracteres?**
**A:** O bug não será marcado como completo. O sistema vai te avisar visualmente com um card amarelo.

### **Q: E se o Dev pedir mais informações sobre um bug?**
**A:** Você pode editar o bug a qualquer momento na aba Bugs e adicionar mais detalhes!

### **Q: Bugs completos também aparecem na aba Bugs?**
**A:** Sim! Desative o filtro clicando novamente no card "Pendentes Enriquecimento" para ver todos os bugs.

### **Q: O que significa "Bloqueante"?**
**A:** Um bug bloqueante **impede** a execução de outros testes. Marque apenas se for realmente crítico!

---

## 🎯 Checklist Diário para QAs

### ☀️ **Início do Dia**
- [ ] Verificar badge de bugs pendentes do dia anterior
- [ ] Se houver pendentes, enriquecer antes de começar novos testes

### 🧪 **Durante a Execução**
- [ ] Encontrou bug? Registrar IMEDIATAMENTE com "Reportar Bug Rápido"
- [ ] NÃO parar para preencher formulário completo
- [ ] Continuar execução

### 🌙 **Final do Dia**
- [ ] Verificar badge "Bugs Pendentes"
- [ ] Clicar no badge para ir à aba Bugs
- [ ] Ativar filtro "Pendentes Enriquecimento"
- [ ] Enriquecer TODOS os bugs do dia
- [ ] Confirmar que badge está em **[0]**

---

## 🏆 Meta do Time QA

### **Objetivo: Taxa de Enriquecimento > 90% em 24h**

```
Taxa de Enriquecimento = (Bugs Completos / Total de Bugs) × 100
```

**Metas:**
- 🥇 **Ouro:** 100% de bugs enriquecidos no mesmo dia
- 🥈 **Prata:** > 95% enriquecidos em 24h
- 🥉 **Bronze:** > 90% enriquecidos em 24h

**Acompanhamento:**
- O card "Pendentes Enriquecimento" mostra o número em tempo real
- Se ficar amarelo pulsante por mais de 24h, alguém do time precisa agir!

---

## 📞 Precisa de Ajuda?

- **Documentação Completa:** `docs/QUICK_BUG_REPORT.md`
- **Problemas Técnicos:** Contate o time de Dev
- **Dúvidas sobre o Processo:** Fale com o líder de QA

---

**Lembre-se:** Este sistema foi criado para **ECONOMIZAR SEU TEMPO** e garantir que **NENHUM BUG SEJA ESQUECIDO**! 🚀

Use e abuse do registro rápido durante a execução. Seu eu do futuro vai agradecer! 😊
