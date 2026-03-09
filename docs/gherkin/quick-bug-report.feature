# language: pt
Funcionalidade: Registro rápido de bugs com enriquecimento posterior
  Como QA em execução
  Quero registrar bugs em menos de 10 segundos
  Para não perder o contexto e completar detalhes depois

  Cenário: Registrar bug rápido durante execução
    Dado que estou na aba "Execução" com uma suíte ativa
    Quando informo título e severidade no modal rápido
    E clico em "Salvar e Continuar"
    Então o bug deve ser criado com status de completude "incompleto"
    E devo receber confirmação visual do registro

  Cenário: Exibir pendências de enriquecimento
    Dado que existem bugs incompletos no projeto ativo
    Quando visualizo o header da execução
    Então devo ver o contador de "Bugs Pendentes"
    E o contador deve atualizar em tempo real

  Cenário: Completar bug na aba de bugs
    Dado que acessei a aba "Bugs" filtrando incompletos
    Quando preencho descrição, categoria e responsável
    E salvo o bug
    Então o status de completude deve ser alterado para "completo"
