/**
 * Event-Driven Traffic Optimization Service
 * Predicts and optimizes traffic based on events (sports, festivals, concerts, etc.)
 */

interface TrafficEvent {
  id: string;
  name: string;
  type: 'sports' | 'festival' | 'concert' | 'rally' | 'conference' | 'religious' | 'other';
  location: [number, number];
  venue: string;
  startTime: number;
  endTime: number;
  expectedAttendance: number;
  impactRadius: number; // km
  status: 'upcoming' | 'ongoing' | 'completed';
}

interface EventImpact {
  eventId: string;
  affectedRoads: string[];
  predictedCongestion: 'low' | 'moderate' | 'high' | 'severe';
  peakHours: number[];
  alternativeRoutes: {
    from: [number, number];
    to: [number, number];
    routePoints: [number, number][];
    description: string;
  }[];
  recommendations: string[];
}

interface EventAlert {
  eventId: string;
  eventName: string;
  alertType: 'pre_event' | 'during_event' | 'post_event';
  message: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: number;
}

export class EventDrivenService {
  private events: Map<string, TrafficEvent> = new Map();
  private impacts: Map<string, EventImpact> = new Map();
  private alerts: EventAlert[] = [];
  private readonly STORAGE_KEY = 'event_driven_data';
  
  // Attendance impact multipliers
  private readonly ATTENDANCE_MULTIPLIERS = {
    low: { min: 0, max: 5000, congestion: 'low', radius: 1.0 },
    moderate: { min: 5000, max: 20000, congestion: 'moderate', radius: 2.0 },
    high: { min: 20000, max: 50000, congestion: 'high', radius: 3.5 },
    severe: { min: 50000, max: Infinity, congestion: 'severe', radius: 5.0 }
  };
  
  constructor() {
    this.loadData();
    this.initializeDefaultEvents();
    this.startEventMonitoring();
  }
  
  /**
   * Initialize default events for major Indian cities
   */
  private initializeDefaultEvents(): void {
    // IPL Match - Chinnaswamy Stadium, Bangalore
    this.addEvent({
      id: 'ipl_blr_1',
      name: 'IPL Match: RCB vs MI',
      type: 'sports',
      location: [12.9789, 77.5997],
      venue: 'M. Chinnaswamy Stadium',
      startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).setHours(19, 30, 0, 0),
      endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).setHours(23, 0, 0, 0),
      expectedAttendance: 40000,
      impactRadius: 3.5,
      status: 'upcoming'
    });
    
    // Durga Puja - Salt Lake, Kolkata
    this.addEvent({
      id: 'puja_kol_1',
      name: 'Durga Puja Celebrations',
      type: 'religious',
      location: [22.5726, 88.3639],
      venue: 'Salt Lake Pandals',
      startTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).setHours(18, 0, 0, 0),
      endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).setHours(23, 59, 0, 0),
      expectedAttendance: 100000,
      impactRadius: 5.0,
      status: 'upcoming'
    });
    
    // Tech Conference - BIC, Bangalore
    this.addEvent({
      id: 'tech_blr_1',
      name: 'Tech Summit 2024',
      type: 'conference',
      location: [13.0827, 77.6345],
      venue: 'Bangalore International Centre',
      startTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).setHours(9, 0, 0, 0),
      endTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).setHours(18, 0, 0, 0),
      expectedAttendance: 15000,
      impactRadius: 2.0,
      status: 'upcoming'
    });
    
    // Concert - DLF CyberHub, Gurgaon
    this.addEvent({
      id: 'concert_ggn_1',
      name: 'Music Concert: AR Rahman Live',
      type: 'concert',
      location: [28.4950, 77.0890],
      venue: 'DLF CyberHub',
      startTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).setHours(19, 0, 0, 0),
      endTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).setHours(23, 0, 0, 0),
      expectedAttendance: 25000,
      impactRadius: 3.0,
      status: 'upcoming'
    });
  }
  
  /**
   * Add new event
   */
  addEvent(event: TrafficEvent): void {
    this.events.set(event.id, event);
    this.calculateEventImpact(event);
    this.saveData();
  }
  
  /**
   * Calculate traffic impact of event
   */
  private calculateEventImpact(event: TrafficEvent): void {
    // Determine congestion level based on attendance
    let predictedCongestion: 'low' | 'moderate' | 'high' | 'severe' = 'low';
    
    for (const [level, config] of Object.entries(this.ATTENDANCE_MULTIPLIERS)) {
      if (event.expectedAttendance >= config.min && event.expectedAttendance < config.max) {
        predictedCongestion = config.congestion as 'low' | 'moderate' | 'high' | 'severe';
        break;
      }
    }
    
    // Calculate peak hours (1 hour before, during, and 1 hour after)
    const startHour = new Date(event.startTime).getHours();
    const endHour = new Date(event.endTime).getHours();
    const peakHours = [
      startHour - 1,
      startHour,
      ...Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i),
      endHour + 1
    ].filter(h => h >= 0 && h < 24);
    
    // Generate recommendations
    const recommendations: string[] = [];
    
    if (predictedCongestion === 'severe' || predictedCongestion === 'high') {
      recommendations.push(`🚗 Avoid ${event.venue} area between ${startHour - 1}:00 - ${endHour + 2}:00`);
      recommendations.push('🚌 Use public transport if possible');
      recommendations.push('⏰ Plan to arrive 30-45 minutes earlier than usual');
    }
    
    if (event.type === 'sports' || event.type === 'concert') {
      recommendations.push('🅿️ Pre-book parking to avoid delays');
      recommendations.push('🚶 Consider walking from nearby areas');
    }
    
    if (event.expectedAttendance > 50000) {
      recommendations.push('⚠️ Major traffic disruption expected');
      recommendations.push('🛣️ Use alternative routes shown on map');
    }
    
    // Define affected roads (based on venue location)
    const affectedRoads = this.getAffectedRoads(event);
    
    // Generate alternative routes
    const alternativeRoutes = this.generateAlternativeRoutes(event);
    
    const impact: EventImpact = {
      eventId: event.id,
      affectedRoads,
      predictedCongestion,
      peakHours,
      alternativeRoutes,
      recommendations
    };
    
    this.impacts.set(event.id, impact);
  }
  
  /**
   * Get roads affected by event
   */
  private getAffectedRoads(event: TrafficEvent): string[] {
    // In production, this would use actual road network data
    // For now, return venue-based road names
    
    const roadsByVenue: Record<string, string[]> = {
      'M. Chinnaswamy Stadium': ['MG Road', 'Cubbon Road', 'Kasturba Road', 'Residency Road'],
      'Salt Lake Pandals': ['EM Bypass', 'VIP Road', 'Salt Lake Bypass', 'Broadway'],
      'Bangalore International Centre': ['Sarjapur Road', 'Outer Ring Road', 'Marathahalli'],
      'DLF CyberHub': ['NH-8', 'Golf Course Road', 'MG Road Gurgaon']
    };
    
    return roadsByVenue[event.venue] || ['Main Road', 'Connecting Roads'];
  }
  
  /**
   * Generate alternative routes
   */
  private generateAlternativeRoutes(event: TrafficEvent): EventImpact['alternativeRoutes'] {
    // In production, this would use actual routing API
    // For now, return sample alternative routes
    
    const [lat, lon] = event.location;
    
    return [
      {
        from: [lat + 0.02, lon - 0.02],
        to: [lat - 0.02, lon + 0.02],
        routePoints: [
          [lat + 0.02, lon - 0.02],
          [lat + 0.01, lon - 0.01],
          [lat, lon + 0.01],
          [lat - 0.02, lon + 0.02]
        ],
        description: 'Alternative Route 1: Via outer roads (+5 min, less congestion)'
      },
      {
        from: [lat + 0.02, lon - 0.02],
        to: [lat - 0.02, lon + 0.02],
        routePoints: [
          [lat + 0.02, lon - 0.02],
          [lat + 0.015, lon],
          [lat - 0.01, lon + 0.015],
          [lat - 0.02, lon + 0.02]
        ],
        description: 'Alternative Route 2: Via bypass (+7 min, minimal delays)'
      }
    ];
  }
  
  /**
   * Get upcoming events
   */
  getUpcomingEvents(hoursAhead: number = 48): TrafficEvent[] {
    const now = Date.now();
    const cutoff = now + (hoursAhead * 60 * 60 * 1000);
    
    return Array.from(this.events.values())
      .filter(e => e.startTime > now && e.startTime < cutoff)
      .sort((a, b) => a.startTime - b.startTime);
  }
  
  /**
   * Get ongoing events
   */
  getOngoingEvents(): TrafficEvent[] {
    const now = Date.now();
    
    return Array.from(this.events.values())
      .filter(e => e.startTime <= now && e.endTime >= now)
      .map(e => ({ ...e, status: 'ongoing' as const }));
  }
  
  /**
   * Check for events near location
   */
  getEventsNearLocation(location: [number, number], radiusKm: number = 10): {
    event: TrafficEvent;
    impact: EventImpact | null;
    distance: number;
  }[] {
    const results: { event: TrafficEvent; impact: EventImpact | null; distance: number }[] = [];
    
    this.events.forEach(event => {
      const distance = this.calculateDistance(location, event.location);
      
      if (distance <= radiusKm) {
        results.push({
          event,
          impact: this.impacts.get(event.id) || null,
          distance
        });
      }
    });
    
    return results.sort((a, b) => a.distance - b.distance);
  }
  
  /**
   * Calculate distance between two points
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
   * Get event impact
   */
  getEventImpact(eventId: string): EventImpact | null {
    return this.impacts.get(eventId) || null;
  }
  
  /**
   * Create alert for event
   */
  private createAlert(event: TrafficEvent, type: 'pre_event' | 'during_event' | 'post_event'): void {
    let message = '';
    let severity: 'info' | 'warning' | 'critical' = 'info';
    
    const impact = this.impacts.get(event.id);
    
    if (type === 'pre_event') {
      const hoursUntil = Math.round((event.startTime - Date.now()) / (60 * 60 * 1000));
      message = `${event.name} starts in ${hoursUntil} hours at ${event.venue}. ${impact?.predictedCongestion} congestion expected.`;
      severity = impact?.predictedCongestion === 'severe' || impact?.predictedCongestion === 'high' 
        ? 'warning' 
        : 'info';
    } else if (type === 'during_event') {
      message = `${event.name} is ongoing at ${event.venue}. Avoid the area if possible.`;
      severity = 'warning';
    } else {
      message = `${event.name} has ended. Traffic should normalize within 1-2 hours.`;
      severity = 'info';
    }
    
    this.alerts.push({
      eventId: event.id,
      eventName: event.name,
      alertType: type,
      message,
      severity,
      timestamp: Date.now()
    });
    
    // Keep only last 50 alerts
    if (this.alerts.length > 50) {
      this.alerts = this.alerts.slice(-50);
    }
  }
  
  /**
   * Get recent alerts
   */
  getRecentAlerts(hours: number = 24): EventAlert[] {
    const cutoff = Date.now() - (hours * 60 * 60 * 1000);
    return this.alerts.filter(a => a.timestamp >= cutoff);
  }
  
  /**
   * Load data from storage
   */
  private loadData(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        
        if (data.events) {
          Object.entries(data.events).forEach(([id, event]: [string, any]) => {
            this.events.set(id, event as TrafficEvent);
          });
        }
        
        if (data.impacts) {
          Object.entries(data.impacts).forEach(([id, impact]: [string, any]) => {
            this.impacts.set(id, impact as EventImpact);
          });
        }
        
        if (data.alerts) {
          this.alerts = data.alerts;
        }
      }
    } catch (error) {
      console.error('Error loading event data:', error);
    }
  }
  
  /**
   * Save data to storage
   */
  private saveData(): void {
    try {
      const eventsObj: any = {};
      this.events.forEach((event, id) => {
        eventsObj[id] = event;
      });
      
      const impactsObj: any = {};
      this.impacts.forEach((impact, id) => {
        impactsObj[id] = impact;
      });
      
      const data = {
        events: eventsObj,
        impacts: impactsObj,
        alerts: this.alerts
      };
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving event data:', error);
    }
  }
  
  /**
   * Start event monitoring
   */
  private startEventMonitoring(): void {
    // Check for event alerts every 15 minutes
    setInterval(() => {
      const now = Date.now();
      
      this.events.forEach(event => {
        const hoursUntil = (event.startTime - now) / (60 * 60 * 1000);
        
        // Alert 2 hours before event
        if (hoursUntil > 0 && hoursUntil <= 2 && event.status === 'upcoming') {
          this.createAlert(event, 'pre_event');
        }
        
        // Alert during event
        if (now >= event.startTime && now <= event.endTime) {
          if (event.status !== 'ongoing') {
            event.status = 'ongoing';
            this.createAlert(event, 'during_event');
          }
        }
        
        // Alert after event
        if (now > event.endTime && event.status === 'ongoing') {
          event.status = 'completed';
          this.createAlert(event, 'post_event');
        }
      });
      
      this.saveData();
    }, 15 * 60 * 1000);
  }
  
  /**
   * Get statistics
   */
  getStatistics(): {
    totalEvents: number;
    upcomingEvents: number;
    ongoingEvents: number;
    avgAttendance: number;
    severeImpactEvents: number;
  } {
    const upcomingEvents = this.getUpcomingEvents(48);
    const ongoingEvents = this.getOngoingEvents();
    
    const allEvents = Array.from(this.events.values());
    const avgAttendance = allEvents.length > 0
      ? allEvents.reduce((sum, e) => sum + e.expectedAttendance, 0) / allEvents.length
      : 0;
    
    const severeImpactEvents = Array.from(this.impacts.values())
      .filter(i => i.predictedCongestion === 'severe' || i.predictedCongestion === 'high')
      .length;
    
    return {
      totalEvents: this.events.size,
      upcomingEvents: upcomingEvents.length,
      ongoingEvents: ongoingEvents.length,
      avgAttendance: Math.round(avgAttendance),
      severeImpactEvents
    };
  }
}
