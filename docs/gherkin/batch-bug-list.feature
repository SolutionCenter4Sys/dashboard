# language: pt
Funcionalidade: Cadastro de bugs em lote com lista local
  Como QA
  Quero adicionar vários bugs localmente antes de salvar
  Para reduzir tempo e número de operações no banco

  Cenário: Adicionar múltiplos bugs na lista local
    Dado que abri o modal de registro em lote
    Quando adiciono títulos e severidades usando o botão "+"
    Então devo visualizar os itens na lista com opção de remoção

  Cenário: Salvar todos os bugs em uma única ação
    Dado que a lista de bugs contém itens válidos
    Quando clico em "Salvar Todos"
    Então todos os bugs devem ser persistidos em lote
    E o contador de pendências deve refletir a nova quantidade
