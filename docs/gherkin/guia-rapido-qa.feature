# language: pt
Funcionalidade: Fluxo diário do QA para bugs rápidos
  Como QA
  Quero seguir um passo a passo simples
  Para registrar e enriquecer bugs sem esquecer pendências

  Cenário: Registrar bug rápido em 3 passos
    Dado que estou executando testes
    Quando encontro uma falha e uso "Reportar Bug Rápido"
    Então devo conseguir salvar com título e severidade
    E continuar a execução imediatamente

  Cenário: Acompanhar pendências via badge
    Dado que registrei bugs rápidos no dia
    Quando observo o badge de pendentes
    Então devo ver a quantidade de bugs incompletos
    E devo conseguir navegar para a aba de bugs ao clicar no badge

  Cenário: Finalizar o dia sem pendências
    Dado que estou no final do dia de testes
    Quando enriqueço todos os bugs incompletos
    Então o contador de pendências deve chegar a zero
