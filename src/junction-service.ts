/**
 * Traffic Junction Intelligence Service
 * Displays traffic lights, vehicle count, wait times, and live countdown timers
 */

export interface TrafficJunction {
  id: string;
  name: string;
  location: {
    lat: number;
    lon: number;
  };
  signals: TrafficSignal[];
  vehicleCount: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  avgWaitTime: number; // seconds
  currentPhase: SignalPhase;
  phaseTimeRemaining: number; // seconds
  congestionLevel: 'low' | 'moderate' | 'high' | 'critical';
  lastUpdated: Date;
}

export interface TrafficSignal {
  direction: 'north' | 'south' | 'east' | 'west';
  state: 'red' | 'yellow' | 'green';
  timeRemaining: number; // seconds
  laneCount: number;
  turnSignals: {
    left: 'red' | 'yellow' | 'green';
    straight: 'red' | 'yellow' | 'green';
    right: 'red' | 'yellow' | 'green';
  };
}

export interface SignalPhase {
  name: string; // e.g., "North-South Green", "East-West Green"
  duration: number; // seconds
  elapsed: number; // seconds
  nextPhase: string;
}

export class TrafficJunctionService {
  private junctions: Map<string, TrafficJunction> = new Map();
  private simulationIntervals: Map<string, number> = new Map();
  
  constructor() {
    this.initializeSampleJunctions();
    this.startSimulation();
  }
  
  /**
   * Initialize sample junctions (in production, fetch from backend/API)
   */
  private initializeSampleJunctions(): void {
    // Sample junctions for major Indian cities
    const sampleJunctions: TrafficJunction[] = [
      {
        id: 'junction_1',
        name: 'MG Road - Brigade Road Junction',
        location: { lat: 12.9716, lon: 77.5946 }, // Bangalore
        signals: this.createSignalSet('north', 60),
        vehicleCount: { north: 45, south: 38, east: 52, west: 41 },
        avgWaitTime: 75,
        currentPhase: {
          name: 'North-South Green',
          duration: 60,
          elapsed: 15,
          nextPhase: 'East-West Green'
        },
        phaseTimeRemaining: 45,
        congestionLevel: 'moderate',
        lastUpdated: new Date()
      },
      {
        id: 'junction_2',
        name: 'Silk Board Junction',
        location: { lat: 12.9165, lon: 77.6226 }, // Bangalore
        signals: this.createSignalSet('east', 90),
        vehicleCount: { north: 78, south: 85, east: 92, west: 88 },
        avgWaitTime: 120,
        currentPhase: {
          name: 'East-West Green',
          duration: 90,
          elapsed: 30,
          nextPhase: 'North-South Green'
        },
        phaseTimeRemaining: 60,
        congestionLevel: 'critical',
        lastUpdated: new Date()
      },
      {
        id: 'junction_3',
        name: 'Connaught Place Junction',
        location: { lat: 28.6315, lon: 77.2167 }, // Delhi
        signals: this.createSignalSet('south', 50),
        vehicleCount: { north: 32, south: 29, east: 35, west: 31 },
        avgWaitTime: 55,
        currentPhase: {
          name: 'All Red (Pedestrian)',
          duration: 10,
          elapsed: 3,
          nextPhase: 'North-South Green'
        },
        phaseTimeRemaining: 7,
        congestionLevel: 'low',
        lastUpdated: new Date()
      }
    ];
    
    sampleJunctions.forEach(junction => {
      this.junctions.set(junction.id, junction);
    });
  }
  
  /**
   * Create signal set based on current green direction
   */
  private createSignalSet(greenDirection: 'north' | 'south' | 'east' | 'west', timeRemaining: number): TrafficSignal[] {
    const directions: Array<'north' | 'south' | 'east' | 'west'> = ['north', 'south', 'east', 'west'];
    
    return directions.map(dir => {
      let state: 'red' | 'yellow' | 'green' = 'red';
      
      // North-South paired, East-West paired
      if ((dir === greenDirection) || 
          (greenDirection === 'north' && dir === 'south') ||
          (greenDirection === 'south' && dir === 'north') ||
          (greenDirection === 'east' && dir === 'west') ||
          (greenDirection === 'west' && dir === 'east')) {
        state = timeRemaining > 5 ? 'green' : 'yellow';
      }
      
      return {
        direction: dir,
        state,
        timeRemaining: state === 'green' || state === 'yellow' ? timeRemaining : 0,
        laneCount: 3,
        turnSignals: {
          left: state === 'green' ? 'green' : 'red',
          straight: state,
          right: 'green' // Right turn usually allowed
        }
      };
    });
  }
  
  /**
   * Start real-time simulation
   */
  private startSimulation(): void {
    this.junctions.forEach((junction, id) => {
      const interval = setInterval(() => {
        this.updateJunction(id);
      }, 1000); // Update every second
      
      this.simulationIntervals.set(id, interval);
    });
  }
  
  /**
   * Update junction state (simulate real-time changes)
   */
  private updateJunction(junctionId: string): void {
    const junction = this.junctions.get(junctionId);
    if (!junction) return;
    
    // Decrease time remaining
    junction.phaseTimeRemaining--;
    junction.currentPhase.elapsed++;
    
    // Update vehicle count (random fluctuation)
    const directions: Array<keyof typeof junction.vehicleCount> = ['north', 'south', 'east', 'west'];
    directions.forEach(dir => {
      const change = Math.floor(Math.random() * 10) - 5; // -5 to +5
      junction.vehicleCount[dir] = Math.max(0, Math.min(100, junction.vehicleCount[dir] + change));
    });
    
    // Change phase when time runs out
    if (junction.phaseTimeRemaining <= 0) {
      this.changeSignalPhase(junction);
    }
    
    // Update signal states
    const currentGreen = this.getCurrentGreenDirection(junction);
    junction.signals = this.createSignalSet(currentGreen, junction.phaseTimeRemaining);
    
    // Update congestion level
    junction.congestionLevel = this.calculateCongestionLevel(junction);
    
    // Update average wait time based on congestion
    junction.avgWaitTime = this.calculateAvgWaitTime(junction);
    
    junction.lastUpdated = new Date();
  }
  
  /**
   * Change to next signal phase
   */
  private changeSignalPhase(junction: TrafficJunction): void {
    const phases = [
      { name: 'North-South Green', duration: 60, next: 'East-West Green', direction: 'north' as const },
      { name: 'East-West Green', duration: 60, next: 'North-South Green', direction: 'east' as const },
    ];
    
    // Add all-red phase for pedestrians at busy junctions
    if (junction.congestionLevel === 'critical' || junction.congestionLevel === 'high') {
      phases.push({ 
        name: 'All Red (Pedestrian)', 
        duration: 10, 
        next: 'North-South Green',
        direction: 'north' as const 
      });
    }
    
    const currentIndex = phases.findIndex(p => p.name === junction.currentPhase.name);
    const nextIndex = (currentIndex + 1) % phases.length;
    const nextPhase = phases[nextIndex];
    
    junction.currentPhase = {
      name: nextPhase.name,
      duration: nextPhase.duration,
      elapsed: 0,
      nextPhase: nextPhase.next
    };
    
    junction.phaseTimeRemaining = nextPhase.duration;
  }
  
  /**
   * Get current green direction from phase name
   */
  private getCurrentGreenDirection(junction: TrafficJunction): 'north' | 'south' | 'east' | 'west' {
    if (junction.currentPhase.name.includes('North-South')) return 'north';
    if (junction.currentPhase.name.includes('East-West')) return 'east';
    return 'north'; // Default
  }
  
  /**
   * Calculate congestion level based on vehicle count
   */
  private calculateCongestionLevel(junction: TrafficJunction): TrafficJunction['congestionLevel'] {
    const totalVehicles = 
      junction.vehicleCount.north +
      junction.vehicleCount.south +
      junction.vehicleCount.east +
      junction.vehicleCount.west;
    
    const avgVehicles = totalVehicles / 4;
    
    if (avgVehicles >= 75) return 'critical';
    if (avgVehicles >= 50) return 'high';
    if (avgVehicles >= 25) return 'moderate';
    return 'low';
  }
  
  /**
   * Calculate average wait time
   */
  private calculateAvgWaitTime(junction: TrafficJunction): number {
    const baseWait = 45; // seconds
    const congestionMultiplier = {
      low: 1.0,
      moderate: 1.5,
      high: 2.0,
      critical: 2.5
    };
    
    return Math.round(baseWait * congestionMultiplier[junction.congestionLevel]);
  }
  
  /**
   * Get junction by ID
   */
  getJunction(id: string): TrafficJunction | undefined {
    return this.junctions.get(id);
  }
  
  /**
   * Get all junctions in an area
   */
  getJunctionsInBounds(bounds: { north: number; south: number; east: number; west: number }): TrafficJunction[] {
    return Array.from(this.junctions.values()).filter(junction => {
      return junction.location.lat <= bounds.north &&
             junction.location.lat >= bounds.south &&
             junction.location.lon <= bounds.east &&
             junction.location.lon >= bounds.west;
    });
  }
  
  /**
   * Get congestion color for UI
   */
  getCongestionColor(level: TrafficJunction['congestionLevel']): string {
    const colors = {
      low: '#4CAF50',      // Green
      moderate: '#FFC107', // Yellow
      high: '#FF9800',     // Orange
      critical: '#F44336'  // Red
    };
    return colors[level];
  }
  
  /**
   * Get signal color
   */
  getSignalColor(state: 'red' | 'yellow' | 'green'): string {
    const colors = {
      red: '#F44336',
      yellow: '#FFEB3B',
      green: '#4CAF50'
    };
    return colors[state];
  }
  
  /**
   * Format time remaining for display
   */
  formatTimeRemaining(seconds: number): string {
    if (seconds >= 60) {
      const minutes = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
    return `${seconds}s`;
  }
  
  /**
   * Stop simulation (cleanup)
   */
  stopSimulation(): void {
    this.simulationIntervals.forEach(interval => clearInterval(interval));
    this.simulationIntervals.clear();
  }
  
  /**
   * Add custom junction
   */
  addJunction(junction: TrafficJunction): void {
    this.junctions.set(junction.id, junction);
    
    // Start simulation for this junction
    const interval = setInterval(() => {
      this.updateJunction(junction.id);
    }, 1000);
    
    this.simulationIntervals.set(junction.id, interval);
  }
}
