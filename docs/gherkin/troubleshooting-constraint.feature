# language: pt
Funcionalidade: Tratamento da violação check_execution_integrity
  Como administrador do banco
  Quero corrigir inconsistências de execução
  Para permitir carga e operação sem violar constraints

  Cenário: Diagnosticar registros inválidos
    Dado que a constraint check_execution_integrity falhou
    Quando executo o script de diagnóstico
    Então devo identificar os registros com soma divergente

  Cenário: Corrigir inconsistências e reprocessar seed
    Dado que os registros inválidos foram mapeados
    Quando aplico estratégia de limpeza ou correção automática
    E executo novamente a carga
    Então a constraint não deve mais ser violada
