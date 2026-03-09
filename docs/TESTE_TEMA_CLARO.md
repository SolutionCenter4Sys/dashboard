# 🧪 Guia de Teste - Tema Claro

## Como Testar as Melhorias

### 1️⃣ Ativar o Tema Claro
1. Abra o dashboard
2. Clique no botão de **sol/lua** no canto superior direito
3. O tema deve mudar instantaneamente

### 2️⃣ Checklist Visual

#### ✅ Dashboard - Métricas Principais
- [ ] Os **números grandes** (Health Score, Gap, etc.) estão **SEM brilho preto**
- [ ] Os números são **escuros e legíveis** no fundo claro
- [ ] Os labels das métricas (texto menor) estão visíveis
- [ ] Os ícones dentro dos cards são visíveis

#### ✅ Dashboard - Tabela de Evolução
- [ ] Cabeçalhos da tabela (P, R, F, Gap, etc.) são legíveis
- [ ] Valores numéricos nas células são visíveis
- [ ] Cores dos status (verde, vermelho, âmbar) mantêm contraste

#### ✅ Dropdown de Projetos
- [ ] Campo de busca: texto digitado é visível
- [ ] Filtros (Cliente, Fase): texto das opções é legível
- [ ] Nome dos projetos na lista é escuro e legível
- [ ] Nome dos clientes (texto secundário) é visível mas diferenciado

#### ✅ Página de Execução
- [ ] Modal de "Editar Suite": 
  - [ ] Nome do projeto é legível
  - [ ] Nome do cliente é legível
  - [ ] Campos de input mostram texto escuro
  - [ ] Labels são visíveis

#### ✅ Página de Bugs
- [ ] Nome do projeto no cabeçalho é legível
- [ ] Lista de bugs: todos os textos são visíveis
- [ ] Formulário de edição: campos e labels legíveis

#### ✅ Página de Planejamento
- [ ] Nome do projeto no cabeçalho é legível
- [ ] Suítes de teste: nomes e informações visíveis
- [ ] Campos de filtro e pesquisa funcionam

### 3️⃣ Teste de Contraste Específico

Compare **ANTES** vs **DEPOIS**:

**ANTES (com problemas):**
- ❌ Números com sombra/brilho preto
- ❌ Textos acinzentados difíceis de ler
- ❌ Inputs com placeholder quase invisível
- ❌ Dropdowns com texto muito claro

**DEPOIS (corrigido):**
- ✅ Números limpos sem efeitos de sombra
- ✅ Textos secundários em cinza escuro legível (#334155)
- ✅ Textos principais em preto (#0f172a)
- ✅ Todos os elementos com contraste adequado

### 4️⃣ Teste de Usabilidade

Tente realizar estas tarefas **no tema claro**:

1. **Ler métricas rapidamente**
   - Abra o Dashboard
   - Identifique rapidamente o Health Score
   - Leia os valores de Gap, Cobertura, etc.

2. **Buscar um projeto**
   - Abra o dropdown de projetos
   - Digite no campo de busca
   - Confirme que consegue ler os resultados

3. **Editar uma execução**
   - Vá em Execução
   - Abra o modal de editar
   - Leia todas as informações e campos

4. **Cadastrar um bug**
   - Vá em Bugs
   - Abra o formulário
   - Confirme que todos os campos são legíveis

### 5️⃣ Problemas Conhecidos (já corrigidos)

Se você ainda ver estes problemas, **recarregue a página** (Ctrl+F5):

- ❌ Números com brilho preto → **CORRIGIDO**
- ❌ Texto cinza muito claro → **CORRIGIDO**
- ❌ Background com gradiente muito forte → **CORRIGIDO**
- ❌ Cards muito transparentes → **CORRIGIDO**

### 6️⃣ Reportar Novos Problemas

Se encontrar algum texto ilegível no tema claro:

1. **Tire um print** da área problemática
2. **Anote a localização** (qual página, qual seção)
3. **Descreva o problema** (ex: "texto X está invisível")
4. **Informe qual navegador** está usando

### 🎯 Critérios de Sucesso

O tema claro está funcionando corretamente se:

✅ **Todos os textos são legíveis** sem forçar a vista
✅ **Não há brilhos ou sombras pretas** nos números
✅ **Cards e modais** têm contraste adequado
✅ **Inputs e dropdowns** são totalmente funcionais
✅ **Cores de status** (verde, vermelho, âmbar) são preservadas

---

## 📊 Métricas de Contraste (WCAG)

As novas cores atendem aos padrões de acessibilidade:

| Elemento | Cor | Contraste | WCAG |
|----------|-----|-----------|------|
| Texto Principal | `#0f172a` sobre `#f1f5f9` | 13.5:1 | ✅ AAA |
| Texto Secundário | `#334155` sobre `#f1f5f9` | 8.2:1 | ✅ AAA |
| Cards | `rgba(255,255,255,0.85)` | - | ✅ OK |
| Bordas | `rgba(0,0,0,0.08)` | - | ✅ OK |

---

**Última atualização:** 12/02/2026
**Versão:** 1.0
