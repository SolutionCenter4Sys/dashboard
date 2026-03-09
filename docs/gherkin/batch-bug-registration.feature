# language: pt
Funcionalidade: Registro rápido com repetição de cadastro
  Como QA
  Quero salvar e continuar registrando bugs no mesmo modal
  Para acelerar o cadastro de múltiplas falhas

  Cenário: Salvar e registrar outro mantendo contexto
    Dado que abri o modal de bug rápido
    E selecionei suíte e severidade
    Quando clico em "Salvar e Registrar Outro Bug"
    Então o bug deve ser salvo
    E o modal deve permanecer aberto com suíte e severidade mantidas
    E o foco deve voltar ao campo de título

  Cenário: Salvar e fechar no último registro
    Dado que terminei de cadastrar os bugs da rodada
    Quando uso "Salvar e Fechar" ou Enter
    Então o bug final deve ser persistido
    E o modal deve ser encerrado
