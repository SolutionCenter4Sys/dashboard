# language: pt
Funcionalidade: Carga de dados realistas para alimentar KPIs
  Como responsável pelo ambiente de demonstração
  Quero popular a base com dados coerentes
  Para validar todos os indicadores do dashboard

  Cenário: Executar seed com sucesso
    Dado que o banco está preparado para migração
    Quando executo o script de carga realista
    Então os dados de clientes, projetos, suítes, execuções e falhas devem ser inseridos
    E os KPIs principais devem ficar disponíveis para visualização

  Cenário: Validar integridade dos dados de execução
    Dado que a carga foi concluída
    Quando verifico a regra de consistência de executado versus soma de status
    Então nenhum registro inválido deve ser retornado
