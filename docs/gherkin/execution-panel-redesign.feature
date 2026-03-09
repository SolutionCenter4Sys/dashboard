# language: pt
Funcionalidade: Redesign do painel de execução com foco em legibilidade
  Como QA
  Quero um painel de edição claro e hierárquico
  Para lançar execuções com menos erro e mais velocidade

  Cenário: Exibir painel de execução como janela profissional
    Dado que seleciono uma suíte para editar
    Quando o painel é aberto
    Então devo ver cabeçalho com hierarquia visual clara
    E ações de salvar e cancelar acessíveis no rodapé

  Cenário: Evidenciar validação de distribuição inválida
    Dado que a soma dos status não bate com o total executado
    Quando preencho os campos de execução
    Então devo ver alerta visual legível com orientação de correção
