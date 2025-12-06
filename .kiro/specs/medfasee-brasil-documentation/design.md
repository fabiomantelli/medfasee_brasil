# Documento de Design - Sistema MedFasee Global

## Overview

O Sistema MedFasee Global é uma aplicação web de monitoramento em tempo real de sistemas elétricos construída com Next.js 15, React 19 e TypeScript. A arquitetura suporta dois sistemas elétricos independentes (60Hz e 50Hz) com comutação fluida entre eles, mantendo estado e dados separados para cada sistema.

### Principais Características

- **Arquitetura Dual**: Dois sistemas elétricos completamente independentes (60Hz Brasil e 50Hz Internacional)
- **UI/UX Moderna 2025**: Design glassmorphism, animações Framer Motion, paleta vibrante
- **Performance Otimizada**: Lazy loading, memoização, Web Workers, request batching
- **Tempo Real**: Polling a cada 5 segundos com timestamps UTC-5s
- **Responsivo**: Layout adaptativo para desktop, tablet e mobile
- **Acessível**: Componentes Radix UI com suporte ARIA completo

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js 15 App Router                    │
│                     (Server Components)                       │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────┴────────────────────────────────────────┐
│                  Client Components Layer                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ System       │  │ Dashboard    │  │ Map          │     │
│  │ Switcher     │  │ Panels       │  │ Components   │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                            │                                 │
└────────────────────────────┼─────────────────────────────────┘
                             │
┌────────────────────────────┴─────────────────────────────────┐
│              State Management (Zustand Stores)               │
│  ┌──────────────────────┐  ┌──────────────────────┐        │
│  │ Dashboard Store 60Hz │  │ Dashboard Store 50Hz │        │
│  │ - PMU Measurements   │  │ - PMU Measurements   │        │
│  │ - Region Data        │  │ - Country Data       │        │
│  │ - Statistics         │  │ - Statistics         │        │
│  └──────────┬───────────┘  └──────────┬───────────┘        │
│             │                          │                     │
└─────────────┼──────────────────────────┼─────────────────────┘
              │                          │
┌─────────────┴──────────────────────────┴─────────────────────┐
│                   Service Layer                               │
│  ┌──────────────────────┐  ┌──────────────────────┐         │
│  │ PMU Service 60Hz     │  │ PMU Service 50Hz     │         │
│  │ - Data Fetching      │  │ - Data Fetching      │         │
│  │ - Polling (5s)       │  │ - Polling (5s)       │         │
│  │ - Validation         │  │ - Validation         │         │
│  └──────────┬───────────┘  └──────────┬───────────┘         │
│             │                          │                      │
└─────────────┼──────────────────────────┼──────────────────────┘
              │                          │
┌─────────────┴──────────────────────────┴──────────────────────┐
│                  Data Layer                                    │
│  ┌──────────────────────┐  ┌──────────────────────┐          │
│  │ XML Parser 60Hz      │  │ XML Parser 50Hz      │          │
│  │ (27 PMUs Brasil)     │  │ (17 PMUs Intl)       │          │
│  └──────────┬───────────┘  └──────────┬───────────┘          │
│             │                          │                       │
└─────────────┼──────────────────────────┼───────────────────────┘
              │                          │
              └──────────┬───────────────┘
                         │
┌────────────────────────┴──────────────────────────────────────┐
│              External API (openHistorian)                      │
│              150.162.19.214:6156                               │
│              /historian/timeseriesdata/read/historic           │
└────────────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
App (page.tsx)
├── PMUInitializer (inicializa ambos os sistemas)
│   ├── PMUService 60Hz Instance
│   └── PMUService 50Hz Instance
├── DashboardLayout
│   ├── Header
│   │   ├── SystemSwitcher (60Hz ⇄ 50Hz)
│   │   ├── ThemeToggle
│   │   └── StatusIndicator
│   └── Main Content
│       ├── ResponsiveGridLayout
│       │   ├── Dashboard Panel (métricas)
│       │   ├── Map Panel (contextual)
│       │   ├── Frequency Chart Panel
│       │   ├── Angular Difference Panel
│       │   └── Notifications Panel
│       └── System Status Footer
└── QueryProvider (React Query)
```

## Components and Interfaces

### Core Interfaces

```typescript
// Sistema elétrico (60Hz ou 50Hz)
interface ElectricalSystem {
  id: '60hz' | '50hz';
  name: string;
  nominalFrequency: 60 | 50;
  xmlConfig: string; // path to XML file
  color: {
    primary: string;
    secondary: string;
    gradient: string;
  };
  regions: SystemRegion[];
}

// Região/País do sistema
interface SystemRegion {
  id: string;
  name: string;
  type: 'state' | 'country'; // estado brasileiro ou país internacional
  coordinates: {
    lat: number;
    lon: number;
  };
}

// Dados de PMU (comum para ambos os sistemas)
interface PMUData {
  id: string;
  name: string;
  fullName: string;
  voltLevel: number;
  area: string; // região/país
  state: string;
  station: string;
  lat: number;
  lon: number;
  frequencyId: number;
  dfreqId: number;
  voltageIds: {
    A: { modId: number; angId: number };
    B: { modId: number; angId: number };
    C: { modId: number; angId: number };
  };
}

// Medição de PMU em tempo real
interface PMUMeasurement {
  pmuId: string;
  pmuName: string;
  frequency: number;
  dfreq: number;
  timestamp: string;
  quality: number;
  lat: number;
  lon: number;
  station: string;
  state: string;
  area: string;
  voltLevel: number;
  status: 'active' | 'inactive' | 'warning' | 'critical';
  voltageA?: VoltageData;
  voltageB?: VoltageData;
  voltageC?: VoltageData;
}

interface VoltageData {
  magnitude: number; // kV
  angle: number; // degrees
}

// Estado do Dashboard (Zustand Store)
interface DashboardState {
  // Sistema ativo
  activeSystem: '60hz' | '50hz';
  
  // Serviços PMU
  pmuService60Hz: PMUService | null;
  pmuService50Hz: PMUService | null;
  
  // Dados por sistema
  measurements60Hz: PMUMeasurement[];
  measurements50Hz: PMUMeasurement[];
  
  // Estatísticas por sistema
  stats60Hz: DashboardStats;
  stats50Hz: DashboardStats;
  
  // Estado de conexão por sistema
  isConnected60Hz: boolean;
  isConnected50Hz: boolean;
  
  // UI state
  isInitializing: boolean;
  selectedPMUs: Set<string>;
  error: string | null;
  
  // Actions
  setActiveSystem: (system: '60hz' | '50hz') => void;
  setPmuService60Hz: (service: PMUService) => void;
  setPmuService50Hz: (service: PMUService) => void;
  setMeasurements60Hz: (measurements: PMUMeasurement[]) => void;
  setMeasurements50Hz: (measurements: PMUMeasurement[]) => void;
  // ... outras actions
}

interface DashboardStats {
  totalPMUs: number;
  activePMUs: number;
  averageFrequency: number;
  frequencyStdDev: number;
  lastUpdate: string;
  regionStats: RegionStats[];
}

interface RegionStats {
  region: string;
  frequency: number;
  pmuCount: number;
  status: 'normal' | 'warning' | 'critical';
}
```

### Key Components

#### 1. SystemSwitcher Component

```typescript
interface SystemSwitcherProps {
  activeSystem: '60hz' | '50hz';
  onSystemChange: (system: '60hz' | '50hz') => void;
  isLoading?: boolean;
}

// Design moderno com animações Framer Motion
// - Toggle switch estilizado
// - Indicador visual do sistema ativo
// - Animação de transição suave (300ms)
// - Cores temáticas (60Hz: azul, 50Hz: verde)
```

#### 2. ContextualMap Component

```typescript
interface ContextualMapProps {
  system: '60hz' | '50hz';
  measurements: PMUMeasurement[];
  onPMUClick?: (pmu: PMUMeasurement) => void;
}

// Renderiza mapa apropriado baseado no sistema:
// - 60Hz: Mapa do Brasil (Leaflet)
// - 50Hz: Mapa mundial focado em América do Sul e Europa
// - Marcadores animados com status colorido
// - Popups modernos com glassmorphism
```

#### 3. DualDashboard Component

```typescript
interface DualDashboardProps {
  system: '60hz' | '50hz';
  stats: DashboardStats;
  measurements: PMUMeasurement[];
}

// Dashboard com métricas contextuais:
// - Cards glassmorphism com backdrop-blur
// - Contadores animados (count-up effect)
// - Gráficos de barras por região/país
// - Indicadores de status com animação pulsante
```

#### 4. FrequencyChart Component

```typescript
interface FrequencyChartProps {
  system: '60hz' | '50hz';
  measurements: PMUMeasurement[];
  historicalData: TimeSeriesData[];
  selectedPMUs?: string[];
}

// Gráfico Plotly com:
// - Linhas coloridas por PMU
// - Área sombreada para limites críticos
// - Zoom e pan interativos
// - Tooltip customizado com glassmorphism
// - Paleta de cores temática por sistema
```

## Data Models

### XML Configuration Structure

#### 60Hz System (openHistorian_UFSC_60Hz.xml)

```xml
<smsf xmlns="smsf2">
  <pdc>
    <name>openHistorian_214</name>
    <type>openpdc</type>
    <fps>60</fps>
    <address>150.162.19.214:6156</address>
  </pdc>
  <pmu>
    <idName>N_PA_Belem_UFPA</idName>
    <fullName>UFPA_Belem_PA</fullName>
    <voltLevel>220</voltLevel>
    <local>
      <area>N</area>
      <state>PA</state>
      <station>Belém</station>
      <lat>-1.474</lat>
      <lon>-48.451</lon>
    </local>
    <measurements>
      <freq><fId>115</fId></freq>
      <dFreq><dfId>116</dfId></dFreq>
      <phasor>
        <pPhase>A</pPhase>
        <modId>118</modId>
        <angId>119</angId>
      </phasor>
    </measurements>
  </pmu>
  <!-- 26 more PMUs -->
</smsf>
```

#### 50Hz System (openHistorian_UFSC_50Hz.xml)

```xml
<smsf xmlns="smsf2">
  <pdc>
    <name>openHistorian_UFSC_50Hz</name>
    <type>openpdc</type>
    <fps>50</fps>
    <address>150.162.19.214:6156</address>
  </pdc>
  <pmu>
    <idName>CL_Santiago_UTEM</idName>
    <fullName>CL_UTEM</fullName>
    <voltLevel>380</voltLevel>
    <local>
      <area>Chile</area>
      <state>Santiago</state>
      <station>Santiago</station>
      <lat>-33.448536</lat>
      <lon>-70.657968</lon>
    </local>
    <measurements>
      <freq><fId>1842</fId></freq>
      <dFreq><dfId>1843</dfId></dFreq>
      <phasor>
        <pPhase>A</pPhase>
        <modId>1845</modId>
        <angId>1846</angId>
      </phasor>
    </measurements>
  </pmu>
  <!-- 16 more PMUs -->
</smsf>
```

### Data Flow

```
1. Initialization
   ├── Load openHistorian_UFSC_60Hz.xml → Parse → Create PMUService60Hz
   ├── Load openHistorian_UFSC_50Hz.xml → Parse → Create PMUService50Hz
   └── Initialize Zustand stores for both systems

2. Data Polling (every 5 seconds per system)
   ├── PMUService60Hz.getCurrentData()
   │   ├── Batch IDs (max 10 per request)
   │   ├── Fetch from /api/historian/timeseriesdata/read/historic
   │   ├── Timestamp: UTC - 5 seconds
   │   └── Validate: frequency > 0 AND voltage phase A present
   └── PMUService50Hz.getCurrentData()
       └── (same process)

3. State Update
   ├── Measurements → Zustand Store
   ├── Calculate Statistics (avg freq, std dev, region stats)
   ├── Update Connection Status
   └── Notify Observers (React components)

4. UI Rendering
   ├── Active System determines which data to display
   ├── Components subscribe to relevant store slices
   ├── Animations triggered on data changes
   └── Charts updated with new data points
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Dual XML Configuration Loading
*For any* pair of valid XML configuration files (60Hz and 50Hz), when the system is initialized, both configurations should be successfully loaded and parsed without errors.
**Validates: Requirements 1.1, 15.1**

### Property 2: Singleton PMU Services per System
*For any* number of initialization attempts, the system should maintain exactly one PMUService instance for 60Hz system and exactly one PMUService instance for 50Hz system.
**Validates: Requirements 1.2, 15.3**

### Property 3: System Data Isolation
*For any* system selection (60Hz or 50Hz), only data and panels corresponding to the selected system should be visible in the rendered output.
**Validates: Requirements 1.3**

### Property 4: State Preservation on System Switch
*For any* sequence of system switches, the data and state of the inactive system should remain unchanged and be restored when that system becomes active again.
**Validates: Requirements 1.4, 5.5, 7.5, 8.5**

### Property 5: Independent Polling
*For any* time interval, both 60Hz and 50Hz systems should receive data updates independently without one system's polling affecting the other's timing or data.
**Validates: Requirements 1.5**

### Property 6: Active System Visual Indication
*For any* selected system, the UI should apply distinct CSS classes or styles to indicate which system is currently active.
**Validates: Requirements 2.4**

### Property 7: Transition Performance
*For any* system switch operation, the transition animation should complete in less than or equal to 300 milliseconds.
**Validates: Requirements 2.5**

### Property 8: Independent Webservice Connections
*For any* system initialization, each system (60Hz and 50Hz) should establish its own independent connection to the webservice Historian.
**Validates: Requirements 3.3**

### Property 9: Polling Interval and Timestamp Correctness
*For any* data fetch operation, the system should request data at 5-second intervals using timestamps of UTC current time minus 5 seconds.
**Validates: Requirements 3.4**

### Property 10: PMU Data Validation
*For any* received PMU data point, it should only be included in the active dataset if it has valid frequency (> 0) AND valid voltage phase A data (magnitude and angle present).
**Validates: Requirements 3.5, 4.1, 4.2, 4.3**

### Property 11: Batch Size Limit
*For any* data fetch request, the number of Historian IDs in a single batch should not exceed 10.
**Validates: Requirements 4.4**

### Property 12: Connection Status on Network Error
*For any* network error or timeout during data fetching, the system should update the connection status to disconnected for the affected system.
**Validates: Requirements 4.5**

### Property 13: Dual Store Instances
*For any* system initialization, two separate Zustand store instances should be created - one for 60Hz system and one for 50Hz system.
**Validates: Requirements 5.1**

### Property 14: State Immutability
*For any* state update operation, the previous state should remain unchanged (immutable) and a new state object should be created.
**Validates: Requirements 5.2**

### Property 15: Minimal Re-renders
*For any* data update that doesn't affect a component's subscribed state slice, that component should not re-render.
**Validates: Requirements 5.3, 13.2**

### Property 16: Independent Statistics Calculation
*For any* set of PMU measurements, statistics (total PMUs, active PMUs, average frequency, standard deviation) should be calculated independently for each system.
**Validates: Requirements 5.4, 9.2**

### Property 17: Map Marker Correspondence
*For any* active PMU in the current system, there should be exactly one corresponding marker rendered on the map at the PMU's coordinates.
**Validates: Requirements 6.3**

### Property 18: Marker Popup Data Completeness
*For any* marker click event, the displayed popup should contain the PMU's name, current frequency, voltage, and timestamp.
**Validates: Requirements 6.4**

### Property 19: Status-Based Marker Coloring
*For any* PMU with frequency outside normal range, the marker color should reflect the status (green=normal, yellow=warning, red=critical).
**Validates: Requirements 6.5**

### Property 20: PMU Selection Filtering
*For any* set of selected PMUs, the frequency chart should display data only for those selected PMUs.
**Validates: Requirements 7.2**

### Property 21: Critical Frequency Highlighting
*For any* frequency data point that exceeds ±0.5Hz from nominal frequency, the chart should visually highlight that region with shaded areas.
**Validates: Requirements 7.4**

### Property 22: Angular Difference Calculation
*For any* pair of PMUs with valid voltage phasor data, the system should calculate the angular difference between them correctly (angle_A - angle_B).
**Validates: Requirements 8.1**

### Property 23: System-Specific Color Palette
*For any* rendered chart or visualization, the color palette should match the active system (blue tones for 60Hz, green tones for 50Hz).
**Validates: Requirements 8.3**

### Property 24: Angular Limit Alerts
*For any* angular difference that exceeds safe limits, the system should display a visual alert or highlight.
**Validates: Requirements 8.4**

### Property 25: Critical Frequency Notification
*For any* frequency deviation greater than 0.5Hz from nominal, the system should generate a critical notification.
**Validates: Requirements 10.1**

### Property 26: Warning Frequency Notification
*For any* frequency deviation between 0.2Hz and 0.5Hz from nominal, the system should generate a warning notification.
**Validates: Requirements 10.2**

### Property 27: Notification Limit
*For any* time instant, the system should display at most 5 notifications simultaneously on screen.
**Validates: Requirements 10.4**

### Property 28: Notification History Isolation
*For any* system switch, the notification history of the inactive system should be preserved and not mixed with the active system's notifications.
**Validates: Requirements 10.5**

### Property 29: Desktop Drag-and-Drop
*For any* desktop viewport (width > 768px), panels should be draggable and resizable using react-grid-layout.
**Validates: Requirements 11.1**

### Property 30: Mobile Stacked Layout
*For any* mobile viewport (width ≤ 768px), the system should render a stacked layout without drag-and-drop functionality.
**Validates: Requirements 11.2**

### Property 31: Layout Persistence per System
*For any* layout modification, the system should save separate layout configurations for 60Hz and 50Hz systems in localStorage.
**Validates: Requirements 11.3**

### Property 32: Layout Restoration
*For any* page reload, the system should restore the previously saved layout configuration for each system from localStorage.
**Validates: Requirements 11.4**

### Property 33: Responsive Layout Adaptation
*For any* viewport width change that crosses a breakpoint, the layout should adapt to the appropriate grid configuration.
**Validates: Requirements 11.5**

### Property 34: Dynamic Import Loading
*For any* heavy component, the system should use dynamic imports with lazy loading to defer loading until needed.
**Validates: Requirements 13.1**

### Property 35: Calculation Memoization
*For any* expensive calculation with unchanged inputs, the system should return the memoized result without recalculating.
**Validates: Requirements 13.3**

### Property 36: Background Data Preloading
*For any* active system, the system should preload data for the inactive system in the background.
**Validates: Requirements 13.4**

### Property 37: Request Batching
*For any* set of multiple simultaneous data requests, the system should batch them into fewer network calls.
**Validates: Requirements 13.5**

### Property 38: Error Message Display
*For any* webservice connection failure, the system should display an informative error message to the user.
**Validates: Requirements 14.1**

### Property 39: Request Timeout
*For any* data fetch request, if no response is received within 30 seconds, the request should be cancelled.
**Validates: Requirements 14.2**

### Property 40: Reconnection Attempts
*For any* network error, the system should continue attempting to reconnect on each subsequent polling cycle.
**Validates: Requirements 14.3**

### Property 41: Error Boundary Isolation
*For any* component exception, the Error Boundary should catch it and display an error UI without crashing the entire application.
**Validates: Requirements 14.4**

### Property 42: Invalid Data Handling
*For any* invalid data received from the webservice, the system should log the error and continue processing valid data.
**Validates: Requirements 14.5**

### Property 43: XML Field Extraction
*For any* valid XML configuration file, the parser should successfully extract address, user, password, and FPS fields.
**Validates: Requirements 15.2**

### Property 44: Proxy Redirection
*For any* request to /api/historian, Next.js should redirect it to the external webservice at 150.162.19.214:6156.
**Validates: Requirements 15.4**

### Property 45: Geolocation-Based System Selection
*For any* first-time user, the system should detect their geographic location and select the appropriate default system (Americas → 60Hz, Europe → 50Hz).
**Validates: Requirements 15.5**

### Property 46: ARIA Attributes Presence
*For any* interactive element, appropriate ARIA attributes should be present in the rendered HTML.
**Validates: Requirements 16.1**

### Property 47: Non-Color Status Indicators
*For any* status indication using color, there should also be an icon or text label providing the same information.
**Validates: Requirements 16.2**

### Property 48: Keyboard Navigation
*For any* interactive element, it should be reachable and operable using keyboard Tab navigation.
**Validates: Requirements 16.3**

### Property 49: Color Contrast Compliance
*For any* text element, the color contrast ratio should meet WCAG AA standards (minimum 4.5:1 for normal text).
**Validates: Requirements 16.5**

### Property 50: Theme Toggle
*For any* theme toggle action, the system should switch between light and dark modes and apply appropriate CSS classes.
**Validates: Requirements 17.1, 17.2**

### Property 51: Theme Persistence per System
*For any* theme selection, the system should save separate theme preferences for 60Hz and 50Hz systems in localStorage.
**Validates: Requirements 17.3**

### Property 52: Theme Restoration
*For any* page load, the system should restore the previously saved theme preference for each system from localStorage.
**Validates: Requirements 17.4**

### Property 53: OS Theme Preference Sync
*For any* system initialization, if the OS has a theme preference (prefers-color-scheme), the system should respect it initially.
**Validates: Requirements 17.5**

### Property 54: Operation Logging
*For any* important system operation, a log entry should be written to the console with an emoji identifier.
**Validates: Requirements 19.1**

### Property 55: Debug Instance Exposure
*For any* PMUService initialization, the instance should be exposed on window.pmuServiceDebug for debugging purposes.
**Validates: Requirements 19.2**

### Property 56: Statistics Logging
*For any* data processing cycle, the system should log statistics about approved and rejected PMUs.
**Validates: Requirements 19.3**

### Property 57: Error Stack Trace Logging
*For any* error occurrence, the system should log the complete stack trace to the console.
**Validates: Requirements 19.4**

## Error Handling

### Error Categories

1. **Network Errors**
   - Connection timeout (30s)
   - Server unavailable (500, 503)
   - Network disconnection
   - **Handling**: Update connection status, show user notification, retry on next polling cycle

2. **Data Validation Errors**
   - Missing frequency data
   - Missing voltage data
   - Invalid data format
   - **Handling**: Log error, filter out invalid PMU, continue with valid data

3. **Parsing Errors**
   - Malformed XML
   - Missing required fields
   - Invalid data types
   - **Handling**: Log error with details, use fallback configuration if available

4. **Component Errors**
   - React component exceptions
   - Rendering failures
   - **Handling**: Error Boundary catches, displays error UI, logs to console

5. **State Management Errors**
   - Store update failures
   - Selector errors
   - **Handling**: Log error, attempt recovery, maintain last known good state

### Error Recovery Strategies

```typescript
// Network Error Recovery
async function fetchWithRetry(
  url: string,
  maxRetries: number = 3,
  timeout: number = 30000
): Promise<Response> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      
      if (response.ok) return response;
      
      if (attempt === maxRetries) throw new Error(`Failed after ${maxRetries} attempts`);
      
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
    } catch (error) {
      if (attempt === maxRetries) throw error;
    }
  }
  throw new Error('Fetch failed');
}

// Data Validation with Graceful Degradation
function validatePMUData(data: unknown): PMUMeasurement | null {
  try {
    // Validate required fields
    if (!hasValidFrequency(data)) {
      console.warn('Invalid frequency data:', data);
      return null;
    }
    
    if (!hasValidVoltage(data)) {
      console.warn('Invalid voltage data:', data);
      return null;
    }
    
    return data as PMUMeasurement;
  } catch (error) {
    console.error('Data validation error:', error);
    return null;
  }
}

// Component Error Boundary
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Component error:', error, errorInfo);
    // Log to error tracking service
    // Display fallback UI
  }
}
```

## Testing Strategy

### Unit Testing

**Framework**: Jest + React Testing Library

**Coverage Areas**:
1. **Utility Functions**
   - XML parsing (XMLParser class)
   - Data validation functions
   - Statistical calculations
   - Timestamp formatting

2. **React Hooks**
   - useDashboard
   - usePMUData
   - usePMUSelection
   - useLoadingState

3. **State Management**
   - Zustand store actions
   - Selectors
   - State updates with Immer

4. **Component Logic**
   - SystemSwitcher state management
   - Map marker rendering logic
   - Chart data transformation

**Example Unit Tests**:

```typescript
describe('XMLParser', () => {
  it('should parse valid 60Hz XML configuration', () => {
    const xml = `<smsf><pdc><fps>60</fps></pdc></smsf>`;
    const parser = new XMLParser(xml);
    const config = parser.parseWebServiceConfig();
    expect(config.fps).toBe(60);
  });
  
  it('should extract all PMU data fields', () => {
    const xml = readFileSync('openHistorian_UFSC_60Hz.xml');
    const parser = new XMLParser(xml);
    const pmus = parser.parsePMUs();
    expect(pmus.length).toBe(27);
    expect(pmus[0]).toHaveProperty('frequencyId');
    expect(pmus[0]).toHaveProperty('voltageIds.A.modId');
  });
});

describe('PMUService', () => {
  it('should filter out PMUs without valid frequency data', () => {
    const measurements = [
      { frequency: 60.0, voltageA: { magnitude: 220, angle: 0 } },
      { frequency: 0, voltageA: { magnitude: 220, angle: 0 } },
      { frequency: null, voltageA: { magnitude: 220, angle: 0 } }
    ];
    const valid = measurements.filter(m => m.frequency > 0);
    expect(valid).toHaveLength(1);
  });
});

describe('useDashboard hook', () => {
  it('should return correct active system data', () => {
    const { result } = renderHook(() => useDashboard());
    act(() => {
      result.current.setActiveSystem('60hz');
    });
    expect(result.current.activeSystem).toBe('60hz');
  });
});
```

### Property-Based Testing

**Framework**: fast-check (JavaScript property-based testing library)

**Configuration**: Minimum 100 iterations per property test

**Property Test Examples**:

```typescript
import fc from 'fast-check';

describe('Property Tests', () => {
  /**
   * Feature: medfasee-brasil-documentation, Property 10: PMU Data Validation
   * Validates: Requirements 3.5, 4.1, 4.2, 4.3
   */
  it('should only accept PMUs with valid frequency AND voltage data', () => {
    fc.assert(
      fc.property(
        fc.record({
          frequency: fc.float({ min: 0, max: 100 }),
          voltageA: fc.record({
            magnitude: fc.float({ min: 0, max: 1000 }),
            angle: fc.float({ min: -180, max: 180 })
          })
        }),
        (pmuData) => {
          const isValid = validatePMUData(pmuData);
          const hasValidFreq = pmuData.frequency > 0;
          const hasValidVoltage = pmuData.voltageA.magnitude > 0;
          
          // Property: PMU is valid IFF it has valid frequency AND valid voltage
          return isValid === (hasValidFreq && hasValidVoltage);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Feature: medfasee-brasil-documentation, Property 4: State Preservation on System Switch
   * Validates: Requirements 1.4, 5.5, 7.5, 8.5
   */
  it('should preserve inactive system data when switching systems', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({
          pmuId: fc.string(),
          frequency: fc.float({ min: 59, max: 61 })
        })),
        fc.array(fc.record({
          pmuId: fc.string(),
          frequency: fc.float({ min: 49, max: 51 })
        })),
        (data60Hz, data50Hz) => {
          const store = createDashboardStore();
          
          // Set data for both systems
          store.setMeasurements60Hz(data60Hz);
          store.setMeasurements50Hz(data50Hz);
          
          // Switch to 60Hz
          store.setActiveSystem('60hz');
          const snapshot60Hz = store.measurements60Hz;
          
          // Switch to 50Hz
          store.setActiveSystem('50hz');
          
          // Switch back to 60Hz
          store.setActiveSystem('60hz');
          
          // Property: 60Hz data should be unchanged
          return JSON.stringify(store.measurements60Hz) === JSON.stringify(snapshot60Hz);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Feature: medfasee-brasil-documentation, Property 11: Batch Size Limit
   * Validates: Requirements 4.4
   */
  it('should never exceed 10 IDs per batch', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 10000 }), { minLength: 1, maxLength: 100 }),
        (historianIds) => {
          const batches = createBatches(historianIds, 10);
          
          // Property: All batches should have <= 10 IDs
          return batches.every(batch => batch.length <= 10);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Feature: medfasee-brasil-documentation, Property 22: Angular Difference Calculation
   * Validates: Requirements 8.1
   */
  it('should calculate angular difference correctly for any pair of PMUs', () => {
    fc.assert(
      fc.property(
        fc.float({ min: -180, max: 180 }),
        fc.float({ min: -180, max: 180 }),
        (angleA, angleB) => {
          const diff = calculateAngularDifference(angleA, angleB);
          
          // Property: Angular difference should be angle_A - angle_B (normalized to -180 to 180)
          const expected = normalizeAngle(angleA - angleB);
          return Math.abs(diff - expected) < 0.001; // floating point tolerance
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Feature: medfasee-brasil-documentation, Property 27: Notification Limit
   * Validates: Requirements 10.4
   */
  it('should display at most 5 notifications simultaneously', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({
          id: fc.string(),
          message: fc.string(),
          severity: fc.constantFrom('info', 'warning', 'critical')
        }), { minLength: 0, maxLength: 20 }),
        (notifications) => {
          const notificationSystem = createNotificationSystem();
          
          // Add all notifications
          notifications.forEach(n => notificationSystem.add(n));
          
          // Property: Visible notifications should be <= 5
          return notificationSystem.getVisible().length <= 5;
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Feature: medfasee-brasil-documentation, Property 35: Calculation Memoization
   * Validates: Requirements 13.3
   */
  it('should return memoized result for unchanged inputs', () => {
    fc.assert(
      fc.property(
        fc.array(fc.float({ min: 59, max: 61 })),
        (frequencies) => {
          const calculate = memoize((freqs: number[]) => {
            return freqs.reduce((sum, f) => sum + f, 0) / freqs.length;
          });
          
          // Calculate twice with same input
          const result1 = calculate(frequencies);
          const result2 = calculate(frequencies);
          
          // Property: Results should be identical (same reference if memoized)
          return result1 === result2;
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Testing

**Framework**: Playwright (E2E testing)

**Test Scenarios**:
1. **System Switching Flow**
   - Load application
   - Verify 60Hz system loads by default (for Americas)
   - Click system switcher
   - Verify 50Hz system loads
   - Verify 60Hz data is preserved when switching back

2. **Real-time Data Updates**
   - Mock webservice responses
   - Verify polling occurs every 5 seconds
   - Verify UI updates with new data
   - Verify charts animate smoothly

3. **Responsive Layout**
   - Test on desktop viewport (1920x1080)
   - Test on tablet viewport (768x1024)
   - Test on mobile viewport (375x667)
   - Verify layout adapts correctly

4. **Error Handling**
   - Simulate network failure
   - Verify error message displays
   - Verify reconnection attempts
   - Verify system recovers when network restored

### Performance Testing

**Metrics to Monitor**:
- Initial page load time (< 2s)
- Time to Interactive (< 3s)
- First Contentful Paint (< 1s)
- Component re-render count (minimize)
- Memory usage (< 100MB)
- Network request count (batch efficiently)

**Tools**:
- Lighthouse CI
- React DevTools Profiler
- Chrome Performance tab
- Bundle analyzer

### Accessibility Testing

**Tools**:
- axe-core (automated accessibility testing)
- WAVE browser extension
- Screen reader testing (NVDA, JAWS)
- Keyboard navigation testing

**Checklist**:
- All interactive elements have ARIA labels
- Color contrast meets WCAG AA
- Keyboard navigation works for all features
- Screen reader announces state changes
- Focus indicators are visible

## Deployment and Configuration

### Environment Variables

```env
# Next.js Configuration
NEXT_PUBLIC_API_URL=http://150.162.19.214:6156
NEXT_PUBLIC_POLLING_INTERVAL=5000
NEXT_PUBLIC_REQUEST_TIMEOUT=30000

# Feature Flags
NEXT_PUBLIC_ENABLE_60HZ=true
NEXT_PUBLIC_ENABLE_50HZ=true
NEXT_PUBLIC_ENABLE_GEOLOCATION=true

# Analytics (optional)
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_SENTRY_DSN=
```

### Build Configuration

```typescript
// next.config.ts
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/historian/:path*',
        destination: 'http://150.162.19.214:6156/historian/:path*',
      },
    ];
  },
  
  // Performance optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  
  // Image optimization
  images: {
    domains: ['150.162.19.214'],
  },
  
  // Experimental features
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['framer-motion', 'plotly.js'],
  },
};
```

### Deployment Checklist

- [ ] Run production build (`npm run build`)
- [ ] Verify no console errors
- [ ] Test on multiple browsers (Chrome, Firefox, Safari, Edge)
- [ ] Test on multiple devices (desktop, tablet, mobile)
- [ ] Verify webservice connectivity
- [ ] Check Lighthouse scores (Performance, Accessibility, Best Practices, SEO)
- [ ] Verify error tracking is configured
- [ ] Test system switching functionality
- [ ] Verify data updates in real-time
- [ ] Check responsive layout on all breakpoints

## Future Enhancements

### Phase 2 Features

1. **Historical Data Analysis**
   - Date range selector
   - Export data to CSV/Excel
   - Statistical analysis tools
   - Trend prediction using ML

2. **Advanced Visualizations**
   - 3D network topology
   - Heatmaps for regional analysis
   - Animated flow diagrams
   - Custom dashboard builder

3. **Collaboration Features**
   - Multi-user support
   - Shared dashboards
   - Annotations and comments
   - Real-time collaboration

4. **Mobile App**
   - Native iOS/Android apps
   - Push notifications
   - Offline mode
   - Widget support

5. **AI-Powered Insights**
   - Anomaly detection
   - Predictive alerts
   - Automated reports
   - Natural language queries

### Technical Debt

- Migrate from Leaflet to Mapbox GL for better performance
- Implement service workers for offline support
- Add comprehensive E2E test coverage
- Optimize bundle size (current: ~500KB, target: <300KB)
- Implement proper error tracking (Sentry integration)
- Add performance monitoring (Web Vitals)
- Implement proper logging infrastructure
- Add comprehensive documentation (Storybook)

---

**Document Version**: 1.0  
**Last Updated**: December 2025  
**Authors**: Kiro AI Assistant  
**Status**: Ready for Implementation
