# language: pt
Funcionalidade: Validação visual do tema claro
  Como usuário final
  Quero contraste e legibilidade completos no tema claro
  Para operar sem esforço visual

  Cenário: Validar contraste dos elementos principais
    Dado que ativo o tema claro
    Quando acesso dashboard, execução, bugs e planejamento
    Então textos, números, ícones e inputs devem estar legíveis
    E não deve existir brilho escuro indesejado sobre números

  Cenário: Validar fluxo funcional no tema claro
    Dado que o tema claro está ativo
    Quando realizo ações de busca, edição e cadastro de bug
    Então os componentes devem manter contraste e usabilidade
