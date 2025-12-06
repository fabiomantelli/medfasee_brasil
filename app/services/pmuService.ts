import { PMUData, WebServiceConfig } from '../utils/xmlParser';

export interface TimeSeriesDataPoint {
  HistorianID: number;
  Time: string;
  Value: number;
  Quality: number;
}

export interface TimeSeriesResponse {
  TimeSeriesDataPoints: TimeSeriesDataPoint[];
}

export interface RegionData {
  region: string;
  frequency: number;
  status: string;
  pmuCount: number;
  lastUpdate: string;
}

export interface VoltageData {
  magnitude: number;
  angle: number;
}

export interface PMUMeasurement {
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
  status: string;
  voltageA?: VoltageData;
  voltageB?: VoltageData;
  voltageC?: VoltageData;
}

export class PMUService {
  private static instance60Hz: PMUService | null = null;
  private static instance50Hz: PMUService | null = null;
  
  private config: WebServiceConfig;
  private pmus: PMUData[];
  private fps: 60 | 50;
  private systemId: '60hz' | '50hz';
  private observers: ((measurements: PMUMeasurement[]) => void)[] = [];
  private connectionStatusCallback: ((connected: boolean) => void) | null = null;
  private pollingInterval: NodeJS.Timeout | null = null;
  private isPolling = false;
  private lastMeasurements: PMUMeasurement[] = [];
  private debounceTimeout: NodeJS.Timeout | null = null;
  private pendingUpdate = false;
  private lastConnectionStatus: boolean | null = null;
  private connectionStatusDebounceTimeout: NodeJS.Timeout | null = null;

  constructor(config: WebServiceConfig, pmus: PMUData[], fps: 60 | 50) {
    this.config = config;
    this.pmus = pmus;
    this.fps = fps;
    this.systemId = fps === 60 ? '60hz' : '50hz';
    
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Construtor chamado`);
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Config:`, this.config);
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - FPS: ${this.fps}Hz`);
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - PMUs carregadas: ${this.pmus.length}`);
    
    // Log das PMUs carregadas
    this.pmus.forEach((pmu, index) => {
      console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - PMU ${index + 1}: ${pmu.fullName} (freq: ${pmu.frequencyId}, volt: ${pmu.voltageIds.A.modId})`);
      
      // Log específico para Itaipu (sistema 60Hz)
      if (pmu.fullName.includes('Itaipu') && this.fps === 60) {
        console.log(`🎯 PMU Service ${this.systemId.toUpperCase()} - ITAIPU DETECTADA:`, {
          id: pmu.id,
          fullName: pmu.fullName,
          frequencyId: pmu.frequencyId,
          dfreqId: pmu.dfreqId,
          voltageA_modId: pmu.voltageIds.A.modId,
          voltageA_angId: pmu.voltageIds.A.angId
        });
      }
    });
    
    // Expor no window para debug com identificador único por sistema
    if (typeof window !== 'undefined') {
      const debugKey = `pmuServiceDebug${this.fps}Hz` as 'pmuServiceDebug60Hz' | 'pmuServiceDebug50Hz';
      (window as Window & { pmuServiceDebug60Hz?: PMUService; pmuServiceDebug50Hz?: PMUService })[debugKey] = this;
      console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Exposto no window.${debugKey} para debug`);
    }
  }

  public static getInstance60Hz(config?: WebServiceConfig, pmus?: PMUData[]): PMUService {
    if (!PMUService.instance60Hz) {
      if (!config || !pmus) {
        throw new Error('PMU Service 60Hz - Config e PMUs são obrigatórios na primeira inicialização');
      }
      console.log('🚀 PMU Service 60Hz - Criando nova instância singleton');
      PMUService.instance60Hz = new PMUService(config, pmus, 60);
    } else {
      console.log('🚀 PMU Service 60Hz - Retornando instância singleton existente');
    }
    return PMUService.instance60Hz;
  }

  public static getInstance50Hz(config?: WebServiceConfig, pmus?: PMUData[]): PMUService {
    if (!PMUService.instance50Hz) {
      if (!config || !pmus) {
        throw new Error('PMU Service 50Hz - Config e PMUs são obrigatórios na primeira inicialização');
      }
      console.log('🚀 PMU Service 50Hz - Criando nova instância singleton');
      PMUService.instance50Hz = new PMUService(config, pmus, 50);
    } else {
      console.log('🚀 PMU Service 50Hz - Retornando instância singleton existente');
    }
    return PMUService.instance50Hz;
  }

  public static resetInstance60Hz() {
    if (PMUService.instance60Hz) {
      PMUService.instance60Hz.stop();
      PMUService.instance60Hz = null;
      console.log('🚀 PMU Service 60Hz - Instância singleton resetada');
    }
  }

  public static resetInstance50Hz() {
    if (PMUService.instance50Hz) {
      PMUService.instance50Hz.stop();
      PMUService.instance50Hz = null;
      console.log('🚀 PMU Service 50Hz - Instância singleton resetada');
    }
  }

  // Legacy method for backward compatibility - defaults to 60Hz
  public static getInstance(config?: WebServiceConfig, pmus?: PMUData[]): PMUService {
    console.warn('⚠️ PMU Service - getInstance() is deprecated. Use getInstance60Hz() or getInstance50Hz() instead.');
    return PMUService.getInstance60Hz(config, pmus);
  }

  public static resetInstance() {
    console.warn('⚠️ PMU Service - resetInstance() is deprecated. Use resetInstance60Hz() or resetInstance50Hz() instead.');
    PMUService.resetInstance60Hz();
  }

  public getFPS(): 60 | 50 {
    return this.fps;
  }

  public getSystemId(): '60hz' | '50hz' {
    return this.systemId;
  }

  // Public method to start polling
  public start() {
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - start() chamado - iniciando polling contínuo`);
    this.startPolling();
  }
  
  // Public method to force immediate data fetch
  public async forceUpdate(): Promise<PMUMeasurement[]> {
    console.log(`⚡ PMU Service ${this.systemId.toUpperCase()} - Forçando atualização imediata...`);
    try {
      const measurements = await this.getAllPMUMeasurements();
      this.lastMeasurements = measurements;
      this.notifyObservers(measurements);
      console.log(`⚡ PMU Service ${this.systemId.toUpperCase()} - Atualização forçada concluída: ${measurements.length} PMUs`);
      return measurements;
    } catch (error) {
      console.error(`❌ PMU Service ${this.systemId.toUpperCase()} - Erro na atualização forçada:`, error);
      return [];
    }
  }

  // Public method to stop polling
  public stop() {
    this.stopPolling();
  }

  // Observer pattern methods
  subscribe(callback: (measurements: PMUMeasurement[]) => void): () => void {
    console.log(`🔔 PMU Service ${this.systemId.toUpperCase()} - Novo observer registrado. Total observers: ${this.observers.length + 1}`);
    this.observers.push(callback);
    
    // Se já temos dados da primeira requisição, enviar imediatamente
    if (this.lastMeasurements.length > 0) {
      console.log(`📊 PMU Service ${this.systemId.toUpperCase()} - Enviando dados existentes para novo observer: ${this.lastMeasurements.length}`);
      callback(this.lastMeasurements);
    }
    
    // Start polling if this is the first observer
    if (this.observers.length === 1 && !this.isPolling) {
      console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Primeiro observer, iniciando polling...`);
      this.startPolling();
    }
    
    // Return unsubscribe function
    return () => {
      const index = this.observers.indexOf(callback);
      if (index > -1) {
        this.observers.splice(index, 1);
      }
      
      // Stop polling if no more observers
      if (this.observers.length === 0) {
        this.stopPolling();
      }
    };
  }

  public subscribeToConnectionStatus(callback: (connected: boolean) => void): void {
    this.connectionStatusCallback = callback;
  }

  private notifyObservers(measurements: PMUMeasurement[]) {
    console.log(`🔔 PMU Service ${this.systemId.toUpperCase()} - notifyObservers called with ${measurements.length} measurements`);
    console.log(`🔔 PMU Service ${this.systemId.toUpperCase()} - ${this.observers.length} observers registered`);
    
    this.observers.forEach((callback, index) => {
      try {
        console.log(`🔔 PMU Service ${this.systemId.toUpperCase()} - Calling observer ${index + 1}/${this.observers.length}`);
        callback(measurements);
        console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - Observer ${index + 1} executed successfully`);
      } catch (error) {
        console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - Error in observer ${index + 1} callback:`, error);
      }
    });
  }

  private updateConnectionStatus(connected: boolean): void {
    // Evitar chamadas duplicadas do mesmo status
    if (this.lastConnectionStatus === connected) {
      console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - Status ${connected} já definido, ignorando chamada duplicada`);
      return;
    }

    // Debounce para evitar múltiplas chamadas em sequência rápida
    if (this.connectionStatusDebounceTimeout) {
      clearTimeout(this.connectionStatusDebounceTimeout);
    }

    this.connectionStatusDebounceTimeout = setTimeout(() => {
      console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - updateConnectionStatus chamado com: ${connected}`);
      console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - Callback existe: ${!!this.connectionStatusCallback}`);
      
      if (this.connectionStatusCallback) {
        console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - EXECUTANDO callback com status: ${connected}`);
        this.connectionStatusCallback(connected);
        console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - Callback executado com sucesso`);
        this.lastConnectionStatus = connected;
      } else {
        console.warn(`⚠️ PMU Service ${this.systemId.toUpperCase()} - Nenhum callback registrado para status de conexão`);
      }
    }, 1000); // Debounce de 1 segundo
  }

  private async startPolling() {
    if (this.isPolling) {
      console.log(`⚠️ PMU Service ${this.systemId.toUpperCase()} - Polling already active`);
      return;
    }
    
    this.isPolling = true;
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Starting automatic polling every 5 seconds`);
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Observers count: ${this.observers.length}`);
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Iniciando polling INDEPENDENTE:`);
    console.log(`  ⏰ Intervalo: 5 segundos exatos`);
    console.log(`  📊 Dados: sempre UTC atual - 5 segundos`);
    console.log(`  🎯 Timestamp: dinâmico para dados mais recentes`);
    console.log(`  🔢 FPS: ${this.fps}Hz`);
    
    // Initial fetch
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Executando primeira busca...`);
    try {
      await this.fetchAndNotify();
      console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - Primeira busca concluída`);
    } catch (error) {
      console.error(`❌ PMU Service ${this.systemId.toUpperCase()} - Erro na primeira busca:`, error);
    }
    
    // Set up interval - atualiza a cada 5 segundos, sempre buscando dados de UTC atual - 5s
    // Cada instância (60Hz e 50Hz) tem seu próprio interval independente
    console.log(`🚀 PMU Service ${this.systemId.toUpperCase()} - Configurando interval de 5 segundos...`);
    this.pollingInterval = setInterval(async () => {
      const cycleStart = new Date();
      console.log(`\n🔄 PMU Service ${this.systemId.toUpperCase()} - NOVO CICLO iniciado em ${cycleStart.toISOString()}`);
      try {
        await this.fetchAndNotify();
        const cycleEnd = new Date();
        const cycleDuration = cycleEnd.getTime() - cycleStart.getTime();
        console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - Ciclo concluído em ${cycleDuration}ms`);
      } catch (error) {
        console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - Erro no ciclo:`, error);
      }
    }, 5000);
    console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - Interval configurado com sucesso`);
  }

  private stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    if (this.connectionStatusDebounceTimeout) {
      clearTimeout(this.connectionStatusDebounceTimeout);
      this.connectionStatusDebounceTimeout = null;
    }
    this.isPolling = false;
    console.log(`⏹️ PMU Service ${this.systemId.toUpperCase()} - Stopped automatic polling`);
  }

  private async fetchAndNotify() {
    try {
      const fetchStart = new Date();
      console.log(`📡 PMU Service ${this.systemId.toUpperCase()} - Buscando dados em ${fetchStart.toISOString()}`);
      console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Iniciando getAllPMUMeasurements...`);
      
      const measurements = await this.getAllPMUMeasurements();
      
      console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - getAllPMUMeasurements concluído, retornou ${measurements.length} measurements`);
      this.lastMeasurements = measurements;
      
      const fetchEnd = new Date();
      const fetchDuration = fetchEnd.getTime() - fetchStart.getTime();
      console.log(`📊 PMU Service ${this.systemId.toUpperCase()} - ${measurements.length} PMUs processadas em ${fetchDuration}ms`);
      
      console.log(`🚨 PMU Service ${this.systemId.toUpperCase()} - ANTES DE NOTIFICAR OBSERVERS - measurements.length: ${measurements.length}`);
      this.notifyObservers(measurements);
      console.log(`🚨 PMU Service ${this.systemId.toUpperCase()} - DEPOIS DE NOTIFICAR OBSERVERS`);
    } catch (error) {
      console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - Erro ao buscar dados:`, error);
      console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - Stack trace:`, (error as Error).stack);
    }
  }

  // Get last cached measurements (synchronous)
  getLastMeasurements(): PMUMeasurement[] {
    return this.lastMeasurements;
  }

  // Get current data for specific PMU IDs with batching to avoid server overload
  // Requirements: 3.4 (polling interval), 4.4 (batch size limit), 4.5 (error handling)
  async getCurrentData(historianIds: number[]): Promise<TimeSeriesDataPoint[]> {
    console.log(`=== PMU Service ${this.systemId.toUpperCase()} getCurrentData called ===`);
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Total IDs requested: ${historianIds.length}`);
    
    if (historianIds.length === 0) {
      return [];
    }
    
    // TIMESTAMP DINÂMICO: Sempre UTC atual - 5 segundos para dados mais recentes
    // Cada requisição usa o timestamp mais atual possível
    // Requirement 3.4: Fetch data every 5 seconds using UTC - 5 seconds timestamp
    const now = new Date();
    const fiveSecondsAgo = new Date(now.getTime() - 5000); // 5 segundos atrás do UTC atual
    
    // Format as MM-DD-YY HH:mm:ss (UTC) - formato correto para o webservice
    // Tempo inicial SEM milissegundos, tempo final COM .001 milissegundos
    const formatDateTimeStart = (date: Date): string => {
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      const day = String(date.getUTCDate()).padStart(2, '0');
      const year = String(date.getUTCFullYear()).slice(-2);
      const hours = String(date.getUTCHours()).padStart(2, '0');
      const minutes = String(date.getUTCMinutes()).padStart(2, '0');
      const seconds = String(date.getUTCSeconds()).padStart(2, '0');
      
      return `${month}-${day}-${year}%20${hours}:${minutes}:${seconds}`;
    };
    
    const formatDateTimeEnd = (date: Date): string => {
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      const day = String(date.getUTCDate()).padStart(2, '0');
      const year = String(date.getUTCFullYear()).slice(-2);
      const hours = String(date.getUTCHours()).padStart(2, '0');
      const minutes = String(date.getUTCMinutes()).padStart(2, '0');
      const seconds = String(date.getUTCSeconds()).padStart(2, '0');
      
      return `${month}-${day}-${year}%20${hours}:${minutes}:${seconds}.001`;
    };
    
    const startTimestamp = formatDateTimeStart(fiveSecondsAgo);
    const endTimestamp = formatDateTimeEnd(fiveSecondsAgo);
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Buscando dados de: ${startTimestamp} até ${endTimestamp} (UTC atual - 5s: ${fiveSecondsAgo.toISOString()})`);
    
    // Batch requests to avoid server overload (max 10 IDs per request)
    // Requirement 4.4: Process up to 10 IDs per batch to avoid server overload
    const BATCH_SIZE = 10;
    const batches: number[][] = [];
    
    for (let i = 0; i < historianIds.length; i += BATCH_SIZE) {
      batches.push(historianIds.slice(i, i + BATCH_SIZE));
    }
    
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Splitting into ${batches.length} batches of max ${BATCH_SIZE} IDs each`);
    
    const allDataPoints: TimeSeriesDataPoint[] = [];
    let hasErrors = false; // Rastrear se houve erros durante o processamento
    
    try {
      // Process batches sequentially with delay to avoid overwhelming the server
      for (let i = 0; i < batches.length; i++) {
        console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Processing batch ${i + 1}/${batches.length}`);
        
        const batch = batches[i];
        const idsString = batch.join(',');
        
        // Recalcular timestamp para cada batch para garantir dados mais recentes
        const batchTime = new Date();
        const batchFiveSecondsAgo = new Date(batchTime.getTime() - 5000);
        const startTs = formatDateTimeStart(batchFiveSecondsAgo);
        const endTs = formatDateTimeEnd(batchFiveSecondsAgo);
        const url = `/api/historian/timeseriesdata/read/historic/${idsString}/${startTs}/${endTs}/json`;
        
        try {
          console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Fetching batch ${i + 1}/${batches.length} (${batch.length} IDs):`, url);
          
          // Usar proxy local para evitar problemas de CORS
          const proxyUrl = `/api/historian/timeseriesdata/read/historic/${idsString}/${startTs}/${endTs}/json`;
          console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Buscando dados de 5s atrás via proxy: ${proxyUrl}`);
          
          // Construir URL completa para evitar erro de URL inválida
          const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
          const fullUrl = new URL(proxyUrl, baseUrl).toString();
          console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Full URL: ${fullUrl}`);
          
          // Adicionar timeout mais generoso para evitar ERR_ABORTED
          // Requirement 4.5: Handle network errors and update connection status
            const controller = new AbortController();
            let isCompleted = false;
            const timeoutId = setTimeout(() => {
              if (!isCompleted) {
                console.log(`⏰ PMU Service ${this.systemId.toUpperCase()} - Timeout para batch ${i + 1} após 30 segundos`);
                controller.abort();
              }
            }, 30000); // 30 segundos timeout
            
            const response = await fetch(fullUrl, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
              },
              mode: 'cors',
              signal: controller.signal
            });
            
            isCompleted = true;
            clearTimeout(timeoutId);

          console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Batch ${i + 1} response status:`, response.status);
          
          if (!response.ok) {
            console.warn(`🔍 PMU Service ${this.systemId.toUpperCase()} - Batch ${i + 1} failed with status ${response.status}`);
            hasErrors = true;
            if (response.status === 500) {
              console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - DETECTADO STATUS 500 - CHAMANDO updateConnectionStatus(false)`);
              this.updateConnectionStatus(false);
            }
            continue; // Skip this batch but continue with others
          }

          const data: TimeSeriesResponse = await response.json();
          const batchDataPoints = data.TimeSeriesDataPoints || [];
          console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Batch ${i + 1} returned ${batchDataPoints.length} data points`);
          
          allDataPoints.push(...batchDataPoints);
          
          // OTIMIZAÇÃO: Reduzir delay entre batches para carregamento mais rápido
          // Delay mínimo apenas para evitar sobrecarga do servidor
          if (i < batches.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 50)); // Reduzido de 100ms para 50ms
          }
          
        } catch (error) {
          console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - ERRO CAPTURADO no batch ${i + 1}:`, error);
          hasErrors = true;
          if (error instanceof Error) {
            if (error.name === 'AbortError') {
              console.log(`⏰ PMU Service ${this.systemId.toUpperCase()} - Batch ${i + 1} foi cancelado por timeout`);
              console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - CHAMANDO updateConnectionStatus(false) por timeout`);
              this.updateConnectionStatus(false);
            } else if (error.message.includes('Failed to fetch')) {
              console.log(`🌐 PMU Service ${this.systemId.toUpperCase()} - Erro de rede no batch ${i + 1}:`, error.message);
              console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - CHAMANDO updateConnectionStatus(false) por erro de rede`);
              this.updateConnectionStatus(false);
            } else {
              console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Erro desconhecido no batch ${i + 1}:`, error);
              console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - CHAMANDO updateConnectionStatus(false) por erro desconhecido`);
              this.updateConnectionStatus(false);
            }
          } else {
            console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Error fetching batch ${i + 1}:`, error);
            console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - CHAMANDO updateConnectionStatus(false) por erro genérico`);
            this.updateConnectionStatus(false);
          }
          // Continue with other batches even if one fails
        }
        
        console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Current total data points: ${allDataPoints.length}`);
      }
      
      console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - getCurrentData completed with ${allDataPoints.length} total data points`);
      
      // Update connection status based on results and errors
      // Requirement 4.5: Update connection status on network errors
      // Só considerar conectado se há dados E não houve erros
      if (allDataPoints.length > 0 && !hasErrors) {
        console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - Conexão OK: dados recebidos sem erros`);
        this.updateConnectionStatus(true);
      } else {
        if (hasErrors) {
          console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - Conexão com problemas: erros detectados durante processamento`);
        } else {
          console.log(`🔌 PMU Service ${this.systemId.toUpperCase()} - Conexão com problemas: nenhum dado recebido`);
        }
        this.updateConnectionStatus(false);
      }
      
      // If no data was retrieved from webservice, return empty array (no mock data)
      if (allDataPoints.length === 0) {
        console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - No data from webservice, returning empty array (no mock data)`);
        return [];
      }
      
      return allDataPoints;
    } catch (error) {
      console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - Error in getCurrentData:`, error);
      this.updateConnectionStatus(false);
      return [];
    }
  }

  // Get all PMU measurements with current data
  // Requirements: 3.5 (process valid data), 4.1, 4.2, 4.3 (data validation)
  async getAllPMUMeasurements(): Promise<PMUMeasurement[]> {
    // Get all IDs (frequency, dfreq, and voltage phase A only)
    const allIds: number[] = [];
    this.pmus.forEach(pmu => {
      if (pmu.frequencyId > 0) allIds.push(pmu.frequencyId);
      if (pmu.dfreqId > 0) allIds.push(pmu.dfreqId);
      // Add voltage IDs ONLY for phase A (magnitude and angle)
      if (pmu.voltageIds.A.modId > 0) allIds.push(pmu.voltageIds.A.modId);
      if (pmu.voltageIds.A.angId > 0) allIds.push(pmu.voltageIds.A.angId);
      // Phases B and C removed to optimize performance - only phase A needed
    });

    // Fetch current data
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Requesting data for IDs:`, allIds);
    const dataPoints = await this.getCurrentData(allIds);
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Received data points: ${dataPoints.length}`);
    if (dataPoints.length > 0) {
      console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Sample data point:`, dataPoints[0]);
    }
    
    // Log all received data points
    dataPoints.forEach((point, index) => {
      console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Data point ${index}:`, {
        HistorianID: point.HistorianID,
        Value: point.Value,
        Quality: point.Quality,
        Time: point.Time
      });
    });
    
    // Map data to PMU measurements
    const measurements: PMUMeasurement[] = [];
    let filteredCount = 0;
    
    // Requirement 4.1, 4.2, 4.3: Validate frequency > 0 AND voltage phase A present
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Applying strict filter: PMUs must have both frequency AND voltage data`);
    
    this.pmus.forEach(pmu => {
      
      const freqData = dataPoints.find(dp => dp.HistorianID === pmu.frequencyId);
      const dfreqData = dataPoints.find(dp => dp.HistorianID === pmu.dfreqId);
      
      // Get voltage data for phase A only
      const voltageAMag = dataPoints.find(dp => dp.HistorianID === pmu.voltageIds.A.modId);
      const voltageAAng = dataPoints.find(dp => dp.HistorianID === pmu.voltageIds.A.angId);
      
      // Log específico para Itaipu
      if (pmu.fullName.includes('Itaipu')) {
        console.log('🎯 PMU Service - PROCESSANDO ITAIPU:');
        console.log('  📊 Dados encontrados:');
        console.log('    Freq (1486):', freqData ? `${freqData.Value}Hz` : '❌ NÃO ENCONTRADO');
        console.log('    DFreq (1487):', dfreqData ? `${dfreqData.Value}` : '❌ NÃO ENCONTRADO');
        console.log('    Volt Mag (1503):', voltageAMag ? `${voltageAMag.Value}kV` : '❌ NÃO ENCONTRADO');
        console.log('    Volt Ang (1504):', voltageAAng ? `${voltageAAng.Value}°` : '❌ NÃO ENCONTRADO');
      }
      
      // Debug: Log voltage data for each PMU
      if (voltageAMag || voltageAAng) {
        console.log(`PMU ${pmu.fullName}:`);
        console.log(`  Magnitude ID ${pmu.voltageIds.A.modId}:`, voltageAMag?.Value);
        console.log(`  Angle ID ${pmu.voltageIds.A.angId}:`, voltageAAng?.Value);
      }
      // Phases B and C removed - only phase A needed for optimization
      
      // Verificar se temos dados válidos de tensão (necessário para gráficos angulares)
      // Requirement 4.2: Validate voltage magnitude and angle for phase A are present
      const hasValidVoltageA = !!(
        voltageAMag &&
        voltageAAng &&
        voltageAMag.Value > 0 &&
        !isNaN(voltageAMag.Value) &&
        !isNaN(voltageAAng.Value)
      );
      
      // Verificar se temos dados válidos de frequência
      // Requirement 4.1: Validate frequency is present and greater than zero
      const hasValidFreqData = !!(
        freqData &&
        freqData.Value > 0 &&
        !isNaN(freqData.Value)
      );
      
      // FILTRO RIGOROSO: PMUs só são aprovadas com dados REAIS do webservice
      // Não criar dados falsos - só aceitar dados válidos recebidos do servidor
      // Requirement 4.3: Reject PMU if no valid frequency OR voltage data
      const hasRealData = hasValidFreqData && hasValidVoltageA;
      
      // Log específico para Itaipu sobre o filtro
      if (pmu.fullName.includes('Itaipu')) {
        console.log('🎯 PMU Service - ITAIPU FILTRO:');
        console.log('  🔍 hasValidFreqData:', hasValidFreqData);
        console.log('  🔍 hasValidVoltageA:', hasValidVoltageA);
        console.log('  🔍 hasRealData (ambos):', hasRealData);
      }
      
      if (hasRealData) {
        const freqInfo = `freq: ${freqData.Value.toFixed(3)}Hz`;
        const voltageInfo = `voltage: ${voltageAMag.Value.toFixed(1)}kV`;
        console.log(`✅ PMU Service ${this.systemId.toUpperCase()} - ${pmu.fullName} - APROVADA (${freqInfo}, ${voltageInfo})`);
        
        // Log específico para Itaipu quando aprovada
        if (pmu.fullName.includes('Itaipu') && this.fps === 60) {
          console.log(`🎉 PMU Service ${this.systemId.toUpperCase()} - ITAIPU APROVADA! Será adicionada ao mapa!`);
        }
        
        // Usar APENAS dados reais do webservice - sem valores padrão
        // Usar o timestamp real dos dados do webservice (UTC -5 segundos)
        const realTimestamp = freqData.Time; // Timestamp real do webservice
        
        const measurement: PMUMeasurement = {
          pmuId: pmu.id,
          pmuName: pmu.fullName,
          frequency: freqData.Value, // APENAS dados reais
          dfreq: dfreqData?.Value || 0.0,
          timestamp: realTimestamp, // Timestamp real do webservice (UTC -5s)
          quality: freqData.Quality,
          lat: pmu.lat,
          lon: pmu.lon,
          station: pmu.station,
          state: pmu.state,
          area: pmu.area,
          voltLevel: pmu.voltLevel,
          status: 'active' // Só PMUs com dados reais são ativas
        };
        
        // Add voltage data only for phase A (phases B and C removed for optimization)
        if (hasValidVoltageA) {
          measurement.voltageA = {
            magnitude: voltageAMag.Value,
            angle: voltageAAng.Value
          };
        }
        
        measurements.push(measurement);
      } else {
        filteredCount++;
        const freqInfo = hasValidFreqData ? `freq: ${freqData.Value.toFixed(3)}Hz` : 'no freq data';
        const voltageInfo = hasValidVoltageA ? `voltage: ${voltageAMag.Value.toFixed(1)}kV` : 'no voltage data';
        console.log(`❌ PMU Service ${this.systemId.toUpperCase()} - ${pmu.fullName} - REJEITADA - dados incompletos (${freqInfo}, ${voltageInfo})`);
        
        // Log específico para Itaipu quando rejeitada
        if (pmu.fullName.includes('Itaipu') && this.fps === 60) {
          console.log(`💥 PMU Service ${this.systemId.toUpperCase()} - ITAIPU REJEITADA! Motivos:`);
          console.log('  - hasValidFreqData:', hasValidFreqData);
          console.log('  - hasValidVoltageA:', hasValidVoltageA);
          if (freqData) console.log('  - freqData.Value:', freqData.Value);
          if (voltageAMag) console.log('  - voltageAMag.Value:', voltageAMag.Value);
          if (voltageAAng) console.log('  - voltageAAng.Value:', voltageAAng.Value);
        }
      }
    });

    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - Resultado do filtro RIGOROSO: ${measurements.length} PMUs aprovadas, ${filteredCount} PMUs rejeitadas`);
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - FILTRO RIGOROSO: Só aceita PMUs com dados REAIS de frequência E tensão`);
    console.log(`🔍 PMU Service ${this.systemId.toUpperCase()} - PMUs aprovadas:`, measurements.map(m => `${m.pmuName} (${m.frequency.toFixed(3)}Hz)`));
    return measurements;
  }

  // Get measurements for a specific region
  async getRegionMeasurements(area: string): Promise<PMUMeasurement[]> {
    const allMeasurements = await this.getAllPMUMeasurements();
    return allMeasurements.filter(m => m.area === area);
  }

  // Get aggregated data by region
  async getRegionAggregatedData() {
    const measurements = await this.getAllPMUMeasurements();
    
    const regions = {
      north: measurements.filter(m => m.area === 'N'),
      northeast: measurements.filter(m => m.area === 'NE'),
      southeast: measurements.filter(m => m.area === 'SE'),
      south: measurements.filter(m => m.area === 'S'),
      centerwest: measurements.filter(m => m.area === 'CO')
    };

    const aggregated = Object.entries(regions).reduce((acc, [regionName, regionMeasurements]) => {
      if (regionMeasurements.length > 0) {
        const avgFreq = regionMeasurements.reduce((sum, m) => sum + m.frequency, 0) / regionMeasurements.length;
        const avgDfreq = regionMeasurements.reduce((sum, m) => sum + Math.abs(m.dfreq), 0) / regionMeasurements.length;
        
        // Determine status based on frequency deviation
        let status: 'normal' | 'warning' | 'critical' = 'normal';
        if (Math.abs(avgFreq - 60) > 0.5) status = 'critical';
        else if (Math.abs(avgFreq - 60) > 0.2) status = 'warning';
        
        acc[regionName] = {
          frequency: parseFloat(avgFreq.toFixed(3)),
          dfreq: parseFloat(avgDfreq.toFixed(6)),
          status,
          pmuCount: regionMeasurements.length
        };
      } else {
        // Default values if no data
        acc[regionName] = {
          frequency: 60.0,
          dfreq: 0.0,
          status: 'normal' as const,
          pmuCount: 0
        };
      }
      return acc;
    }, {} as Record<string, { frequency: number; dfreq: number; status: 'normal' | 'warning' | 'critical'; pmuCount: number }>);

    return aggregated;
  }

  // Mock data functionality removed - only real data from webservice is used

  // Get PMU info by ID
  getPMUInfo(pmuId: string): PMUData | undefined {
    return this.pmus.find(pmu => pmu.id === pmuId);
  }

  // Get all PMUs
  getAllPMUs(): PMUData[] {
    return this.pmus;
  }
}
