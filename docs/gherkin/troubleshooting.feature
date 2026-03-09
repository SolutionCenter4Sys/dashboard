# language: pt
Funcionalidade: Diagnóstico rápido de falhas do sistema
  Como time de QA/Dev
  Quero um fluxo de troubleshooting padronizado
  Para identificar e corrigir problemas de forma objetiva

  Cenário: Identificar erro via console e checklist
    Dado que encontro comportamento inesperado na aplicação
    Quando verifico o console do navegador e os erros comuns
    Então devo conseguir classificar o problema por causa provável

  Cenário: Validar estado do banco antes de corrigir
    Dado que existe suspeita de inconsistência na tabela falhas
    Quando executo as queries de verificação de colunas e dados
    Então devo confirmar se a estrutura necessária está presente
    E decidir a correção adequada
