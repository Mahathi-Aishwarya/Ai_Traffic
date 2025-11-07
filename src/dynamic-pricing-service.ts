/**
 * Dynamic Congestion Pricing Service
 * Implements congestion-based tolling with UPI/FASTag integration
 */

interface PricingZone {
  id: string;
  name: string;
  polygon: [number, number][];
  basePrice: number; // in INR
  multiplier: number; // congestion multiplier (1.0 - 5.0)
  currentPrice: number;
  congestionLevel: 'low' | 'moderate' | 'high' | 'critical';
  isActive: boolean;
  activeHours: { start: number; end: number }[];
}

interface PricingHistory {
  zoneId: string;
  timestamp: number;
  price: number;
  congestionLevel: string;
  vehicleCount: number;
}

interface PaymentTransaction {
  id: string;
  userId: string;
  zoneId: string;
  amount: number;
  paymentMethod: 'UPI' | 'FASTag' | 'Card';
  timestamp: number;
  status: 'pending' | 'completed' | 'failed';
}

export class DynamicPricingService {
  private zones: Map<string, PricingZone> = new Map();
  private history: PricingHistory[] = [];
  private transactions: Map<string, PaymentTransaction> = new Map();
  private readonly STORAGE_KEY = 'dynamic_pricing_data';
  private readonly MAX_HISTORY = 5000;
  
  // Congestion thresholds
  private readonly CONGESTION_THRESHOLDS = {
    low: 40,
    moderate: 70,
    high: 100,
    critical: 150
  };
  
  // Pricing multipliers by congestion level
  private readonly MULTIPLIERS = {
    low: 1.0,
    moderate: 1.5,
    high: 2.5,
    critical: 4.0
  };
  
  constructor() {
    this.initializeDefaultZones();
    this.loadData();
    this.startPriceUpdates();
  }
  
  /**
   * Initialize default pricing zones for major Indian cities
   */
  private initializeDefaultZones(): void {
    // Bangalore - MG Road zone
    this.createZone('blr_mg_road', 'MG Road Zone, Bangalore', [
      [12.9756, 77.6067],
      [12.9716, 77.6067],
      [12.9716, 77.6137],
      [12.9756, 77.6137]
    ], 50, [{ start: 7, end: 22 }]);
    
    // Bangalore - Electronic City zone
    this.createZone('blr_ecity', 'Electronic City Zone, Bangalore', [
      [12.8440, 77.6560],
      [12.8400, 77.6560],
      [12.8400, 77.6700],
      [12.8440, 77.6700]
    ], 40, [{ start: 7, end: 22 }]);
    
    // Delhi - Connaught Place zone
    this.createZone('del_cp', 'Connaught Place Zone, Delhi', [
      [28.6340, 77.2190],
      [28.6280, 77.2190],
      [28.6280, 77.2260],
      [28.6340, 77.2260]
    ], 60, [{ start: 6, end: 23 }]);
    
    // Mumbai - BKC zone
    this.createZone('mum_bkc', 'BKC Zone, Mumbai', [
      [19.0700, 72.8690],
      [19.0620, 72.8690],
      [19.0620, 72.8780],
      [19.0700, 72.8780]
    ], 70, [{ start: 7, end: 22 }]);
  }
  
  /**
   * Create a new pricing zone
   */
  createZone(
    id: string,
    name: string,
    polygon: [number, number][],
    basePrice: number,
    activeHours: { start: number; end: number }[]
  ): void {
    const zone: PricingZone = {
      id,
      name,
      polygon,
      basePrice,
      multiplier: 1.0,
      currentPrice: basePrice,
      congestionLevel: 'low',
      isActive: this.isInActiveHours(activeHours),
      activeHours
    };
    
    this.zones.set(id, zone);
    this.saveData();
  }
  
  /**
   * Check if current time is in active hours
   */
  private isInActiveHours(activeHours: { start: number; end: number }[]): boolean {
    const currentHour = new Date().getHours();
    return activeHours.some(range => 
      currentHour >= range.start && currentHour < range.end
    );
  }
  
  /**
   * Update zone pricing based on congestion
   */
  updateZonePricing(zoneId: string, vehicleCount: number): void {
    const zone = this.zones.get(zoneId);
    if (!zone) return;
    
    // Update active status
    zone.isActive = this.isInActiveHours(zone.activeHours);
    
    if (!zone.isActive) {
      zone.currentPrice = 0;
      this.zones.set(zoneId, zone);
      return;
    }
    
    // Determine congestion level
    let congestionLevel: 'low' | 'moderate' | 'high' | 'critical';
    if (vehicleCount >= this.CONGESTION_THRESHOLDS.critical) {
      congestionLevel = 'critical';
    } else if (vehicleCount >= this.CONGESTION_THRESHOLDS.high) {
      congestionLevel = 'high';
    } else if (vehicleCount >= this.CONGESTION_THRESHOLDS.moderate) {
      congestionLevel = 'moderate';
    } else {
      congestionLevel = 'low';
    }
    
    // Calculate multiplier
    const multiplier = this.MULTIPLIERS[congestionLevel];
    
    // Calculate current price
    const currentPrice = Math.round(zone.basePrice * multiplier);
    
    // Update zone
    zone.congestionLevel = congestionLevel;
    zone.multiplier = multiplier;
    zone.currentPrice = currentPrice;
    
    this.zones.set(zoneId, zone);
    
    // Record history
    this.recordHistory(zoneId, currentPrice, congestionLevel, vehicleCount);
    
    this.saveData();
  }
  
  /**
   * Record pricing history
   */
  private recordHistory(zoneId: string, price: number, congestionLevel: string, vehicleCount: number): void {
    this.history.push({
      zoneId,
      timestamp: Date.now(),
      price,
      congestionLevel,
      vehicleCount
    });
    
    // Limit history size
    if (this.history.length > this.MAX_HISTORY) {
      this.history = this.history.slice(-this.MAX_HISTORY);
    }
  }
  
  /**
   * Check if location is in a pricing zone
   */
  isInPricingZone(location: [number, number]): { inZone: boolean; zone: PricingZone | null } {
    for (const zone of this.zones.values()) {
      if (this.pointInPolygon(location, zone.polygon)) {
        return { inZone: true, zone };
      }
    }
    return { inZone: false, zone: null };
  }
  
  /**
   * Check if point is inside polygon
   */
  private pointInPolygon(point: [number, number], polygon: [number, number][]): boolean {
    const [x, y] = point;
    let inside = false;
    
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      
      const intersect = ((yi > y) !== (yj > y)) &&
        (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
      
      if (intersect) inside = !inside;
    }
    
    return inside;
  }
  
  /**
   * Initiate payment for zone entry
   */
  async initiatePayment(
    userId: string,
    zoneId: string,
    paymentMethod: 'UPI' | 'FASTag' | 'Card'
  ): Promise<{ success: boolean; transactionId?: string; amount?: number; message: string }> {
    const zone = this.zones.get(zoneId);
    
    if (!zone) {
      return { success: false, message: 'Zone not found' };
    }
    
    if (!zone.isActive) {
      return { success: false, message: 'Zone is not active at this time' };
    }
    
    if (zone.currentPrice === 0) {
      return { success: true, message: 'Free entry - no congestion' };
    }
    
    // Create transaction
    const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const transaction: PaymentTransaction = {
      id: transactionId,
      userId,
      zoneId,
      amount: zone.currentPrice,
      paymentMethod,
      timestamp: Date.now(),
      status: 'pending'
    };
    
    this.transactions.set(transactionId, transaction);
    
    // Simulate payment processing
    setTimeout(() => {
      this.completePayment(transactionId, true);
    }, 2000);
    
    return {
      success: true,
      transactionId,
      amount: zone.currentPrice,
      message: `Payment of ₹${zone.currentPrice} initiated via ${paymentMethod}`
    };
  }
  
  /**
   * Complete payment transaction
   */
  private completePayment(transactionId: string, success: boolean): void {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) return;
    
    transaction.status = success ? 'completed' : 'failed';
    this.transactions.set(transactionId, transaction);
    this.saveData();
  }
  
  /**
   * Get pricing forecast for next hours
   */
  getPricingForecast(zoneId: string, hoursAhead: number = 4): {
    hour: number;
    predictedPrice: number;
    predictedCongestion: string;
  }[] {
    const zone = this.zones.get(zoneId);
    if (!zone) return [];
    
    const forecast: {
      hour: number;
      predictedPrice: number;
      predictedCongestion: string;
    }[] = [];
    
    const currentHour = new Date().getHours();
    
    // Get historical data for same hours
    for (let i = 1; i <= hoursAhead; i++) {
      const targetHour = (currentHour + i) % 24;
      
      // Find historical data for this hour
      const hourHistory = this.history.filter(h => {
        const historyDate = new Date(h.timestamp);
        return h.zoneId === zoneId && historyDate.getHours() === targetHour;
      });
      
      if (hourHistory.length === 0) {
        // No data, use base price
        forecast.push({
          hour: targetHour,
          predictedPrice: zone.basePrice,
          predictedCongestion: 'low'
        });
        continue;
      }
      
      // Calculate average price
      const avgPrice = hourHistory.reduce((sum, h) => sum + h.price, 0) / hourHistory.length;
      
      // Most common congestion level
      const congestionCounts: Record<string, number> = {};
      hourHistory.forEach(h => {
        congestionCounts[h.congestionLevel] = (congestionCounts[h.congestionLevel] || 0) + 1;
      });
      
      const predictedCongestion = Object.keys(congestionCounts).reduce((a, b) => 
        congestionCounts[a] > congestionCounts[b] ? a : b
      );
      
      forecast.push({
        hour: targetHour,
        predictedPrice: Math.round(avgPrice),
        predictedCongestion
      });
    }
    
    return forecast;
  }
  
  /**
   * Get all active zones
   */
  getActiveZones(): PricingZone[] {
    return Array.from(this.zones.values()).filter(z => z.isActive);
  }
  
  /**
   * Get zone information
   */
  getZoneInfo(zoneId: string): PricingZone | null {
    return this.zones.get(zoneId) || null;
  }
  
  /**
   * Get user's payment history
   */
  getUserPayments(userId: string): PaymentTransaction[] {
    return Array.from(this.transactions.values())
      .filter(t => t.userId === userId)
      .sort((a, b) => b.timestamp - a.timestamp);
  }
  
  /**
   * Get total revenue for zone
   */
  getZoneRevenue(zoneId: string, days: number = 7): number {
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    
    return Array.from(this.transactions.values())
      .filter(t => t.zoneId === zoneId && t.timestamp >= cutoff && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
  }
  
  /**
   * Load data from storage
   */
  private loadData(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        
        if (data.zones) {
          Object.entries(data.zones).forEach(([id, zone]: [string, any]) => {
            this.zones.set(id, zone as PricingZone);
          });
        }
        
        if (data.history) {
          this.history = data.history;
        }
        
        if (data.transactions) {
          Object.entries(data.transactions).forEach(([id, txn]: [string, any]) => {
            this.transactions.set(id, txn as PaymentTransaction);
          });
        }
      }
    } catch (error) {
      console.error('Error loading pricing data:', error);
    }
  }
  
  /**
   * Save data to storage
   */
  private saveData(): void {
    try {
      const zonesObj: any = {};
      this.zones.forEach((zone, id) => {
        zonesObj[id] = zone;
      });
      
      const transactionsObj: any = {};
      this.transactions.forEach((txn, id) => {
        transactionsObj[id] = txn;
      });
      
      const data = {
        zones: zonesObj,
        history: this.history.slice(-this.MAX_HISTORY),
        transactions: transactionsObj
      };
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving pricing data:', error);
    }
  }
  
  /**
   * Start automatic price updates
   */
  private startPriceUpdates(): void {
    // Update prices every 2 minutes
    setInterval(() => {
      this.zones.forEach((zone) => {
        // Simulate vehicle count (in production, get real data)
        const vehicleCount = Math.floor(Math.random() * 200);
        this.updateZonePricing(zone.id, vehicleCount);
      });
    }, 2 * 60 * 1000);
  }
  
  /**
   * Get statistics
   */
  getStatistics(): {
    totalZones: number;
    activeZones: number;
    totalTransactions: number;
    totalRevenue: number;
    avgPriceMultiplier: number;
  } {
    const activeZones = Array.from(this.zones.values()).filter(z => z.isActive);
    const completedTxns = Array.from(this.transactions.values()).filter(t => t.status === 'completed');
    
    const totalRevenue = completedTxns.reduce((sum, t) => sum + t.amount, 0);
    const avgMultiplier = activeZones.reduce((sum, z) => sum + z.multiplier, 0) / (activeZones.length || 1);
    
    return {
      totalZones: this.zones.size,
      activeZones: activeZones.length,
      totalTransactions: this.transactions.size,
      totalRevenue,
      avgPriceMultiplier: Math.round(avgMultiplier * 100) / 100
    };
  }
}
