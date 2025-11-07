/**
 * User Reporting & Gamification System
 * Allows users to report traffic incidents and earn rewards
 */

export interface UserReport {
  id: string;
  userId: string;
  type: 'accident' | 'roadblock' | 'flooded' | 'signal_failure' | 'congestion' | 'pothole' | 'other';
  location: {
    lat: number;
    lon: number;
    address?: string;
  };
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  photos?: string[]; // Base64 or URLs
  status: 'pending' | 'verified' | 'resolved' | 'rejected';
  verificationScore: number; // 0-100, based on AI + nearby reports
  upvotes: number;
  downvotes: number;
  reportedBy: string;
}

export interface UserProfile {
  userId: string;
  username: string;
  email: string;
  trafficScore: number; // Overall score
  level: number; // Gamification level (1-100)
  points: number;
  badges: Badge[];
  reportsSubmitted: number;
  reportsVerified: number;
  routesOptimized: number;
  co2Saved: number; // kg
  rank: string; // Bronze, Silver, Gold, Platinum, Diamond
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: Date;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export class ReportingService {
  private reports: Map<string, UserReport> = new Map();
  private users: Map<string, UserProfile> = new Map();
  
  constructor() {
    this.loadReportsFromStorage();
    this.loadUsersFromStorage();
  }
  
  /**
   * Submit a new report
   */
  async submitReport(report: Omit<UserReport, 'id' | 'timestamp' | 'status' | 'verificationScore' | 'upvotes' | 'downvotes'>): Promise<UserReport> {
    const newReport: UserReport = {
      ...report,
      id: this.generateId(),
      timestamp: new Date(),
      status: 'pending',
      verificationScore: 0,
      upvotes: 0,
      downvotes: 0,
    };
    
    // AI Verification
    newReport.verificationScore = await this.verifyReport(newReport);
    
    if (newReport.verificationScore > 70) {
      newReport.status = 'verified';
    }
    
    this.reports.set(newReport.id, newReport);
    this.saveReportsToStorage();
    
    // Award points to user
    await this.awardPoints(report.userId, this.getPointsForReport(newReport));
    
    return newReport;
  }
  
  /**
   * AI-based report verification
   * Uses location clustering, time proximity, and historical data
   */
  private async verifyReport(report: UserReport): Promise<number> {
    let score = 50; // Base score
    
    // Check for nearby similar reports (within 500m and 30 minutes)
    const nearbyReports = this.getNearbyReports(
      report.location.lat,
      report.location.lon,
      0.5, // 500m radius
      30 // 30 minutes
    );
    
    const similarReports = nearbyReports.filter(r => r.type === report.type);
    
    // More nearby similar reports = higher verification
    if (similarReports.length >= 3) {
      score += 30;
    } else if (similarReports.length >= 2) {
      score += 20;
    } else if (similarReports.length >= 1) {
      score += 10;
    }
    
    // User reputation boost
    const user = this.users.get(report.userId);
    if (user) {
      const reputationBonus = Math.min(20, user.trafficScore / 50);
      score += reputationBonus;
    }
    
    // Photo evidence boost
    if (report.photos && report.photos.length > 0) {
      score += 15;
    }
    
    // Description quality (longer, more detailed = better)
    if (report.description.length > 50) {
      score += 5;
    }
    
    return Math.min(100, score);
  }
  
  /**
   * Get nearby reports for clustering analysis
   */
  private getNearbyReports(lat: number, lon: number, radiusKm: number, minutesAgo: number): UserReport[] {
    const now = new Date();
    const timeThreshold = new Date(now.getTime() - minutesAgo * 60 * 1000);
    
    return Array.from(this.reports.values()).filter(report => {
      const distance = this.calculateDistance(lat, lon, report.location.lat, report.location.lon);
      const isNearby = distance <= radiusKm;
      const isRecent = report.timestamp >= timeThreshold;
      
      return isNearby && isRecent;
    });
  }
  
  /**
   * Calculate distance between two points (Haversine)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  
  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
  
  /**
   * Calculate points for a report based on verification and severity
   */
  private getPointsForReport(report: UserReport): number {
    let points = 10; // Base points
    
    // Verification bonus
    if (report.verificationScore >= 90) points += 20;
    else if (report.verificationScore >= 70) points += 10;
    
    // Severity bonus
    const severityPoints = {
      low: 5,
      medium: 10,
      high: 15,
      critical: 25
    };
    points += severityPoints[report.severity];
    
    // Photo bonus
    if (report.photos && report.photos.length > 0) {
      points += 5 * report.photos.length;
    }
    
    return points;
  }
  
  /**
   * Award points to user and update level/badges
   */
  async awardPoints(userId: string, points: number): Promise<void> {
    let user = this.users.get(userId);
    
    if (!user) {
      // Create new user profile
      user = {
        userId,
        username: `User${userId.slice(0, 6)}`,
        email: '',
        trafficScore: 0,
        level: 1,
        points: 0,
        badges: [],
        reportsSubmitted: 0,
        reportsVerified: 0,
        routesOptimized: 0,
        co2Saved: 0,
        rank: 'Bronze'
      };
    }
    
    user.points += points;
    user.trafficScore = this.calculateTrafficScore(user);
    user.level = Math.floor(user.points / 100) + 1;
    user.reportsSubmitted += 1;
    user.rank = this.calculateRank(user.points);
    
    // Check for new badges
    const newBadges = this.checkBadges(user);
    user.badges.push(...newBadges);
    
    this.users.set(userId, user);
    this.saveUsersToStorage();
  }
  
  /**
   * Calculate traffic score (0-1000)
   */
  private calculateTrafficScore(user: UserProfile): number {
    let score = 0;
    
    score += user.reportsVerified * 10;
    score += user.routesOptimized * 5;
    score += Math.floor(user.co2Saved / 10) * 2;
    score += user.badges.length * 15;
    
    return Math.min(1000, score);
  }
  
  /**
   * Calculate rank based on points
   */
  private calculateRank(points: number): string {
    if (points >= 10000) return 'Diamond';
    if (points >= 5000) return 'Platinum';
    if (points >= 2000) return 'Gold';
    if (points >= 500) return 'Silver';
    return 'Bronze';
  }
  
  /**
   * Check for earned badges
   */
  private checkBadges(user: UserProfile): Badge[] {
    const newBadges: Badge[] = [];
    const earnedBadgeIds = new Set(user.badges.map(b => b.id));
    
    // First Report Badge
    if (user.reportsSubmitted >= 1 && !earnedBadgeIds.has('first_report')) {
      newBadges.push({
        id: 'first_report',
        name: '🎯 First Reporter',
        description: 'Submitted your first traffic report',
        icon: '🎯',
        earnedAt: new Date(),
        rarity: 'common'
      });
    }
    
    // Active Reporter Badge
    if (user.reportsSubmitted >= 10 && !earnedBadgeIds.has('active_reporter')) {
      newBadges.push({
        id: 'active_reporter',
        name: '📢 Active Reporter',
        description: 'Submitted 10 traffic reports',
        icon: '📢',
        earnedAt: new Date(),
        rarity: 'rare'
      });
    }
    
    // Eco Warrior Badge
    if (user.co2Saved >= 50 && !earnedBadgeIds.has('eco_warrior')) {
      newBadges.push({
        id: 'eco_warrior',
        name: '🌱 Eco Warrior',
        description: 'Saved 50kg of CO₂ emissions',
        icon: '🌱',
        earnedAt: new Date(),
        rarity: 'epic'
      });
    }
    
    // Route Master Badge
    if (user.routesOptimized >= 100 && !earnedBadgeIds.has('route_master')) {
      newBadges.push({
        id: 'route_master',
        name: '🗺️ Route Master',
        description: 'Optimized 100 routes',
        icon: '🗺️',
        earnedAt: new Date(),
        rarity: 'epic'
      });
    }
    
    // Traffic Guardian Badge
    if (user.reportsVerified >= 50 && !earnedBadgeIds.has('traffic_guardian')) {
      newBadges.push({
        id: 'traffic_guardian',
        name: '🛡️ Traffic Guardian',
        description: '50 verified reports',
        icon: '🛡️',
        earnedAt: new Date(),
        rarity: 'legendary'
      });
    }
    
    return newBadges;
  }
  
  /**
   * Get user profile
   */
  getUserProfile(userId: string): UserProfile | undefined {
    return this.users.get(userId);
  }
  
  /**
   * Get all verified reports in an area
   */
  getVerifiedReports(bounds: { north: number; south: number; east: number; west: number }): UserReport[] {
    return Array.from(this.reports.values()).filter(report => {
      const inBounds = 
        report.location.lat <= bounds.north &&
        report.location.lat >= bounds.south &&
        report.location.lon <= bounds.east &&
        report.location.lon >= bounds.west;
      
      return inBounds && report.status === 'verified';
    });
  }
  
  /**
   * Get leaderboard
   */
  getLeaderboard(limit: number = 10): UserProfile[] {
    return Array.from(this.users.values())
      .sort((a, b) => b.trafficScore - a.trafficScore)
      .slice(0, limit);
  }
  
  /**
   * Upvote a report
   */
  upvoteReport(reportId: string, userId: string): void {
    const report = this.reports.get(reportId);
    if (report) {
      report.upvotes += 1;
      
      // Increase verification score with upvotes
      report.verificationScore = Math.min(100, report.verificationScore + 2);
      
      if (report.verificationScore >= 70 && report.status === 'pending') {
        report.status = 'verified';
        // Award bonus points to original reporter
        this.awardPoints(report.userId, 5);
      }
      
      this.saveReportsToStorage();
    }
  }
  
  /**
   * Downvote a report
   */
  downvoteReport(reportId: string, userId: string): void {
    const report = this.reports.get(reportId);
    if (report) {
      report.downvotes += 1;
      report.verificationScore = Math.max(0, report.verificationScore - 2);
      
      if (report.verificationScore < 30 && report.status === 'verified') {
        report.status = 'pending';
      }
      
      this.saveReportsToStorage();
    }
  }
  
  // Storage helpers
  private loadReportsFromStorage(): void {
    const stored = localStorage.getItem('traffic_reports');
    if (stored) {
      const reportsArray = JSON.parse(stored);
      reportsArray.forEach((r: UserReport) => {
        r.timestamp = new Date(r.timestamp);
        this.reports.set(r.id, r);
      });
    }
  }
  
  private saveReportsToStorage(): void {
    const reportsArray = Array.from(this.reports.values());
    localStorage.setItem('traffic_reports', JSON.stringify(reportsArray));
  }
  
  private loadUsersFromStorage(): void {
    const stored = localStorage.getItem('traffic_users');
    if (stored) {
      const usersArray = JSON.parse(stored);
      usersArray.forEach((u: UserProfile) => {
        u.badges.forEach((b: Badge) => b.earnedAt = new Date(b.earnedAt));
        this.users.set(u.userId, u);
      });
    }
  }
  
  private saveUsersToStorage(): void {
    const usersArray = Array.from(this.users.values());
    localStorage.setItem('traffic_users', JSON.stringify(usersArray));
  }
  
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}
