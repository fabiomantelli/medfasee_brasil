# Documento de Requisitos - Sistema MedFasee Global

## Introdução

O Sistema MedFasee Global é uma aplicação web moderna para monitoramento em tempo real de sistemas elétricos através de dados de Unidades de Medição Fasorial (PMUs) distribuídas em universidades ao redor do mundo. O sistema suporta dois sistemas elétricos distintos:

1. **Sistema 60Hz**: Monitora o Sistema Interligado Nacional (SIN) brasileiro com PMUs em universidades brasileiras
2. **Sistema 50Hz**: Monitora sistemas elétricos internacionais (Chile, Argentina, Portugal, Espanha, Suíça, Uruguai, Itália)

O sistema coleta, processa e visualiza dados de frequência elétrica, tensão e diferença angular das PMUs, fornecendo uma visão abrangente da estabilidade das redes elétricas monitoradas. Os dois sistemas operam de forma completamente independente, com painéis dedicados e comutação fluida entre eles através de uma interface moderna e intuitiva.

## Glossário

- **PMU (Phasor Measurement Unit)**: Unidade de Medição Fasorial que mede parâmetros elétricos sincronizados por GPS
- **SIN (Sistema Interligado Nacional)**: Rede elétrica interconectada do Brasil (60 Hz)
- **Sistema 60Hz**: Sistema elétrico brasileiro operando em 60 Hz
- **Sistema 50Hz**: Sistemas elétricos internacionais operando em 50 Hz (Europa, América do Sul)
- **Webservice Historian**: Serviço de dados históricos que armazena medições das PMUs (openHistorian)
- **Frequência Nominal**: Frequência padrão da rede elétrica (60 Hz para Brasil, 50 Hz para sistemas internacionais)
- **DFreq**: Taxa de variação da frequência (df/dt)
- **Fasor de Tensão**: Representação complexa da tensão elétrica (magnitude e ângulo)
- **Dashboard**: Painel de visualização de dados em tempo real
- **Comutador de Sistema**: Controle UI para alternar entre sistemas 60Hz e 50Hz
- **Zustand Store**: Biblioteca de gerenciamento de estado global para React
- **Next.js App Router**: Sistema de roteamento do Next.js 15
- **React Query**: Biblioteca para gerenciamento de estado assíncrono e cache
- **Leaflet**: Biblioteca JavaScript para mapas interativos
- **Plotly**: Biblioteca para visualização de gráficos interativos
- **Região Elétrica Brasil**: Divisão geográfica do SIN (Norte, Nordeste, Sudeste, Sul, Centro-Oeste)
- **País/Região Internacional**: Divisão geográfica para sistema 50Hz (Chile, Argentina, Portugal, Espanha, Suíça, Uruguai, Itália)
- **Framer Motion**: Biblioteca para animações fluidas e transições modernas
- **Radix UI**: Biblioteca de componentes acessíveis e sem estilo para React

## Requisitos

### Requisito 1: Gerenciamento de Múltiplos Sistemas Elétricos

**User Story:** Como operador do sistema, eu quero alternar entre sistemas elétricos de 60Hz e 50Hz, para que eu possa monitorar diferentes redes elétricas globais de forma independente.

#### Acceptance Criteria

1. WHEN o sistema é inicializado, THEN o Sistema SHALL carregar configurações de ambos os arquivos XML (openHistorian_UFSC_60Hz.xml e openHistorian_UFSC_50Hz.xml)
2. WHEN as configurações são carregadas, THEN o Sistema SHALL criar instâncias separadas de PMUService para cada sistema (60Hz e 50Hz)
3. WHEN o usuário seleciona um sistema, THEN o Sistema SHALL exibir apenas dados e painéis correspondentes ao sistema selecionado
4. WHEN o usuário alterna entre sistemas, THEN o Sistema SHALL preservar o estado de cada sistema independentemente
5. WHEN ambos os sistemas estão ativos, THEN o Sistema SHALL manter polling contínuo para ambos sem interferência mútua

### Requisito 2: Interface de Comutação de Sistemas

**User Story:** Como usuário do sistema, eu quero um controle visual moderno para alternar entre sistemas 60Hz e 50Hz, para que eu possa navegar facilmente entre diferentes redes elétricas.

#### Acceptance Criteria

1. WHEN a interface é carregada, THEN o Sistema SHALL exibir um comutador de sistema no canto superior esquerdo do header
2. WHEN o comutador é renderizado, THEN o Sistema SHALL usar design moderno com animações fluidas via Framer Motion
3. WHEN o usuário clica no comutador, THEN o Sistema SHALL animar a transição entre sistemas com feedback visual claro
4. WHEN um sistema está selecionado, THEN o Sistema SHALL destacar visualmente o sistema ativo (60Hz em azul, 50Hz em verde)
5. WHEN a transição ocorre, THEN o Sistema SHALL completar a animação em menos de 300ms para UX responsiva

### Requisito 3: Coleta de Dados das PMUs por Sistema

**User Story:** Como operador do sistema, eu quero que o sistema colete automaticamente dados das PMUs em tempo real para cada sistema, para que eu possa monitorar continuamente o estado de ambas as redes elétricas.

#### Acceptance Criteria

1. WHEN o sistema 60Hz é inicializado, THEN o Sistema SHALL carregar PMUs do arquivo openHistorian_UFSC_60Hz.xml
2. WHEN o sistema 50Hz é inicializado, THEN o Sistema SHALL carregar PMUs do arquivo openHistorian_UFSC_50Hz.xml
3. WHEN os IDs são extraídos, THEN o Sistema SHALL estabelecer conexões independentes com o webservice Historian para cada sistema
4. WHEN as conexões são estabelecidas, THEN o Sistema SHALL buscar dados a cada 5 segundos usando timestamps UTC menos 5 segundos
5. WHEN dados são recebidos, THEN o Sistema SHALL processar apenas PMUs com dados válidos de frequência E tensão fase A

### Requisito 4: Processamento e Validação de Dados

**User Story:** Como desenvolvedor do sistema, eu quero que apenas dados válidos sejam processados e exibidos, para que os usuários vejam informações confiáveis e precisas.

#### Acceptance Criteria

1. WHEN dados de uma PMU são recebidos, THEN o Sistema SHALL validar que a frequência está presente e maior que zero
2. WHEN dados de tensão são recebidos, THEN o Sistema SHALL validar que magnitude e ângulo da fase A estão presentes
3. IF uma PMU não possui dados válidos de frequência OU tensão, THEN o Sistema SHALL rejeitar essa PMU do conjunto de dados ativos
4. WHEN múltiplos batches de dados são requisitados, THEN o Sistema SHALL processar até 10 IDs por batch para evitar sobrecarga do servidor
5. WHEN erros de rede ocorrem, THEN o Sistema SHALL atualizar o status de conexão para desconectado

### Requisito 5: Gerenciamento de Estado Global Dual

**User Story:** Como desenvolvedor do sistema, eu quero um gerenciamento de estado centralizado e eficiente para ambos os sistemas, para que os componentes React possam acessar dados sem re-renders desnecessários.

#### Acceptance Criteria

1. WHEN o sistema é inicializado, THEN o Sistema SHALL criar instâncias separadas do Zustand Store para sistema 60Hz e 50Hz
2. WHEN dados de PMU são atualizados, THEN o Sistema SHALL usar o middleware Immer para garantir imutabilidade em ambos os stores
3. WHEN componentes se inscrevem em dados específicos, THEN o Sistema SHALL usar seletores otimizados para evitar re-renders desnecessários
4. WHEN estatísticas são calculadas, THEN o Sistema SHALL computar total de PMUs, PMUs ativas, frequência média e timestamp para cada sistema independentemente
5. WHEN o usuário alterna sistemas, THEN o Sistema SHALL trocar o store ativo sem perder dados do sistema inativo

### Requisito 6: Visualização de Mapas Interativos Contextuais

**User Story:** Como usuário do sistema, eu quero visualizar as PMUs em mapas interativos contextuais, para que eu possa identificar geograficamente a localização e status de cada unidade em diferentes regiões do mundo.

#### Acceptance Criteria

1. WHEN o sistema 60Hz está ativo, THEN o Sistema SHALL renderizar um mapa do Brasil usando Leaflet com coordenadas geográficas corretas
2. WHEN o sistema 50Hz está ativo, THEN o Sistema SHALL renderizar um mapa mundial focado em América do Sul e Europa com PMUs internacionais
3. WHEN PMUs ativas são identificadas, THEN o Sistema SHALL exibir marcadores nas coordenadas (latitude, longitude) de cada PMU com ícones personalizados
4. WHEN um marcador é clicado, THEN o Sistema SHALL exibir um popup moderno com nome da PMU, frequência atual, tensão e timestamp
5. WHEN a frequência de uma PMU está fora da faixa normal, THEN o Sistema SHALL colorir o marcador de acordo com o status (verde=normal, amarelo=atenção, vermelho=crítico) com animação pulsante

### Requisito 7: Visualização de Gráficos de Frequência por Sistema

**User Story:** Como operador do sistema, eu quero visualizar o histórico de frequência em gráficos interativos separados por sistema, para que eu possa analisar tendências e identificar anomalias em cada rede elétrica.

#### Acceptance Criteria

1. WHEN dados históricos do sistema ativo estão disponíveis, THEN o Sistema SHALL renderizar um gráfico de linha usando Plotly mostrando frequência ao longo do tempo
2. WHEN múltiplas PMUs estão ativas, THEN o Sistema SHALL permitir seleção de PMUs específicas para visualização com filtros modernos
3. WHEN o gráfico é interativo, THEN o Sistema SHALL permitir zoom, pan e hover para detalhes com tooltips estilizados
4. WHEN a frequência ultrapassa limites críticos (±0.5Hz da nominal), THEN o Sistema SHALL destacar visualmente essas regiões no gráfico com áreas sombreadas
5. WHEN o usuário alterna sistemas, THEN o Sistema SHALL carregar o histórico correspondente sem perder dados do sistema anterior

### Requisito 8: Visualização de Diferença Angular por Sistema

**User Story:** Como engenheiro elétrico, eu quero visualizar a diferença angular entre PMUs de cada sistema, para que eu possa monitorar a estabilidade angular de diferentes redes elétricas.

#### Acceptance Criteria

1. WHEN dados de fasores de tensão estão disponíveis, THEN o Sistema SHALL calcular diferenças angulares entre pares de PMUs do sistema ativo
2. WHEN diferenças angulares são calculadas, THEN o Sistema SHALL renderizar um gráfico usando Plotly com design moderno e cores vibrantes
3. WHEN o gráfico é exibido, THEN o Sistema SHALL usar paleta de cores distinta para sistema 60Hz (tons de azul) e 50Hz (tons de verde)
4. WHEN diferenças angulares excedem limites seguros, THEN o Sistema SHALL destacar visualmente essas condições com alertas animados
5. WHEN o usuário alterna sistemas, THEN o Sistema SHALL atualizar o gráfico com dados do novo sistema com transição suave

### Requisito 9: Dashboard de Métricas Dual

**User Story:** Como operador do sistema, eu quero ver métricas agregadas em dashboards separados para cada sistema, para que eu possa ter uma visão geral rápida do estado de cada rede elétrica.

#### Acceptance Criteria

1. WHEN o dashboard é carregado, THEN o Sistema SHALL exibir métricas do sistema ativo (60Hz ou 50Hz) com design moderno e cards glassmorphism
2. WHEN dados são processados, THEN o Sistema SHALL exibir número total de PMUs, PMUs ativas, frequência média e desvio padrão
3. WHEN o sistema 60Hz está ativo, THEN o Sistema SHALL exibir métricas agregadas por região brasileira (N, NE, SE, S, CO) com cores temáticas
4. WHEN o sistema 50Hz está ativo, THEN o Sistema SHALL exibir métricas agregadas por país (Chile, Argentina, Portugal, Espanha, Suíça, Uruguai, Itália)
5. WHEN dados são atualizados, THEN o Sistema SHALL animar a transição de valores com contadores animados (count-up effect)

### Requisito 10: Sistema de Notificações Contextual

**User Story:** Como operador do sistema, eu quero receber notificações automáticas sobre eventos críticos em cada sistema, para que eu possa responder rapidamente a situações anormais.

#### Acceptance Criteria

1. WHEN a frequência desvia mais de 0.5 Hz da nominal (60Hz ou 50Hz), THEN o Sistema SHALL gerar notificação crítica com som e vibração
2. WHEN a frequência desvia entre 0.2 Hz e 0.5 Hz da nominal, THEN o Sistema SHALL gerar notificação de atenção com ícone animado
3. WHEN uma notificação é gerada, THEN o Sistema SHALL exibir toast moderno usando Radix UI com animações Framer Motion
4. WHEN múltiplas notificações são geradas, THEN o Sistema SHALL empilhar notificações com limite de 5 visíveis simultaneamente
5. WHEN o usuário alterna sistemas, THEN o Sistema SHALL manter histórico de notificações separado para cada sistema

### Requisito 11: Layout Responsivo e Redimensionável Moderno

**User Story:** Como usuário do sistema, eu quero que a interface seja responsiva e personalizável com design moderno, para que eu possa usar o sistema em diferentes dispositivos e organizar painéis conforme minha preferência.

#### Acceptance Criteria

1. WHEN o sistema é acessado em desktop, THEN o Sistema SHALL permitir arrastar e redimensionar painéis usando react-grid-layout com animações suaves
2. WHEN o sistema é acessado em mobile, THEN o Sistema SHALL usar layout empilhado otimizado com gestos de swipe para navegação
3. WHEN layouts são modificados, THEN o Sistema SHALL salvar configurações separadas para cada sistema (60Hz e 50Hz) no localStorage
4. WHEN o sistema é recarregado, THEN o Sistema SHALL restaurar layouts salvos com animação de fade-in
5. WHEN breakpoints são atingidos, THEN o Sistema SHALL adaptar o layout com transições fluidas usando Framer Motion

### Requisito 12: Design System Moderno 2025

**User Story:** Como usuário do sistema, eu quero uma interface visualmente impressionante e moderna, para que a experiência de uso seja comparável aos melhores dashboards do mundo.

#### Acceptance Criteria

1. WHEN a interface é renderizada, THEN o Sistema SHALL usar design glassmorphism com backdrop-blur e transparências sutis
2. WHEN elementos interativos são exibidos, THEN o Sistema SHALL aplicar micro-interações com Framer Motion (hover, tap, drag)
3. WHEN cores são aplicadas, THEN o Sistema SHALL usar paleta vibrante com gradientes modernos (sistema 60Hz: azul/roxo, sistema 50Hz: verde/teal)
4. WHEN tipografia é renderizada, THEN o Sistema SHALL usar fontes modernas (Geist Sans) com hierarquia clara e espaçamento otimizado
5. WHEN componentes são exibidos, THEN o Sistema SHALL usar sombras suaves, bordas arredondadas e efeitos de profundidade (elevation)

### Requisito 13: Otimização de Performance Dual

**User Story:** Como desenvolvedor do sistema, eu quero que a aplicação seja otimizada para performance com dois sistemas ativos, para que os usuários tenham uma experiência fluida mesmo com atualizações frequentes de dados.

#### Acceptance Criteria

1. WHEN componentes pesados são carregados, THEN o Sistema SHALL usar dynamic imports com lazy loading e skeleton loaders animados
2. WHEN dados de ambos os sistemas são gerenciados, THEN o Sistema SHALL usar React.memo e seletores Zustand otimizados para evitar re-renders
3. WHEN cálculos complexos são realizados, THEN o Sistema SHALL usar useMemo para memoização e Web Workers para processamento pesado
4. WHEN o usuário alterna sistemas, THEN o Sistema SHALL pré-carregar dados do sistema inativo em background
5. WHEN múltiplas requisições são feitas, THEN o Sistema SHALL implementar request batching e caching inteligente

### Requisito 14: Tratamento de Erros e Recuperação

**User Story:** Como operador do sistema, eu quero que o sistema trate erros graciosamente e tente se recuperar automaticamente, para que o monitoramento continue mesmo com problemas temporários.

#### Acceptance Criteria

1. WHEN o webservice não responde, THEN o Sistema SHALL exibir mensagem de erro informativa ao usuário
2. WHEN timeout ocorre em requisições, THEN o Sistema SHALL cancelar a requisição após 30 segundos
3. WHEN erros de rede ocorrem, THEN o Sistema SHALL continuar tentando reconectar a cada ciclo de polling
4. WHEN componentes lançam exceções, THEN o Sistema SHALL usar Error Boundary para capturar e exibir erro sem quebrar toda a aplicação
5. WHEN dados inválidos são recebidos, THEN o Sistema SHALL registrar erro no console e continuar processamento com dados válidos

### Requisito 15: Configuração e Inicialização Dual

**User Story:** Como administrador do sistema, eu quero que a configuração seja centralizada e fácil de modificar para ambos os sistemas, para que eu possa adaptar o sistema a diferentes ambientes.

#### Acceptance Criteria

1. WHEN o sistema é inicializado, THEN o Sistema SHALL carregar configurações de openHistorian_UFSC_60Hz.xml e openHistorian_UFSC_50Hz.xml
2. WHEN os arquivos XML são parseados, THEN o Sistema SHALL extrair endereço, usuário, senha e FPS (60 ou 50) de cada webservice
3. WHEN múltiplas instâncias tentam inicializar PMUServices, THEN o Sistema SHALL garantir singletons separados para cada sistema
4. WHEN o Next.js rewrite é configurado, THEN o Sistema SHALL redirecionar requisições /api/historian para o servidor externo único
5. WHEN o usuário acessa o sistema pela primeira vez, THEN o Sistema SHALL detectar sistema preferido baseado em geolocalização (América: 60Hz, Europa: 50Hz)

### Requisito 16: Acessibilidade e Usabilidade

**User Story:** Como usuário com necessidades especiais, eu quero que a interface seja acessível, para que eu possa usar o sistema independentemente de minhas limitações.

#### Acceptance Criteria

1. WHEN elementos interativos são renderizados, THEN o Sistema SHALL incluir atributos ARIA apropriados
2. WHEN cores são usadas para indicar status, THEN o Sistema SHALL também usar ícones ou texto para não depender apenas de cor
3. WHEN o usuário navega por teclado, THEN o Sistema SHALL garantir que todos os elementos interativos sejam acessíveis via Tab
4. WHEN tooltips são exibidos, THEN o Sistema SHALL usar componentes Radix UI com suporte a acessibilidade nativo
5. WHEN texto é exibido, THEN o Sistema SHALL usar tamanhos de fonte legíveis e contraste adequado

### Requisito 17: Modo Escuro e Temas Avançados

**User Story:** Como usuário do sistema, eu quero alternar entre modo claro e escuro com transições suaves, para que eu possa usar o sistema confortavelmente em diferentes condições de iluminação.

#### Acceptance Criteria

1. WHEN o usuário clica no botão de tema, THEN o Sistema SHALL alternar entre modo claro e escuro com animação de transição suave
2. WHEN o tema é alterado, THEN o Sistema SHALL aplicar classes Tailwind CSS apropriadas (dark:) com transição de cores animada
3. WHEN o tema é selecionado, THEN o Sistema SHALL salvar a preferência separadamente para cada sistema no localStorage
4. WHEN o sistema é carregado, THEN o Sistema SHALL restaurar o tema salvo com animação de fade-in
5. WHEN o sistema operacional tem preferência de tema, THEN o Sistema SHALL respeitar essa preferência inicialmente e sincronizar mudanças

### Requisito 18: Animações e Transições Modernas

**User Story:** Como usuário do sistema, eu quero animações fluidas e transições suaves, para que a experiência de uso seja agradável e profissional.

#### Acceptance Criteria

1. WHEN painéis são carregados, THEN o Sistema SHALL animar entrada com stagger effect usando Framer Motion
2. WHEN o usuário alterna entre sistemas, THEN o Sistema SHALL animar transição com slide e fade combinados (300ms)
3. WHEN dados são atualizados, THEN o Sistema SHALL animar mudanças de valores com spring animation
4. WHEN gráficos são renderizados, THEN o Sistema SHALL animar linhas e pontos com draw animation progressiva
5. WHEN hover ocorre em elementos interativos, THEN o Sistema SHALL aplicar scale e glow effects sutis

### Requisito 19: Documentação e Debug

**User Story:** Como desenvolvedor do sistema, eu quero ferramentas de debug e logs detalhados, para que eu possa diagnosticar problemas rapidamente.

#### Acceptance Criteria

1. WHEN operações importantes ocorrem, THEN o Sistema SHALL registrar logs no console com emojis identificadores
2. WHEN o PMUService é inicializado, THEN o Sistema SHALL expor a instância em window.pmuServiceDebug para inspeção
3. WHEN dados são processados, THEN o Sistema SHALL logar estatísticas de PMUs aprovadas e rejeitadas
4. WHEN erros ocorrem, THEN o Sistema SHALL logar stack traces completos para debugging
5. WHEN o Zustand DevTools está habilitado, THEN o Sistema SHALL permitir inspeção do estado global em tempo real
