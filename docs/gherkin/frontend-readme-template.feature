# language: pt
Funcionalidade: Setup inicial do frontend React + TypeScript + Vite
  Como desenvolvedor
  Quero uma base de frontend funcional com lint configurável
  Para evoluir o projeto com qualidade e hot reload

  Cenário: Iniciar ambiente de desenvolvimento com Vite
    Dado que as dependências do frontend foram instaladas
    Quando executo o comando de desenvolvimento
    Então a aplicação deve iniciar com HMR ativo

  Cenário: Evoluir lint para produção com regras tipadas
    Dado que quero aumentar a qualidade do código TypeScript
    Quando configuro o ESLint com regras type-aware
    Então devo validar o projeto usando tsconfig de app e node
    E reduzir regressões em tempo de desenvolvimento
