# Plano de Implementação - Sistema MedFasee Global

## Visão Geral

Este plano de implementação transforma o design do Sistema MedFasee Global em tarefas executáveis. O sistema suporta monitoramento dual de redes elétricas (60Hz Brasil e 50Hz Internacional) com UI/UX moderna e performance otimizada.

## Tarefas de Implementação

- [ ] 1. Configuração Inicial e Estrutura do Projeto
  - Atualizar arquivos de configuração para suportar sistema dual
  - Renomear data.xml para openHistorian_UFSC_60Hz.xml
  - Verificar que openHistorian_UFSC_50Hz.xml está presente
  - Atualizar next.config.ts para proxy do webservice
  - Configurar variáveis de ambiente para ambos os sistemas
  - _Requirements: 15.1, 15.4_

- [ ] 2. Atualizar XML Parser para Sistema Dual
  - Modificar XMLParser para extrair FPS (60 ou 50) do XML
  - Adicionar método para identificar tipo de sistema baseado em FPS
  - Criar função loadPMUDataDual() que carrega ambos os XMLs
  - Adicionar validação de estrutura XML para ambos os formatos
  - _Requirements: 1.1, 3.1, 3.2, 15.2_

- [ ]* 2.1 Escrever testes de propriedade para XML Parser
  - **Property 1: Dual XML Configuration Loading**
  - **Validates: Requirements 1.1, 15.1**
  - **Property 43: XML Field Extraction**
  - **Validates: Requirements 15.2**

- [ ] 3. Criar Zustand Store Dual
  - Criar interface DashboardState com suporte a dois sistemas
  - Implementar store com estados separados para 60Hz e 50Hz
  - Adicionar action setActiveSystem(system: '60hz' | '50hz')
  - Implementar seletores otimizados para cada sistema
  - Adicionar middleware Immer para imutabilidade
  - Configurar Zustand DevTools
  - _Requirements: 5.1, 5.2, 5.3_

- [ ]* 3.1 Escrever testes de propriedade para Zustand Store
  - **Property 13: Dual Store Instances**
  - **Validates: Requirements 5.1**
  - **Property 14: State Immutability**
  - **Validates: Requirements 5.2**
  - **Property 15: Minimal Re-renders**
  - **Validates: Requirements 5.3, 13.2**

- [ ] 4. Implementar PMU Service Dual
  - Criar PMUService60Hz e PMUService50Hz como singletons separados
  - Modificar PMUService para aceitar FPS no construtor
  - Implementar polling independente para cada sistema (5s)
  - Adicionar lógica de validação de dados (frequência > 0 E tensão fase A)
  - Implementar batching de requisições (máx 10 IDs por batch)
  - Adicionar tratamento de erros e atualização de status de conexão
  - _Requirements: 1.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ]* 4.1 Escrever testes de propriedade para PMU Service
  - **Property 2: Singleton PMU Services per System**
  - **Validates: Requirements 1.2, 15.3**
  - **Property 5: Independent Polling**
  - **Validates: Requirements 1.5**
  - **Property 8: Independent Webservice Connections**
  - **Validates: Requirements 3.3**
  - **Property 9: Polling Interval and Timestamp Correctness**
  - **Validates: Requirements 3.4**
  - **Property 10: PMU Data Validation**
  - **Validates: Requirements 3.5, 4.1, 4.2, 4.3**
  - **Property 11: Batch Size Limit**
  - **Validates: Requirements 4.4**
  - **Property 12: Connection Status on Network Error**
  - **Validates: Requirements 4.5**

- [ ] 5. Criar PMUInitializer Dual
  - Modificar PMUInitializer para inicializar ambos os sistemas
  - Carregar openHistorian_UFSC_60Hz.xml e openHistorian_UFSC_50Hz.xml
  - Criar instâncias de PMUService60Hz e PMUService50Hz
  - Configurar subscriptions para ambos os serviços
  - Iniciar polling para ambos os sistemas
  - Adicionar logs de debug para rastreamento
  - _Requirements: 1.1, 1.2, 1.5_

- [ ] 6. Implementar SystemSwitcher Component
  - Criar componente SystemSwitcher com design moderno
  - Implementar toggle switch estilizado (60Hz ⇄ 50Hz)
  - Adicionar animações Framer Motion para transição (300ms)
  - Aplicar cores temáticas (60Hz: azul, 50Hz: verde)
  - Conectar ao Zustand store para alternar sistema ativo
  - Adicionar indicador visual do sistema ativo
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [ ]* 6.1 Escrever testes de propriedade para SystemSwitcher
  - **Property 6: Active System Visual Indication**
  - **Validates: Requirements 2.4**
  - **Property 7: Transition Performance**
  - **Validates: Requirements 2.5**

- [ ] 7. Atualizar Header Component
  - Adicionar SystemSwitcher no canto superior esquerdo
  - Manter ThemeToggle e StatusIndicator existentes
  - Aplicar layout flexbox responsivo
  - Adicionar animações de entrada com Framer Motion
  - Implementar glassmorphism design
  - _Requirements: 2.1, 12.1_

- [ ] 8. Criar ContextualMap Component
  - Criar componente que renderiza mapa baseado no sistema ativo
  - Implementar mapa do Brasil para sistema 60Hz (Leaflet)
  - Implementar mapa mundial para sistema 50Hz (Leaflet)
  - Adicionar marcadores animados com status colorido
  - Implementar popups modernos com glassmorphism
  - Adicionar animação pulsante para marcadores críticos
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ]* 8.1 Escrever testes de propriedade para ContextualMap
  - **Property 17: Map Marker Correspondence**
  - **Validates: Requirements 6.3**
  - **Property 18: Marker Popup Data Completeness**
  - **Validates: Requirements 6.4**
  - **Property 19: Status-Based Marker Coloring**
  - **Validates: Requirements 6.5**

- [ ] 9. Implementar DualDashboard Component
  - Criar componente que exibe métricas do sistema ativo
  - Implementar cards glassmorphism com backdrop-blur
  - Adicionar contadores animados (count-up effect)
  - Criar visualização por região (60Hz) ou país (50Hz)
  - Implementar gráficos de barras com cores temáticas
  - Adicionar indicadores de status com animação pulsante
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ]* 9.1 Escrever testes de propriedade para DualDashboard
  - **Property 16: Independent Statistics Calculation**
  - **Validates: Requirements 5.4, 9.2**

- [ ] 10. Atualizar FrequencyChart Component
  - Modificar para usar dados do sistema ativo
  - Aplicar paleta de cores temática (azul para 60Hz, verde para 50Hz)
  - Implementar filtro de seleção de PMUs
  - Adicionar áreas sombreadas para limites críticos (±0.5Hz)
  - Implementar tooltips customizados com glassmorphism
  - Preservar histórico ao alternar sistemas
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ]* 10.1 Escrever testes de propriedade para FrequencyChart
  - **Property 20: PMU Selection Filtering**
  - **Validates: Requirements 7.2**
  - **Property 21: Critical Frequency Highlighting**
  - **Validates: Requirements 7.4**

- [ ] 11. Implementar AngularDifferenceChart Component
  - Criar componente para visualizar diferenças angulares
  - Calcular diferenças angulares entre pares de PMUs
  - Aplicar paleta de cores temática por sistema
  - Adicionar alertas visuais para limites excedidos
  - Implementar transição suave ao alternar sistemas
  - Usar Plotly para renderização interativa
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ]* 11.1 Escrever testes de propriedade para AngularDifferenceChart
  - **Property 22: Angular Difference Calculation**
  - **Validates: Requirements 8.1**
  - **Property 23: System-Specific Color Palette**
  - **Validates: Requirements 8.3**
  - **Property 24: Angular Limit Alerts**
  - **Validates: Requirements 8.4**

- [ ] 12. Implementar Sistema de Notificações Contextual
  - Criar NotificationSystem que monitora ambos os sistemas
  - Implementar lógica de geração de notificações (crítico: >0.5Hz, atenção: 0.2-0.5Hz)
  - Usar Radix UI Toast com animações Framer Motion
  - Implementar limite de 5 notificações visíveis
  - Manter histórico separado para cada sistema
  - Adicionar som e vibração para notificações críticas
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ]* 12.1 Escrever testes de propriedade para NotificationSystem
  - **Property 25: Critical Frequency Notification**
  - **Validates: Requirements 10.1**
  - **Property 26: Warning Frequency Notification**
  - **Validates: Requirements 10.2**
  - **Property 27: Notification Limit**
  - **Validates: Requirements 10.4**
  - **Property 28: Notification History Isolation**
  - **Validates: Requirements 10.5**

- [ ] 13. Implementar Layout Responsivo com react-grid-layout
  - Configurar ResponsiveGridLayout com breakpoints
  - Habilitar drag-and-drop apenas em desktop (>768px)
  - Implementar layout empilhado para mobile
  - Salvar layouts separados para cada sistema no localStorage
  - Restaurar layouts ao recarregar página
  - Adicionar animações de transição com Framer Motion
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ]* 13.1 Escrever testes de propriedade para Layout Responsivo
  - **Property 29: Desktop Drag-and-Drop**
  - **Validates: Requirements 11.1**
  - **Property 30: Mobile Stacked Layout**
  - **Validates: Requirements 11.2**
  - **Property 31: Layout Persistence per System**
  - **Validates: Requirements 11.3**
  - **Property 32: Layout Restoration**
  - **Validates: Requirements 11.4**
  - **Property 33: Responsive Layout Adaptation**
  - **Validates: Requirements 11.5**

- [ ] 14. Implementar Design System Moderno
  - Criar arquivo de tema com cores para ambos os sistemas
  - Implementar glassmorphism com Tailwind CSS (backdrop-blur)
  - Adicionar micro-interações com Framer Motion
  - Configurar paleta de gradientes modernos
  - Aplicar sombras suaves e bordas arredondadas
  - Configurar tipografia com Geist Sans
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [ ] 15. Implementar Modo Escuro com Transições
  - Criar ThemeProvider com suporte a light/dark
  - Salvar preferência de tema separadamente para cada sistema
  - Implementar animação de transição suave entre temas
  - Respeitar preferência do sistema operacional (prefers-color-scheme)
  - Sincronizar mudanças de tema do SO
  - Aplicar classes Tailwind dark: em todos os componentes
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [ ]* 15.1 Escrever testes de propriedade para Modo Escuro
  - **Property 50: Theme Toggle**
  - **Validates: Requirements 17.1, 17.2**
  - **Property 51: Theme Persistence per System**
  - **Validates: Requirements 17.3**
  - **Property 52: Theme Restoration**
  - **Validates: Requirements 17.4**
  - **Property 53: OS Theme Preference Sync**
  - **Validates: Requirements 17.5**

- [ ] 16. Implementar Animações e Transições Modernas
  - Adicionar stagger effect para entrada de painéis
  - Implementar transição slide+fade para alternância de sistemas
  - Adicionar spring animation para atualização de valores
  - Implementar draw animation para gráficos
  - Adicionar scale e glow effects em hover
  - Configurar AnimatePresence do Framer Motion
  - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_

- [ ] 17. Implementar Otimizações de Performance
  - Configurar dynamic imports com lazy loading
  - Adicionar skeleton loaders animados
  - Implementar React.memo em componentes pesados
  - Adicionar useMemo para cálculos complexos
  - Implementar pré-carregamento de dados do sistema inativo
  - Configurar request batching e caching
  - Considerar Web Workers para processamento pesado
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [ ]* 17.1 Escrever testes de propriedade para Performance
  - **Property 34: Dynamic Import Loading**
  - **Validates: Requirements 13.1**
  - **Property 35: Calculation Memoization**
  - **Validates: Requirements 13.3**
  - **Property 36: Background Data Preloading**
  - **Validates: Requirements 13.4**
  - **Property 37: Request Batching**
  - **Validates: Requirements 13.5**

- [ ] 18. Implementar Tratamento de Erros Robusto
  - Criar ErrorBoundary para capturar exceções de componentes
  - Implementar mensagens de erro informativas
  - Adicionar timeout de 30s para requisições
  - Implementar lógica de reconexão automática
  - Adicionar logging de erros com stack traces
  - Tratar dados inválidos graciosamente
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ]* 18.1 Escrever testes de propriedade para Tratamento de Erros
  - **Property 38: Error Message Display**
  - **Validates: Requirements 14.1**
  - **Property 39: Request Timeout**
  - **Validates: Requirements 14.2**
  - **Property 40: Reconnection Attempts**
  - **Validates: Requirements 14.3**
  - **Property 41: Error Boundary Isolation**
  - **Validates: Requirements 14.4**
  - **Property 42: Invalid Data Handling**
  - **Validates: Requirements 14.5**

- [ ] 19. Implementar Detecção de Geolocalização
  - Adicionar lógica para detectar localização do usuário
  - Selecionar sistema padrão baseado em região (Américas: 60Hz, Europa: 50Hz)
  - Implementar fallback para caso de erro de geolocalização
  - Salvar preferência do usuário após primeira seleção
  - Adicionar opção para desabilitar detecção automática
  - _Requirements: 15.5_

- [ ]* 19.1 Escrever teste de propriedade para Geolocalização
  - **Property 45: Geolocation-Based System Selection**
  - **Validates: Requirements 15.5**

- [ ] 20. Implementar Acessibilidade (WCAG AA)
  - Adicionar atributos ARIA em todos os elementos interativos
  - Implementar indicadores não-coloridos para status (ícones + texto)
  - Configurar navegação por teclado (tabindex)
  - Usar componentes Radix UI com acessibilidade nativa
  - Verificar contraste de cores (mínimo 4.5:1)
  - Testar com screen readers
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

- [ ]* 20.1 Escrever testes de propriedade para Acessibilidade
  - **Property 46: ARIA Attributes Presence**
  - **Validates: Requirements 16.1**
  - **Property 47: Non-Color Status Indicators**
  - **Validates: Requirements 16.2**
  - **Property 48: Keyboard Navigation**
  - **Validates: Requirements 16.3**
  - **Property 49: Color Contrast Compliance**
  - **Validates: Requirements 16.5**

- [ ] 21. Implementar Sistema de Logging e Debug
  - Adicionar logs com emojis identificadores para operações importantes
  - Expor PMUService em window.pmuServiceDebug
  - Logar estatísticas de PMUs aprovadas/rejeitadas
  - Logar stack traces completos em erros
  - Configurar Zustand DevTools para inspeção de estado
  - Adicionar modo de debug com logs verbosos
  - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5_

- [ ]* 21.1 Escrever testes de propriedade para Logging
  - **Property 54: Operation Logging**
  - **Validates: Requirements 19.1**
  - **Property 55: Debug Instance Exposure**
  - **Validates: Requirements 19.2**
  - **Property 56: Statistics Logging**
  - **Validates: Requirements 19.3**
  - **Property 57: Error Stack Trace Logging**
  - **Validates: Requirements 19.4**

- [ ] 22. Checkpoint - Garantir que todos os testes passam
  - Executar todos os testes unitários (Jest)
  - Executar todos os testes de propriedade (fast-check)
  - Verificar cobertura de código (>80%)
  - Corrigir quaisquer testes falhando
  - Verificar que não há erros de TypeScript
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 23. Implementar Testes de Integração E2E
  - Configurar Playwright para testes E2E
  - Criar teste de fluxo de alternância de sistemas
  - Criar teste de atualização de dados em tempo real
  - Criar teste de layout responsivo
  - Criar teste de tratamento de erros
  - Mockar respostas do webservice
  - _Requirements: Todos_

- [ ] 24. Otimização de Bundle e Performance
  - Analisar bundle size com webpack-bundle-analyzer
  - Implementar code splitting estratégico
  - Otimizar imports de bibliotecas (tree-shaking)
  - Comprimir assets (imagens, fontes)
  - Configurar caching agressivo
  - Minimizar CSS e JavaScript
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [ ] 25. Testes de Performance e Lighthouse
  - Executar Lighthouse CI
  - Verificar métricas Core Web Vitals
  - Otimizar First Contentful Paint (<1s)
  - Otimizar Time to Interactive (<3s)
  - Verificar uso de memória (<100MB)
  - Otimizar re-renders com React DevTools Profiler
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [ ] 26. Testes de Acessibilidade Automatizados
  - Configurar axe-core para testes automatizados
  - Executar WAVE browser extension
  - Testar navegação por teclado
  - Testar com screen readers (NVDA/JAWS)
  - Verificar contraste de cores
  - Corrigir quaisquer problemas encontrados
  - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

- [ ] 27. Documentação e Storybook
  - Criar Storybook para componentes principais
  - Documentar props e uso de cada componente
  - Adicionar exemplos interativos
  - Documentar padrões de design
  - Criar guia de contribuição
  - Atualizar README.md com instruções completas
  - _Requirements: Todos_

- [ ] 28. Preparação para Deployment
  - Configurar variáveis de ambiente de produção
  - Testar build de produção localmente
  - Verificar que proxy do webservice funciona
  - Testar em múltiplos navegadores
  - Testar em múltiplos dispositivos
  - Criar checklist de deployment
  - _Requirements: 15.4_

- [ ] 29. Checkpoint Final - Validação Completa
  - Executar todos os testes (unit, property, E2E)
  - Verificar Lighthouse scores (>90 em todas as categorias)
  - Testar alternância de sistemas extensivamente
  - Verificar que dados são atualizados em tempo real
  - Testar layout responsivo em todos os breakpoints
  - Verificar acessibilidade com ferramentas automatizadas
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 30. Deploy e Monitoramento
  - Fazer deploy para ambiente de produção
  - Configurar monitoramento de erros (Sentry)
  - Configurar analytics (Google Analytics)
  - Configurar alertas para downtime
  - Monitorar métricas de performance
  - Coletar feedback de usuários
  - _Requirements: Todos_

## Notas de Implementação

### Ordem de Execução
As tarefas devem ser executadas na ordem listada, pois cada tarefa constrói sobre as anteriores. Tarefas marcadas com `*` são opcionais (testes) mas altamente recomendadas.

### Checkpoints
Existem 3 checkpoints principais:
1. **Checkpoint 22**: Após implementação core, antes de E2E
2. **Checkpoint 29**: Validação completa antes de deploy
3. **Checkpoint 30**: Monitoramento pós-deploy

### Testes Opcionais
Tarefas de teste marcadas com `*` são opcionais para acelerar o MVP, mas devem ser implementadas para garantir qualidade e corretude do sistema.

### Dependências Críticas
- Tarefas 1-5: Fundação (XML, Store, Service)
- Tarefas 6-12: UI Components
- Tarefas 13-16: UX e Design
- Tarefas 17-21: Performance e Qualidade
- Tarefas 22-30: Testes e Deploy

### Estimativa de Tempo
- Fundação (1-5): 2-3 dias
- UI Components (6-12): 3-4 dias
- UX e Design (13-16): 2-3 dias
- Performance e Qualidade (17-21): 2-3 dias
- Testes e Deploy (22-30): 3-4 dias
- **Total**: 12-17 dias de desenvolvimento

### Tecnologias Principais
- Next.js 15 + React 19
- TypeScript
- Zustand (state management)
- Framer Motion (animations)
- Radix UI (accessible components)
- Plotly.js (charts)
- Leaflet (maps)
- Tailwind CSS 4
- fast-check (property-based testing)
- Jest + React Testing Library
- Playwright (E2E testing)
