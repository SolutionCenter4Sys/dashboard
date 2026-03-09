# language: pt
Funcionalidade: Implementação fim a fim de registro rápido de bugs
  Como time de produto
  Quero validar backend e frontend integrados
  Para garantir o fluxo completo de captura e enriquecimento

  Cenário: Persistir bug rápido com campos de suporte
    Dado que as migrations de falhas foram aplicadas
    Quando um bug rápido é criado pela execução
    Então os campos de completude, bloqueio e evidência devem ser suportados

  Cenário: Filtrar e enriquecer bugs incompletos
    Dado que existem bugs com status de completude falso
    Quando ativo o filtro de incompletos na aba Bugs
    Então devo ver apenas os itens pendentes de enriquecimento
    E ao atualizar os campos obrigatórios o bug deve ficar completo
