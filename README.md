# 📊 Dashboard QA - Sistema de Gestão de Qualidade

Sistema profissional de gestão e acompanhamento de testes de software, com dashboards interativos, métricas em tempo real e gestão completa de projetos QA.

---

## 🚀 Características

- ✅ **Dashboard Interativo** - KPIs e métricas em tempo real
- ✅ **Gestão de Projetos** - Controle completo de projetos e clientes
- ✅ **Suítes de Teste** - Organização de casos de teste
- ✅ **Execução Diária** - Registro e acompanhamento de execuções
- ✅ **Gestão de Bugs** - Cadastro e tracking de falhas
- ✅ **Autenticação** - Sistema seguro com Supabase Auth
- ✅ **Gestão de Usuários** - Criar, editar e excluir usuários (Admin)
- ✅ **E-mails Automáticos** - Envio de credenciais por e-mail (Resend)
- ✅ **Tempo Real** - Atualizações instantâneas
- ✅ **Responsivo** - Funciona em desktop e mobile

---

## 🛠️ Tecnologias

### Frontend
- **React 19** - Framework UI
- **TypeScript** - Tipagem estática
- **Vite** - Build tool
- **TailwindCSS** - Estilização
- **Recharts** - Gráficos
- **React Router** - Navegação
- **i18next** - Internacionalização

### Backend
- **Supabase** - Backend as a Service
- **PostgreSQL** - Banco de dados
- **Row Level Security** - Segurança

---

## 📁 Estrutura do Projeto

```
dashboard-qa/
├── backend/           # Scripts SQL e configurações
├── docs/             # Documentação completa
├── frontend/         # Aplicação React
│   ├── src/
│   │   ├── components/   # Componentes React
│   │   ├── contexts/     # Contextos (Auth, Data, Theme)
│   │   ├── pages/        # Páginas da aplicação
│   │   └── ...
│   └── package.json
├── scripts/          # Scripts utilitários
└── ...
```

---

## 🚀 Como Executar

### Pré-requisitos

- Node.js 18+ instalado
- NPM ou Yarn
- Conta no Supabase (gratuita)

### 1. Instalar Dependências

```bash
cd frontend
npm install
```

### 2. Configurar Supabase

Crie um arquivo `.env` na pasta `frontend/` com suas credenciais:

```env
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon

# Opcional: Para criar usuários via Dashboard (apenas Admins)
# Obtenha em: Settings > API > service_role key
VITE_SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
```

**⚠️ IMPORTANTE:** 
- A `service_role` key é opcional
- Use apenas se quiser criar usuários pelo Dashboard
- **NUNCA** compartilhe essa chave (tem acesso total ao banco)
- O arquivo `.env` já está no `.gitignore`

### 3. Executar o Banco de Dados

Execute os scripts SQL no painel do Supabase na seguinte ordem:

1. `backend/schema.sql` - Estrutura do banco
2. `supabase_setup.sql` - Configuração de autenticação e RLS

### 4. Popular com Dados de Demo (Opcional)

Execute no painel SQL do Supabase:

```bash
# Copie e execute o conteúdo de:
seed-demo-1mes.sql
```

Veja instruções detalhadas em: `COMO_EXECUTAR_SEED.md`

### 5. Iniciar o Servidor

```bash
npm run dev
```

Acesse: **http://localhost:5173**

---

## 📚 Documentação

### Guias Principais
- **`README.md`** - Guia principal do projeto (você está aqui!)
- **`SEGURANCA_CRIACAO_USUARIOS.md`** - 🔐 Documentação completa de segurança e criptografia
- **`docs/SUPABASE_SIMPLES.md`** - Guia completo do Supabase
- **`DOCUMENTACAO_BANCO_DADOS.md`** - Schema completo do banco de dados

### Dados e Seeds
- **`COMO_EXECUTAR_SEED.md`** - Como popular dados de demonstração
- **`DADOS_DEMONSTRACAO.md`** - Descrição dos dados de demo
- **`seed-demo-1mes.sql`** - Script SQL para dados de 1 mês

### Manutenção
- **`PLANO_LIMPEZA.md`** - Guia de limpeza do projeto
- **`RELATORIO_LIMPEZA.md`** - Relatório da última limpeza
- **`LIMPEZA_COMPLETA.md`** - Histórico de otimizações

### Usuários e Permissões
- **`HABILITAR_CRIACAO_USUARIOS.md`** - Como configurar criação de usuários
- **`GUIA_RAPIDO_CRIACAO_USUARIOS.md`** - Guia rápido (3 passos)

---

## 👥 Perfis de Usuário

O sistema possui 3 níveis de acesso:

### 👑 Admin
- Acesso total ao sistema
- Cria e gerencia usuários
- Gerencia projetos e clientes
- Deleta dados

### 👨‍💼 Supervisor
- Acesso a projetos específicos
- Cria suítes de teste
- Importa bugs
- Visualiza relatórios

### 👤 User QA
- Acesso a projetos atribuídos
- Reporta execuções
- Cadastra bugs
- Visualiza dashboards

---

## 📊 Funcionalidades

### Dashboard Principal
- KPIs em tempo real
- Gráficos de execução
- Distribuição de status
- Alertas de bugs críticos

### Gestão de Projetos
- Cadastro de clientes
- Criação de projetos
- Acompanhamento de prazos
- Status e fases

### Suítes de Teste
- Organização de casos de teste
- Datas de início e fim
- Status de progresso
- Total de CTs por suíte

### Execução de Testes
- Registro diário de execuções
- Planejamento vs executado
- Status detalhados (passado, falha, bloqueado, etc)
- Histórico completo

### Gestão de Bugs
- Cadastro com markdown
- Severidade e prioridade
- Status e responsável
- Filtros e pesquisa

---

## 🔐 Segurança

### Autenticação e Criptografia

O Dashboard QA implementa **segurança de nível empresarial** com as seguintes camadas:

#### 1. **Criptografia Automática de Senhas**
- ✅ **Bcrypt** com cost factor 10 (padrão da indústria)
- ✅ **Salt único** gerado automaticamente para cada senha
- ✅ **Hash irreversível** - senhas NUNCA armazenadas em texto claro
- ✅ Mesmo padrão usado por: GitHub, Dropbox, Facebook

#### 2. **Autenticação Segura**
- ✅ Supabase Auth (baseado em GoTrue)
- ✅ JWT tokens com expiração
- ✅ Sessões seguras com refresh automático
- ✅ Email confirmado automaticamente na criação

#### 3. **Controle de Acesso**
- ✅ **Row Level Security (RLS)** no PostgreSQL
- ✅ Políticas baseadas em roles (Admin, Supervisor, User QA)
- ✅ Validação de permissões em todas as operações
- ✅ Triggers automáticos para sincronização

#### 4. **Proteção de Dados**
- ✅ Service Role Key protegida por variáveis de ambiente
- ✅ Nunca exposta no código ou git
- ✅ Validação de formato de email
- ✅ Senhas fortes (7 caracteres: maiúsculas, minúsculas, números, especiais)
- ✅ Proteção de conta Master Admin (não pode ser editada/excluída)
- ✅ Dupla confirmação para exclusão de usuários

#### 5. **Conformidade**
- ✅ **OWASP** (Open Web Application Security Project)
- ✅ **NIST SP 800-63B** (Digital Identity Guidelines)
- ✅ **LGPD** (Lei Geral de Proteção de Dados - Brasil)
- ✅ **GDPR** (General Data Protection Regulation - Europa)

### Como Funciona a Criação de Usuários?

1. **Admin cria usuário** no Dashboard → email + role
2. **Sistema gera senha forte** (7 caracteres: maiúsculas, minúsculas, números, especiais)
3. **Enviado para Supabase Auth** via Service Role Key
4. **Bcrypt criptografa** automaticamente (hash + salt)
5. **Armazenado no banco** apenas o hash (nunca a senha)
6. **E-mail automático enviado** para o usuário com credenciais (via Resend)
7. **Senha exibida uma única vez** ao admin (backup)
8. **Usuário faz login** - sistema compara hash

**📚 Documentação completa:**
- [`SEGURANCA_CRIACAO_USUARIOS.md`](./SEGURANCA_CRIACAO_USUARIOS.md) - Detalhes de segurança
- [`email-templates/GUIA_RESEND.md`](./email-templates/GUIA_RESEND.md) - Configurar e-mails automáticos

### Exemplo de Hash Armazenado

```
Senha original: B9#kLm3 (NUNCA armazenada)
                     ↓
Hash bcrypt no banco: $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
                      │  │  │  └─ Hash irreversível (31 caracteres)
                      │  │  └─ Salt único (22 caracteres)
                      │  └─ Cost Factor (10 = 1024 iterações)
                      └─ Algoritmo (2a = bcrypt)
```

### Service Role Key

**⚠️ IMPORTANTE:** A Service Role Key é necessária apenas se você quiser **criar usuários diretamente pelo Dashboard**.

**Configuração:**
```env
# frontend/.env
VITE_SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
```

**Onde obter:**
- Painel Supabase → Settings → API → Project API keys → `service_role` key

**Segurança:**
- ❌ **NUNCA** compartilhe esta chave
- ❌ **NUNCA** commit no git (já está no `.gitignore`)
- ✅ Usar apenas em ambiente controlado
- ✅ Tem acesso total ao banco (bypassa RLS)

---

## 👥 Gestão de Usuários

O Dashboard QA possui um sistema completo de gestão de usuários para Admins:

### ✅ Funcionalidades Disponíveis

#### 1. **Criar Usuário**
- Gera senha segura automaticamente (7 caracteres fortes)
- Envia e-mail com credenciais (Resend API)
- Criptografia bcrypt no banco
- Validação de e-mail duplicado

#### 2. **Editar Usuário** ✨ NOVO
- Alterar e-mail (atualiza login)
- Alterar perfil (User QA, Supervisor, Admin)
- Resetar senha (opcional, envia e-mail automático)
- Proteção de conta Master Admin

#### 3. **Excluir Usuário** 🗑️ NOVO
- Exclusão permanente do banco de dados
- Remove de `auth.users` E `public.profiles`
- Dupla confirmação de segurança
- Proteção de conta Master Admin

### 📚 Documentação Detalhada

- **[`GUIA_EDITAR_EXCLUIR_USUARIOS.md`](./GUIA_EDITAR_EXCLUIR_USUARIOS.md)** - Guia passo a passo para usuários
- **[`DOCUMENTACAO_TECNICA_EDICAO_EXCLUSAO.md`](./DOCUMENTACAO_TECNICA_EDICAO_EXCLUSAO.md)** - Documentação técnica completa
- **[`RESUMO_SISTEMA_USUARIOS.md`](./RESUMO_SISTEMA_USUARIOS.md)** - Visão geral do sistema

### 🔧 Configuração Necessária

Para usar o sistema completo de gestão de usuários, configure:

1. **Service Role Key** (obrigatória)
```env
VITE_SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
```

2. **Resend API Key** (opcional, para e-mails automáticos)
```env
VITE_RESEND_API_KEY=sua_resend_api_key
```

Veja o guia completo: [`email-templates/GUIA_RESEND.md`](./email-templates/GUIA_RESEND.md)

---

## 🎨 Temas

- Modo Claro
- Modo Escuro
- Alternância automática

---

## 🌍 Idiomas

- Português (pt-BR)
- Inglês (en)

---

## 📦 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev

# Build de produção
npm run build

# Preview do build
npm run preview

# Linter
npm run lint
```

---

## 🧹 Manutenção

### Limpar node_modules

```bash
cd frontend
rm -rf node_modules
npm install
```

### Atualizar Dependências

```bash
npm update
```

### Verificar Vulnerabilidades

```bash
npm audit
npm audit fix
```

---

## 🐛 Troubleshooting

### Servidor não inicia
1. Verifique se as dependências estão instaladas
2. Confirme se o arquivo `.env` existe
3. Verifique se a porta 5173 está livre

### Dados não aparecem
1. Confirme que executou os scripts SQL
2. Verifique as credenciais do Supabase
3. Confira as políticas RLS no Supabase

### Erro de autenticação
1. Verifique o email e senha
2. Confirme que o usuário existe no Supabase
3. Verifique se o perfil foi criado na tabela `profiles`

---

## 📈 Roadmap

- [ ] Exportação de relatórios em PDF
- [ ] Integração com Jira
- [ ] Notificações por email
- [ ] API REST para integrações
- [ ] App mobile

## 📚 Documentação

### Documentação de Usuário:
- [`GUIA_EDITAR_EXCLUIR_USUARIOS.md`](./GUIA_EDITAR_EXCLUIR_USUARIOS.md) - Guia completo de gestão de usuários
- [`email-templates/GUIA_RESEND.md`](./email-templates/GUIA_RESEND.md) - Configurar envio automático de e-mails
- [`VALIDACAO_CRIACAO_USUARIOS.md`](./VALIDACAO_CRIACAO_USUARIOS.md) - Checklist de validação

### Documentação Técnica:
- [`DOCUMENTACAO_TECNICA_EDICAO_EXCLUSAO.md`](./DOCUMENTACAO_TECNICA_EDICAO_EXCLUSAO.md) - Documentação técnica completa
- [`SEGURANCA_CRIACAO_USUARIOS.md`](./SEGURANCA_CRIACAO_USUARIOS.md) - Segurança e criptografia
- [`RESUMO_SISTEMA_USUARIOS.md`](./RESUMO_SISTEMA_USUARIOS.md) - Visão geral do sistema

### Guias de Configuração:
- [`email-templates/CONFIGURAR_EMAIL.md`](./email-templates/CONFIGURAR_EMAIL.md) - Configurar SMTP e templates
- [`HABILITAR_CRIACAO_USUARIOS.md`](./HABILITAR_CRIACAO_USUARIOS.md) - Habilitar criação de usuários

---

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

---

## 📝 Licença

Este projeto está sob a licença MIT.

---

## 👨‍💻 Autor

**Letícia Gonçalves**  
leticia.goncalves@foursys.com.br

---

## 🙏 Agradecimentos

- Supabase pela plataforma incrível
- React pela biblioteca UI
- TailwindCSS pelo framework de estilização
- Comunidade open source

---

**Última atualização:** 09/02/2026  
**Versão:** 2.0.0  
**Status:** ✅ Produção - Sistema Completo de Gestão de Usuários
