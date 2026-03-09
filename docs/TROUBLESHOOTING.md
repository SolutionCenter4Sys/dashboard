# 🔍 Guia de Diagnóstico - Bugs no Sistema

## Se algo não estiver funcionando, siga este guia:

---

## 1️⃣ **Verificar Console do Navegador**

1. Abra o dashboard
2. Pressione **F12** (ou Ctrl+Shift+I)
3. Vá na aba **Console**
4. Procure por erros em vermelho

### **Erros Comuns:**

**A. "Cannot read property 'ambiente' of undefined"**
```
Solução: Execute o script SQL
scripts/fix_falhas_columns.sql
```

**B. "Failed to fetch" ou "Network Error"**
```
Solução: Verifique se o backend está rodando
```

**C. "Uncaught TypeError..."**
```
Solução: Limpe o cache
Ctrl + Shift + R (hard reload)
```

---

## 2️⃣ **Verificar Se as Migrations Rodaram**

### No Supabase SQL Editor:

```sql
-- Verificar colunas da tabela falhas
SELECT column_name 
FROM information_schema.columns
WHERE table_name = 'falhas' 
  AND table_schema = 'public'
ORDER BY ordinal_position;
```

**Deve mostrar:**
- suite_id
- evidencia_url
- bloqueante
- ambiente
- status_completude ⚠️ IMPORTANTE
- enviado_para_dev
- enviado_em
- updated_at
- resolved_at

**Se faltar alguma, execute:**
```sql
-- scripts/fix_falhas_columns.sql
```

---

## 3️⃣ **Verificar Se o Modal Abre**

### Teste:
1. Vá para **Execution**
2. Selecione uma suíte (clique em "Editar execução")
3. Procure o botão **"🐛 Reportar Bug Rápido"**
4. Clique no botão

**Comportamento esperado:**
- Modal grande abre (dividido em 2 colunas)
- Lado esquerdo: Formulário
- Lado direito: Lista de bugs

**Se não abrir:**
- Abra o console (F12)
- Veja se há erro JavaScript
- Me envie o erro

---

## 4️⃣ **Verificar Validação de Execução**

### Teste:
1. Tela **Execution**
2. Selecione uma suíte
3. Digite:
   - Total Executado: **30**
   - Passou: **28**
   - N/A: **5**

**Comportamento esperado:**
- Alerta vermelho aparece
- Mensagem: "Sobram 3 CTs"
- Botão Salvar fica **cinza e desabilitado**

**Se não aparecer o alerta:**
- Me envie print da tela

---

## 5️⃣ **Problemas com o Servidor**

### Se o npm run dev não inicia:

```powershell
# Limpar cache
cd frontend
Remove-Item -Recurse -Force node_modules
Remove-Item -Recurse -Force .vite
npm install
npm run dev
```

---

## 6️⃣ **Verificar Versão dos Arquivos**

### Verifique se os arquivos foram salvos:

```
frontend/src/pages/Execution.tsx
  - Linha 78: const [bugsList, setBugsList] = useState...
  - Linha 371: const handleAddBugToList = () => {
  - Linha 394: const handleSaveAllBugs = async () => {
```

**Se não encontrar essas linhas:**
- Os arquivos não foram salvos corretamente
- Me avise para eu salvar novamente

---

## 📞 **Me Envie:**

Para eu ajudar melhor, me envie:

1. ✅ **Print do erro** (se houver)
2. ✅ **Console do navegador** (F12 → Console)
3. ✅ **O que especificamente não funciona:**
   - [ ] Modal não abre
   - [ ] Modal abre mas não tem a lista
   - [ ] Botão + não adiciona
   - [ ] Botão Salvar não funciona
   - [ ] Validação não bloqueia
   - [ ] Outro: _____________

---

**Aguardando seu retorno com mais detalhes!** 🔍
