/**
 * AI Traffic Anomaly Detection Service
 * Detects unusual traffic patterns using machine learning
 */

interface TrafficSnapshot {
  location: [number, number];
  roadName: string;
  vehicleCount: number;
  avgSpeed: number;
  timestamp: number;
  hour: number;
  dayOfWeek: number;
}

interface AnomalyAlert {
  id: string;
  type: 'sudden_congestion' | 'speed_anomaly' | 'volume_spike' | 'unusual_pattern' | 'potential_incident';
  location: [number, number];
  roadName: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number; // 0-100
  description: string;
  detectedAt: number;
  estimatedCause: string;
  affectedArea: number; // radius in km
  acknowledged: boolean;
}

interface BaselinePattern {
  roadName: string;
  hour: number;
  dayOfWeek: number;
  avgVehicleCount: number;
  avgSpeed: number;
  stdDevVehicleCount: number;
  stdDevSpeed: number;
  sampleCount: number;
}

export class AnomalyDetectionService {
  private snapshots: TrafficSnapshot[] = [];
  private baselines: Map<string, BaselinePattern> = new Map();
  private anomalies: Map<string, AnomalyAlert> = new Map();
  private readonly STORAGE_KEY = 'anomaly_detection_data';
  private readonly MAX_SNAPSHOTS = 5000;
  private readonly LEARNING_PERIOD_DAYS = 7;
  
  // Anomaly detection thresholds
  private readonly THRESHOLDS = {
    speed_deviation: 2.5, // Standard deviations
    volume_deviation: 2.0,
    sudden_congestion: 30, // Vehicle count increase
    speed_drop: 20, // km/h decrease
    confidence_min: 60 // Minimum confidence to report
  };
  
  constructor() {
    this.loadData();
    this.startMonitoring();
  }
  
  /**
   * Record traffic snapshot
   */
  recordSnapshot(
    location: [number, number],
    roadName: string,
    vehicleCount: number,
    avgSpeed: number
  ): void {
    const now = new Date();
    
    const snapshot: TrafficSnapshot = {
      location,
      roadName,
      vehicleCount,
      avgSpeed,
      timestamp: Date.now(),
      hour: now.getHours(),
      dayOfWeek: now.getDay()
    };
    
    this.snapshots.push(snapshot);
    
    // Limit storage
    if (this.snapshots.length > this.MAX_SNAPSHOTS) {
      this.snapshots = this.snapshots.slice(-this.MAX_SNAPSHOTS);
    }
    
    // Update baseline
    this.updateBaseline(roadName, snapshot);
    
    // Detect anomalies
    this.detectAnomalies(snapshot);
    
    this.saveData();
  }
  
  /**
   * Update baseline pattern
   */
  private updateBaseline(roadName: string, snapshot: TrafficSnapshot): void {
    const key = `${roadName}_${snapshot.hour}_${snapshot.dayOfWeek}`;
    let baseline = this.baselines.get(key);
    
    if (!baseline) {
      baseline = {
        roadName,
        hour: snapshot.hour,
        dayOfWeek: snapshot.dayOfWeek,
        avgVehicleCount: snapshot.vehicleCount,
        avgSpeed: snapshot.avgSpeed,
        stdDevVehicleCount: 0,
        stdDevSpeed: 0,
        sampleCount: 1
      };
    } else {
      // Update running average
      const n = baseline.sampleCount;
      const newCount = (baseline.avgVehicleCount * n + snapshot.vehicleCount) / (n + 1);
      const newSpeed = (baseline.avgSpeed * n + snapshot.avgSpeed) / (n + 1);
      
      // Update standard deviation (simplified)
      const countDiff = snapshot.vehicleCount - baseline.avgVehicleCount;
      const speedDiff = snapshot.avgSpeed - baseline.avgSpeed;
      
      baseline.stdDevVehicleCount = Math.sqrt(
        (Math.pow(baseline.stdDevVehicleCount, 2) * n + Math.pow(countDiff, 2)) / (n + 1)
      );
      baseline.stdDevSpeed = Math.sqrt(
        (Math.pow(baseline.stdDevSpeed, 2) * n + Math.pow(speedDiff, 2)) / (n + 1)
      );
      
      baseline.avgVehicleCount = newCount;
      baseline.avgSpeed = newSpeed;
      baseline.sampleCount = n + 1;
    }
    
    this.baselines.set(key, baseline);
  }
  
  /**
   * Detect anomalies in snapshot
   */
  private detectAnomalies(snapshot: TrafficSnapshot): void {
    const key = `${snapshot.roadName}_${snapshot.hour}_${snapshot.dayOfWeek}`;
    const baseline = this.baselines.get(key);
    
    // Need baseline data for comparison
    if (!baseline || baseline.sampleCount < 10) {
      return;
    }
    
    const anomalies: AnomalyAlert[] = [];
    
    // 1. Check for sudden congestion (volume spike)
    const volumeDeviation = (snapshot.vehicleCount - baseline.avgVehicleCount) / 
      (baseline.stdDevVehicleCount || 1);
    
    if (volumeDeviation > this.THRESHOLDS.volume_deviation) {
      const confidence = Math.min(100, volumeDeviation * 25);
      
      if (confidence >= this.THRESHOLDS.confidence_min) {
        anomalies.push({
          id: `anomaly_${Date.now()}_volume`,
          type: 'volume_spike',
          location: snapshot.location,
          roadName: snapshot.roadName,
          severity: volumeDeviation > 3 ? 'critical' : 'high',
          confidence,
          description: `Unusual traffic volume: ${snapshot.vehicleCount} vehicles (expected: ${Math.round(baseline.avgVehicleCount)})`,
          detectedAt: Date.now(),
          estimatedCause: 'Possible accident, event, or road closure',
          affectedArea: 2.0,
          acknowledged: false
        });
      }
    }
    
    // 2. Check for speed anomaly (significant drop)
    const speedDeviation = (baseline.avgSpeed - snapshot.avgSpeed) / 
      (baseline.stdDevSpeed || 1);
    
    if (speedDeviation > this.THRESHOLDS.speed_deviation) {
      const confidence = Math.min(100, speedDeviation * 30);
      
      if (confidence >= this.THRESHOLDS.confidence_min) {
        anomalies.push({
          id: `anomaly_${Date.now()}_speed`,
          type: 'speed_anomaly',
          location: snapshot.location,
          roadName: snapshot.roadName,
          severity: speedDeviation > 4 ? 'critical' : 'high',
          confidence,
          description: `Unusual speed drop: ${Math.round(snapshot.avgSpeed)} km/h (expected: ${Math.round(baseline.avgSpeed)} km/h)`,
          detectedAt: Date.now(),
          estimatedCause: 'Possible congestion, accident, or roadwork',
          affectedArea: 1.5,
          acknowledged: false
        });
      }
    }
    
    // 3. Check for sudden congestion (rapid vehicle buildup)
    const recentSnapshots = this.snapshots
      .filter(s => s.roadName === snapshot.roadName && s.timestamp > Date.now() - 5 * 60 * 1000)
      .sort((a, b) => a.timestamp - b.timestamp);
    
    if (recentSnapshots.length >= 2) {
      const oldest = recentSnapshots[0];
      const increase = snapshot.vehicleCount - oldest.vehicleCount;
      
      if (increase > this.THRESHOLDS.sudden_congestion) {
        const confidence = Math.min(100, (increase / 50) * 100);
        
        if (confidence >= this.THRESHOLDS.confidence_min) {
          anomalies.push({
            id: `anomaly_${Date.now()}_sudden`,
            type: 'sudden_congestion',
            location: snapshot.location,
            roadName: snapshot.roadName,
            severity: increase > 50 ? 'critical' : 'medium',
            confidence,
            description: `Rapid congestion buildup: +${increase} vehicles in 5 minutes`,
            detectedAt: Date.now(),
            estimatedCause: 'Likely traffic incident or signal failure',
            affectedArea: 1.0,
            acknowledged: false
          });
        }
      }
    }
    
    // 4. Check for unusual pattern (traffic on typically quiet road)
    if (baseline.avgVehicleCount < 10 && snapshot.vehicleCount > 50) {
      anomalies.push({
        id: `anomaly_${Date.now()}_pattern`,
        type: 'unusual_pattern',
        location: snapshot.location,
        roadName: snapshot.roadName,
        severity: 'medium',
        confidence: 85,
        description: `Unusual activity on typically quiet road: ${snapshot.vehicleCount} vehicles`,
        detectedAt: Date.now(),
        estimatedCause: 'Possible diversion due to main road closure',
        affectedArea: 1.5,
        acknowledged: false
      });
    }
    
    // 5. Detect potential incident (combined speed drop + volume increase)
    if (speedDeviation > 1.5 && volumeDeviation > 1.5) {
      const confidence = Math.min(100, (speedDeviation + volumeDeviation) * 20);
      
      if (confidence >= this.THRESHOLDS.confidence_min) {
        anomalies.push({
          id: `anomaly_${Date.now()}_incident`,
          type: 'potential_incident',
          location: snapshot.location,
          roadName: snapshot.roadName,
          severity: 'critical',
          confidence,
          description: `High probability of traffic incident: Low speed (${Math.round(snapshot.avgSpeed)} km/h) + High volume (${snapshot.vehicleCount} vehicles)`,
          detectedAt: Date.now(),
          estimatedCause: 'Likely accident or emergency situation',
          affectedArea: 2.5,
          acknowledged: false
        });
      }
    }
    
    // Store detected anomalies
    anomalies.forEach(anomaly => {
      this.anomalies.set(anomaly.id, anomaly);
    });
  }
  
  /**
   * Get active anomalies
   */
  getActiveAnomalies(): AnomalyAlert[] {
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    
    return Array.from(this.anomalies.values())
      .filter(a => a.detectedAt > hourAgo && !a.acknowledged)
      .sort((a, b) => {
        // Sort by severity first, then confidence
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        const severityDiff = severityOrder[b.severity] - severityOrder[a.severity];
        
        if (severityDiff !== 0) return severityDiff;
        return b.confidence - a.confidence;
      });
  }
  
  /**
   * Get anomalies near location
   */
  getAnomaliesNearLocation(location: [number, number], radiusKm: number = 5): AnomalyAlert[] {
    return this.getActiveAnomalies().filter(anomaly => {
      const distance = this.calculateDistance(location, anomaly.location);
      return distance <= radiusKm;
    });
  }
  
  /**
   * Calculate distance between two points (Haversine formula)
   */
  private calculateDistance(point1: [number, number], point2: [number, number]): number {
    const [lat1, lon1] = point1;
    const [lat2, lon2] = point2;
    
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  
  /**
   * Acknowledge anomaly
   */
  acknowledgeAnomaly(anomalyId: string): void {
    const anomaly = this.anomalies.get(anomalyId);
    if (anomaly) {
      anomaly.acknowledged = true;
      this.anomalies.set(anomalyId, anomaly);
      this.saveData();
    }
  }
  
  /**
   * Get baseline for road at specific time
   */
  getBaseline(roadName: string, hour: number, dayOfWeek: number): BaselinePattern | null {
    const key = `${roadName}_${hour}_${dayOfWeek}`;
    return this.baselines.get(key) || null;
  }
  
  /**
   * Predict if anomaly will occur
   */
  predictAnomaly(roadName: string): {
    likelihood: number; // 0-100
    type: string;
    reason: string;
  } | null {
    // Get recent history for this road
    const recentSnapshots = this.snapshots
      .filter(s => s.roadName === roadName && s.timestamp > Date.now() - 30 * 60 * 1000)
      .sort((a, b) => a.timestamp - b.timestamp);
    
    if (recentSnapshots.length < 3) {
      return null;
    }
    
    // Calculate trend
    const vehicleTrend = recentSnapshots[recentSnapshots.length - 1].vehicleCount - 
      recentSnapshots[0].vehicleCount;
    const speedTrend = recentSnapshots[0].avgSpeed - 
      recentSnapshots[recentSnapshots.length - 1].avgSpeed;
    
    // Check if trends indicate upcoming anomaly
    if (vehicleTrend > 20 && speedTrend > 10) {
      return {
        likelihood: Math.min(100, vehicleTrend + speedTrend),
        type: 'congestion_buildup',
        reason: `Traffic volume increasing by ${vehicleTrend} vehicles while speed dropping by ${Math.round(speedTrend)} km/h`
      };
    }
    
    return null;
  }
  
  /**
   * Load data from storage
   */
  private loadData(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.snapshots = data.snapshots || [];
        
        if (data.baselines) {
          Object.entries(data.baselines).forEach(([key, baseline]: [string, any]) => {
            this.baselines.set(key, baseline as BaselinePattern);
          });
        }
        
        if (data.anomalies) {
          Object.entries(data.anomalies).forEach(([id, anomaly]: [string, any]) => {
            this.anomalies.set(id, anomaly as AnomalyAlert);
          });
        }
      }
    } catch (error) {
      console.error('Error loading anomaly detection data:', error);
    }
  }
  
  /**
   * Save data to storage
   */
  private saveData(): void {
    try {
      const baselinesObj: any = {};
      this.baselines.forEach((baseline, key) => {
        baselinesObj[key] = baseline;
      });
      
      const anomaliesObj: any = {};
      this.anomalies.forEach((anomaly, id) => {
        anomaliesObj[id] = anomaly;
      });
      
      const data = {
        snapshots: this.snapshots.slice(-this.MAX_SNAPSHOTS),
        baselines: baselinesObj,
        anomalies: anomaliesObj
      };
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving anomaly detection data:', error);
    }
  }
  
  /**
   * Start monitoring
   */
  private startMonitoring(): void {
    // Clean up old anomalies every hour
    setInterval(() => {
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      
      this.anomalies.forEach((anomaly, id) => {
        if (anomaly.detectedAt < dayAgo) {
          this.anomalies.delete(id);
        }
      });
      
      this.saveData();
    }, 60 * 60 * 1000);
  }
  
  /**
   * Get statistics
   */
  getStatistics(): {
    totalSnapshots: number;
    totalBaselines: number;
    activeAnomalies: number;
    criticalAnomalies: number;
    avgConfidence: number;
    mostCommonType: string;
  } {
    const activeAnomalies = this.getActiveAnomalies();
    const criticalAnomalies = activeAnomalies.filter(a => a.severity === 'critical');
    
    const avgConfidence = activeAnomalies.length > 0
      ? activeAnomalies.reduce((sum, a) => sum + a.confidence, 0) / activeAnomalies.length
      : 0;
    
    // Count anomaly types
    const typeCounts: Record<string, number> = {};
    activeAnomalies.forEach(a => {
      typeCounts[a.type] = (typeCounts[a.type] || 0) + 1;
    });
    
    const mostCommonType = Object.keys(typeCounts).reduce((a, b) => 
      typeCounts[a] > typeCounts[b] ? a : b, 'none'
    );
    
    return {
      totalSnapshots: this.snapshots.length,
      totalBaselines: this.baselines.size,
      activeAnomalies: activeAnomalies.length,
      criticalAnomalies: criticalAnomalies.length,
      avgConfidence: Math.round(avgConfidence),
      mostCommonType
    };
  }
}
