# language: pt
Funcionalidade: Melhorias de legibilidade no tema claro
  Como usuário do sistema
  Quero contraste consistente no tema claro
  Para ler métricas e formulários sem esforço

  Cenário: Remover brilho escuro em números e textos críticos
    Dado que o tema claro está ativo
    Quando visualizo cards de métricas e tabelas
    Então os números devem aparecer sem sombra preta
    E os textos secundários devem manter contraste adequado

  Cenário: Aplicar variáveis de tema em componentes principais
    Dado que navego entre dashboards e formulários
    Quando abro cards, inputs e dropdowns
    Então as cores devem vir das variáveis de tema
    E o comportamento visual deve permanecer consistente entre páginas
