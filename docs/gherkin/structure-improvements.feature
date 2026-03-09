# language: pt
Funcionalidade: Melhorias de estrutura e espaçamento nas abas principais
  Como usuário do dashboard
  Quero uma estrutura mais respirável e organizada
  Para navegar com mais clareza sem alterar identidade visual

  Cenário: Exibir métricas inline na aba Bugs
    Dado que acesso a aba "Bugs"
    Quando visualizo a área de métricas
    Então devo ver as métricas em linha horizontal com melhor aproveitamento de espaço
    E não devo depender de gráficos grandes para leitura rápida

  Cenário: Formulário de Planejamento com maior respiro
    Dado que acesso a aba "Planejamento"
    Quando abro o formulário de suíte
    Então devo visualizar campos com espaçamento ampliado entre seções
    E a seção de prontidão deve estar visualmente destacada

  Cenário: Header de Execução mais legível
    Dado que acesso a aba "Execução"
    Quando observo o header e os blocos principais
    Então devo perceber maior separação entre seções
    E os elementos devem estar menos comprimidos visualmente
