# language: pt
Funcionalidade: Controle de falhas impactando KPIs de qualidade
  Como gestão de QA
  Quero que a aba de falhas alimente indicadores executivos
  Para acompanhar risco, qualidade e produtividade

  Cenário: Atualizar Health Score com base na execução
    Dado que existem execuções com status passou, falhou e bloqueado
    Quando o dashboard calcula o Health Score
    Então deve aplicar a fórmula de sucesso sobre o total relevante

  Cenário: Calcular percentual de impactos críticos
    Dado que existem bugs de múltiplas severidades
    Quando calculo o percentual de impactos
    Então apenas severidades críticas e altas devem compor o numerador

  Cenário: Marcar bug como fechado e refletir resolução
    Dado que um bug está em aberto
    Quando seu status muda para "Fechado"
    Então o campo de resolução deve ser preenchido automaticamente
    E os indicadores devem refletir a neutralização da falha
