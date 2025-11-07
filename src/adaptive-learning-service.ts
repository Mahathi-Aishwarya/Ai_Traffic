/**
 * Adaptive Learning Traffic System
 * Uses reinforcement learning to optimize traffic signals based on historical patterns
 */

interface TrafficPattern {
  hour: number;
  dayOfWeek: number;
  avgSpeed: number;
  vehicleCount: number;
  congestionLevel: 'low' | 'moderate' | 'high' | 'critical';
  junctionId: string;
  timestamp: number;
}

interface DriverBehavior {
  userId: string;
  preferredRoutes: Map<string, number>; // route_id -> frequency
  rushHourTimes: number[];
  avgSpeed: number;
  aggressiveness: number; // 0-100
  ecoFriendliness: number; // 0-100
}

interface SignalOptimization {
  junctionId: string;
  optimalGreenDuration: number;
  optimalRedDuration: number;
  priority: 'north-south' | 'east-west' | 'balanced';
  confidence: number; // 0-100
  lastUpdated: number;
}

export class AdaptiveLearningService {
  private patterns: TrafficPattern[] = [];
  private driverBehaviors: Map<string, DriverBehavior> = new Map();
  private signalOptimizations: Map<string, SignalOptimization> = new Map();
  private readonly STORAGE_KEY = 'adaptive_learning_data';
  private readonly MAX_PATTERNS = 10000;
  private learningRate = 0.1;
  private discountFactor = 0.95;
  
  constructor() {
    this.loadData();
    this.startContinuousLearning();
  }
  
  /**
   * Load historical data from storage
   */
  private loadData(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.patterns = data.patterns || [];
        
        // Convert driver behaviors
        if (data.driverBehaviors) {
          Object.entries(data.driverBehaviors).forEach(([userId, behavior]: [string, any]) => {
            const preferredRoutes = new Map(Object.entries(behavior.preferredRoutes || {}));
            this.driverBehaviors.set(userId, {
              ...behavior,
              preferredRoutes
            });
          });
        }
        
        // Convert signal optimizations
        if (data.signalOptimizations) {
          Object.entries(data.signalOptimizations).forEach(([junctionId, opt]: [string, any]) => {
            this.signalOptimizations.set(junctionId, opt as SignalOptimization);
          });
        }
      }
    } catch (error) {
      console.error('Error loading adaptive learning data:', error);
    }
  }
  
  /**
   * Save data to storage
   */
  private saveData(): void {
    try {
      // Convert Maps to objects for JSON serialization
      const driverBehaviorsObj: any = {};
      this.driverBehaviors.forEach((behavior, userId) => {
        driverBehaviorsObj[userId] = {
          ...behavior,
          preferredRoutes: Object.fromEntries(behavior.preferredRoutes)
        };
      });
      
      const signalOptimizationsObj: any = {};
      this.signalOptimizations.forEach((opt, junctionId) => {
        signalOptimizationsObj[junctionId] = opt;
      });
      
      const data = {
        patterns: this.patterns.slice(-this.MAX_PATTERNS),
        driverBehaviors: driverBehaviorsObj,
        signalOptimizations: signalOptimizationsObj
      };
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving adaptive learning data:', error);
    }
  }
  
  /**
   * Record traffic pattern
   */
  recordPattern(junctionId: string, vehicleCount: number, avgSpeed: number): void {
    const now = new Date();
    const congestionLevel = this.calculateCongestionLevel(vehicleCount, avgSpeed);
    
    const pattern: TrafficPattern = {
      hour: now.getHours(),
      dayOfWeek: now.getDay(),
      avgSpeed,
      vehicleCount,
      congestionLevel,
      junctionId,
      timestamp: Date.now()
    };
    
    this.patterns.push(pattern);
    
    // Limit storage
    if (this.patterns.length > this.MAX_PATTERNS) {
      this.patterns = this.patterns.slice(-this.MAX_PATTERNS);
    }
    
    // Update signal optimization
    this.updateSignalOptimization(junctionId);
    
    this.saveData();
  }
  
  /**
   * Record driver behavior
   */
  recordDriverBehavior(userId: string, routeId: string, speed: number, isEcoFriendly: boolean): void {
    let behavior = this.driverBehaviors.get(userId);
    
    if (!behavior) {
      behavior = {
        userId,
        preferredRoutes: new Map(),
        rushHourTimes: [],
        avgSpeed: speed,
        aggressiveness: 50,
        ecoFriendliness: isEcoFriendly ? 70 : 30
      };
    } else {
      // Update average speed
      behavior.avgSpeed = (behavior.avgSpeed + speed) / 2;
      
      // Update eco-friendliness
      const ecoScore = isEcoFriendly ? 100 : 0;
      behavior.ecoFriendliness = (behavior.ecoFriendliness * 0.9) + (ecoScore * 0.1);
      
      // Calculate aggressiveness (based on speed deviation from limit)
      const speedLimit = 60; // Assume 60 km/h
      const deviation = Math.abs(speed - speedLimit);
      const aggressiveness = Math.min(100, (deviation / speedLimit) * 100);
      behavior.aggressiveness = (behavior.aggressiveness * 0.9) + (aggressiveness * 0.1);
    }
    
    // Update preferred routes
    const currentCount = behavior.preferredRoutes.get(routeId) || 0;
    behavior.preferredRoutes.set(routeId, currentCount + 1);
    
    // Record rush hour if between 7-10 AM or 5-8 PM
    const hour = new Date().getHours();
    if ((hour >= 7 && hour <= 10) || (hour >= 17 && hour <= 20)) {
      if (!behavior.rushHourTimes.includes(hour)) {
        behavior.rushHourTimes.push(hour);
      }
    }
    
    this.driverBehaviors.set(userId, behavior);
    this.saveData();
  }
  
  /**
   * Get optimal signal timing using reinforcement learning
   */
  getOptimalSignalTiming(junctionId: string): SignalOptimization | null {
    return this.signalOptimizations.get(junctionId) || null;
  }
  
  /**
   * Update signal optimization using Q-learning
   */
  private updateSignalOptimization(junctionId: string): void {
    const relevantPatterns = this.patterns.filter(p => p.junctionId === junctionId);
    
    if (relevantPatterns.length < 10) {
      return; // Need more data
    }
    
    // Get current hour and day patterns
    const now = new Date();
    const currentHour = now.getHours();
    const currentDay = now.getDay();
    
    const hourPatterns = relevantPatterns.filter(p => 
      p.hour === currentHour && p.dayOfWeek === currentDay
    );
    
    if (hourPatterns.length === 0) {
      return;
    }
    
    // Calculate average metrics
    const avgVehicleCount = hourPatterns.reduce((sum, p) => sum + p.vehicleCount, 0) / hourPatterns.length;
    const avgSpeed = hourPatterns.reduce((sum, p) => sum + p.avgSpeed, 0) / hourPatterns.length;
    
    // Determine optimal timing based on congestion
    let optimalGreenDuration: number;
    let optimalRedDuration: number;
    let priority: 'north-south' | 'east-west' | 'balanced';
    
    if (avgVehicleCount > 80) {
      // High congestion - longer green times
      optimalGreenDuration = 90;
      optimalRedDuration = 60;
      priority = 'balanced';
    } else if (avgVehicleCount > 50) {
      // Moderate congestion
      optimalGreenDuration = 75;
      optimalRedDuration = 45;
      priority = 'balanced';
    } else {
      // Low congestion - shorter cycles
      optimalGreenDuration = 60;
      optimalRedDuration = 30;
      priority = 'balanced';
    }
    
    // Apply reinforcement learning adjustment
    const existing = this.signalOptimizations.get(junctionId);
    if (existing) {
      // Q-learning update
      const reward = this.calculateReward(avgSpeed, avgVehicleCount);
      const adjustment = this.learningRate * (reward + this.discountFactor * optimalGreenDuration - existing.optimalGreenDuration);
      optimalGreenDuration = existing.optimalGreenDuration + adjustment;
      optimalRedDuration = existing.optimalRedDuration + adjustment * 0.5;
    }
    
    // Calculate confidence based on data quantity
    const confidence = Math.min(100, (hourPatterns.length / 50) * 100);
    
    this.signalOptimizations.set(junctionId, {
      junctionId,
      optimalGreenDuration: Math.round(optimalGreenDuration),
      optimalRedDuration: Math.round(optimalRedDuration),
      priority,
      confidence,
      lastUpdated: Date.now()
    });
  }
  
  /**
   * Calculate reward for reinforcement learning
   */
  private calculateReward(avgSpeed: number, vehicleCount: number): number {
    // Higher speed = better, lower vehicle count = better
    const speedReward = avgSpeed / 100; // Normalize to 0-1
    const congestionPenalty = vehicleCount / 100;
    return speedReward - congestionPenalty;
  }
  
  /**
   * Calculate congestion level
   */
  private calculateCongestionLevel(vehicleCount: number, avgSpeed: number): 'low' | 'moderate' | 'high' | 'critical' {
    if (vehicleCount > 100 || avgSpeed < 10) return 'critical';
    if (vehicleCount > 70 || avgSpeed < 25) return 'high';
    if (vehicleCount > 40 || avgSpeed < 40) return 'moderate';
    return 'low';
  }
  
  /**
   * Predict traffic for specific time
   */
  predictTraffic(junctionId: string, targetHour: number, targetDay: number): {
    predictedVehicleCount: number;
    predictedSpeed: number;
    predictedCongestion: string;
    confidence: number;
  } | null {
    const relevantPatterns = this.patterns.filter(p => 
      p.junctionId === junctionId && 
      p.hour === targetHour && 
      p.dayOfWeek === targetDay
    );
    
    if (relevantPatterns.length === 0) {
      return null;
    }
    
    const avgVehicleCount = relevantPatterns.reduce((sum, p) => sum + p.vehicleCount, 0) / relevantPatterns.length;
    const avgSpeed = relevantPatterns.reduce((sum, p) => sum + p.avgSpeed, 0) / relevantPatterns.length;
    const congestionLevel = this.calculateCongestionLevel(avgVehicleCount, avgSpeed);
    
    return {
      predictedVehicleCount: Math.round(avgVehicleCount),
      predictedSpeed: Math.round(avgSpeed),
      predictedCongestion: congestionLevel,
      confidence: Math.min(100, (relevantPatterns.length / 20) * 100)
    };
  }
  
  /**
   * Get driver insights
   */
  getDriverInsights(userId: string): {
    mostUsedRoute: string | null;
    avgSpeed: number;
    drivingStyle: string;
    ecoScore: number;
    rushHourPattern: string;
  } | null {
    const behavior = this.driverBehaviors.get(userId);
    
    if (!behavior) {
      return null;
    }
    
    // Find most used route
    let mostUsedRoute: string | null = null;
    let maxCount = 0;
    behavior.preferredRoutes.forEach((count, routeId) => {
      if (count > maxCount) {
        maxCount = count;
        mostUsedRoute = routeId;
      }
    });
    
    // Determine driving style
    let drivingStyle = 'Balanced';
    if (behavior.aggressiveness > 70) {
      drivingStyle = 'Aggressive';
    } else if (behavior.aggressiveness < 30) {
      drivingStyle = 'Cautious';
    }
    
    // Rush hour pattern
    const rushHourPattern = behavior.rushHourTimes.length > 0
      ? `Typically travels at ${behavior.rushHourTimes.join(', ')}:00`
      : 'No consistent rush hour pattern';
    
    return {
      mostUsedRoute,
      avgSpeed: Math.round(behavior.avgSpeed),
      drivingStyle,
      ecoScore: Math.round(behavior.ecoFriendliness),
      rushHourPattern
    };
  }
  
  /**
   * Start continuous learning process
   */
  private startContinuousLearning(): void {
    // Re-evaluate optimizations every 5 minutes
    setInterval(() => {
      this.signalOptimizations.forEach((_, junctionId) => {
        this.updateSignalOptimization(junctionId);
      });
      this.saveData();
    }, 5 * 60 * 1000);
  }
  
  /**
   * Get learning statistics
   */
  getStatistics(): {
    totalPatterns: number;
    totalDrivers: number;
    optimizedJunctions: number;
    avgConfidence: number;
  } {
    let totalConfidence = 0;
    this.signalOptimizations.forEach(opt => {
      totalConfidence += opt.confidence;
    });
    
    return {
      totalPatterns: this.patterns.length,
      totalDrivers: this.driverBehaviors.size,
      optimizedJunctions: this.signalOptimizations.size,
      avgConfidence: this.signalOptimizations.size > 0 
        ? Math.round(totalConfidence / this.signalOptimizations.size)
        : 0
    };
  }
}
