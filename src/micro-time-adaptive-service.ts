/**
 * Micro-Time Adaptive Traffic Signal Service
 * Updates every 15 seconds with real-time vehicle counts and wait times
 */

export interface TrafficSignal {
  id: string;
  location: string;
  lat: number;
  lon: number;
  currentPhase: 'green' | 'yellow' | 'red';
  greenTime: number; // seconds
  redTime: number; // seconds
  yellowTime: number; // seconds (fixed at 3-5 seconds)
  vehicleCount: number;
  waitTime: number; // seconds
  congestionLevel: 'low' | 'medium' | 'high' | 'critical';
  lastUpdate: Date;
}

export class MicroTimeAdaptiveService {
  private signals: Map<string, TrafficSignal> = new Map();
  private updateInterval: number = 15000; // 15 seconds
  private intervalId: any = null;
  private minGreenTime: number = 10; // minimum 10 seconds
  private maxGreenTime: number = 90; // maximum 90 seconds
  private yellowTime: number = 4; // fixed 4 seconds
  
  constructor() {
    this.initializeDemoSignals();
    this.startRealTimeUpdates();
  }
  
  /**
   * Initialize demo traffic signals across Bangalore
   */
  private initializeDemoSignals() {
    const demoSignals: TrafficSignal[] = [
      {
        id: 'SIG001',
        location: 'MG Road - Brigade Road Junction',
        lat: 12.9716,
        lon: 77.5946,
        currentPhase: 'green',
        greenTime: 45,
        redTime: 60,
        yellowTime: 4,
        vehicleCount: 35,
        waitTime: 0,
        congestionLevel: 'medium',
        lastUpdate: new Date()
      },
      {
        id: 'SIG002',
        location: 'Whitefield Main Road',
        lat: 12.9698,
        lon: 77.7500,
        currentPhase: 'red',
        greenTime: 30,
        redTime: 75,
        yellowTime: 4,
        vehicleCount: 68,
        waitTime: 42,
        congestionLevel: 'high',
        lastUpdate: new Date()
      },
      {
        id: 'SIG003',
        location: 'Electronic City Phase 1',
        lat: 12.8456,
        lon: 77.6603,
        currentPhase: 'green',
        greenTime: 25,
        redTime: 50,
        yellowTime: 4,
        vehicleCount: 18,
        waitTime: 0,
        congestionLevel: 'low',
        lastUpdate: new Date()
      },
      {
        id: 'SIG004',
        location: 'Silk Board Junction',
        lat: 12.9176,
        lon: 77.6227,
        currentPhase: 'red',
        greenTime: 60,
        redTime: 90,
        yellowTime: 4,
        vehicleCount: 125,
        waitTime: 68,
        congestionLevel: 'critical',
        lastUpdate: new Date()
      },
      {
        id: 'SIG005',
        location: 'Koramangala - Inner Ring Road',
        lat: 12.9352,
        lon: 77.6245,
        currentPhase: 'yellow',
        greenTime: 40,
        redTime: 55,
        yellowTime: 4,
        vehicleCount: 42,
        waitTime: 3,
        congestionLevel: 'medium',
        lastUpdate: new Date()
      },
      {
        id: 'SIG006',
        location: 'Indiranagar 100ft Road',
        lat: 12.9719,
        lon: 77.6412,
        currentPhase: 'green',
        greenTime: 35,
        redTime: 45,
        yellowTime: 4,
        vehicleCount: 28,
        waitTime: 0,
        congestionLevel: 'low',
        lastUpdate: new Date()
      }
    ];
    
    demoSignals.forEach(signal => {
      this.signals.set(signal.id, signal);
    });
  }
  
  /**
   * Start real-time signal updates every 15 seconds
   */
  startRealTimeUpdates() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    
    this.intervalId = setInterval(() => {
      this.updateAllSignals();
    }, this.updateInterval);
    
    console.log('🚦 Micro-time adaptive signals started (15s updates)');
  }
  
  /**
   * Stop real-time updates
   */
  stopRealTimeUpdates() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('🚦 Micro-time adaptive signals stopped');
    }
  }
  
  /**
   * Update all traffic signals based on real-time conditions
   */
  private updateAllSignals() {
    this.signals.forEach((signal, id) => {
      // Simulate vehicle count changes (±5 to 15 vehicles)
      const vehicleChange = Math.floor(Math.random() * 20) - 5;
      signal.vehicleCount = Math.max(0, Math.min(200, signal.vehicleCount + vehicleChange));
      
      // Update congestion level based on vehicle count
      signal.congestionLevel = this.calculateCongestionLevel(signal.vehicleCount);
      
      // Calculate adaptive green time based on vehicle count and congestion
      signal.greenTime = this.calculateAdaptiveGreenTime(signal.vehicleCount, signal.congestionLevel);
      signal.redTime = this.calculateAdaptiveRedTime(signal.vehicleCount, signal.congestionLevel);
      
      // Simulate phase changes
      this.updatePhase(signal);
      
      // Update wait time
      signal.waitTime = this.calculateWaitTime(signal);
      
      signal.lastUpdate = new Date();
      this.signals.set(id, signal);
    });
  }
  
  /**
   * Calculate congestion level based on vehicle count
   */
  private calculateCongestionLevel(vehicleCount: number): 'low' | 'medium' | 'high' | 'critical' {
    if (vehicleCount < 30) return 'low';
    if (vehicleCount < 60) return 'medium';
    if (vehicleCount < 100) return 'high';
    return 'critical';
  }
  
  /**
   * Calculate adaptive green time based on traffic conditions
   */
  private calculateAdaptiveGreenTime(vehicleCount: number, congestionLevel: string): number {
    let baseTime = 30; // base 30 seconds
    
    // Add time based on vehicle count
    const additionalTime = Math.floor(vehicleCount / 3); // +1 second per 3 vehicles
    
    // Congestion multiplier
    let multiplier = 1.0;
    switch (congestionLevel) {
      case 'low': multiplier = 0.7; break;
      case 'medium': multiplier = 1.0; break;
      case 'high': multiplier = 1.3; break;
      case 'critical': multiplier = 1.5; break;
    }
    
    const greenTime = baseTime + (additionalTime * multiplier);
    
    // Clamp between min and max
    return Math.max(this.minGreenTime, Math.min(this.maxGreenTime, Math.floor(greenTime)));
  }
  
  /**
   * Calculate adaptive red time based on traffic conditions
   */
  private calculateAdaptiveRedTime(vehicleCount: number, congestionLevel: string): number {
    // Red time is inversely proportional to green time
    // Higher congestion = longer green for this signal = longer red for others
    const greenTime = this.calculateAdaptiveGreenTime(vehicleCount, congestionLevel);
    return greenTime + this.yellowTime + 10; // add buffer time
  }
  
  /**
   * Update signal phase (green → yellow → red → green)
   */
  private updatePhase(signal: TrafficSignal) {
    const random = Math.random();
    
    // Simulate phase transitions (15% chance per update)
    if (random < 0.15) {
      switch (signal.currentPhase) {
        case 'green':
          signal.currentPhase = 'yellow';
          signal.waitTime = signal.yellowTime;
          break;
        case 'yellow':
          signal.currentPhase = 'red';
          signal.waitTime = signal.redTime;
          break;
        case 'red':
          signal.currentPhase = 'green';
          signal.waitTime = 0;
          signal.vehicleCount = Math.max(0, signal.vehicleCount - 15); // clear some vehicles
          break;
      }
    } else if (signal.currentPhase === 'red' && signal.waitTime > 0) {
      // Countdown wait time
      signal.waitTime = Math.max(0, signal.waitTime - this.updateInterval / 1000);
    }
  }
  
  /**
   * Calculate wait time for vehicles
   */
  private calculateWaitTime(signal: TrafficSignal): number {
    switch (signal.currentPhase) {
      case 'green':
        return 0;
      case 'yellow':
        return signal.yellowTime;
      case 'red':
        // Estimate remaining red time based on congestion
        const baseWait = signal.redTime * 0.6; // 60% of full red cycle
        const randomVariation = Math.random() * 20 - 10; // ±10 seconds
        return Math.max(0, baseWait + randomVariation);
      default:
        return 0;
    }
  }
  
  /**
   * Get all traffic signals
   */
  getAllSignals(): TrafficSignal[] {
    return Array.from(this.signals.values());
  }
  
  /**
   * Get signal by ID
   */
  getSignal(id: string): TrafficSignal | undefined {
    return this.signals.get(id);
  }
  
  /**
   * Get signals near a location
   */
  getNearbySignals(lat: number, lon: number, radiusKm: number = 5): TrafficSignal[] {
    return this.getAllSignals().filter(signal => {
      const distance = this.calculateDistance(lat, lon, signal.lat, signal.lon);
      return distance <= radiusKm;
    });
  }
  
  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  
  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
  
  /**
   * Get average wait time across all signals
   */
  getAverageWaitTime(): number {
    const signals = this.getAllSignals();
    if (signals.length === 0) return 0;
    
    const totalWait = signals.reduce((sum, signal) => sum + signal.waitTime, 0);
    return totalWait / signals.length;
  }
  
  /**
   * Get system efficiency score (0-100)
   */
  getEfficiencyScore(): number {
    const signals = this.getAllSignals();
    if (signals.length === 0) return 100;
    
    let score = 100;
    
    // Penalize for high congestion
    signals.forEach(signal => {
      switch (signal.congestionLevel) {
        case 'low': score -= 0; break;
        case 'medium': score -= 5; break;
        case 'high': score -= 10; break;
        case 'critical': score -= 20; break;
      }
    });
    
    // Penalize for long wait times
    const avgWait = this.getAverageWaitTime();
    score -= Math.floor(avgWait / 5); // -1 point per 5 seconds
    
    return Math.max(0, Math.min(100, score));
  }
  
  /**
   * Cleanup when service is destroyed
   */
  destroy() {
    this.stopRealTimeUpdates();
    this.signals.clear();
  }
}
