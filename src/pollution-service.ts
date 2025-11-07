/**
 * Pollution & Emission Tracking Service
 * Calculates CO₂ emissions based on route, speed, stops, and traffic
 */

export interface EmissionData {
  totalCO2: number; // kg
  distanceKm: number;
  avgSpeed: number; // km/h
  idlingTime: number; // minutes
  stops: number;
  fuelConsumed: number; // liters
  emissionCategory: 'very_low' | 'low' | 'moderate' | 'high' | 'very_high';
  ecoScore: number; // 0-100
}

export interface RouteEmissionComparison {
  routeA: EmissionData;
  routeB: EmissionData;
  savingsKg: number;
  savingsPercent: number;
  recommendation: string;
}

export class PollutionService {
  // Average emission factors (kg CO2 per liter of fuel)
  private readonly EMISSION_FACTORS = {
    petrol: 2.31, // kg CO₂ per liter
    diesel: 2.68, // kg CO₂ per liter
    cng: 1.87, // kg CO₂ per kg
    electric: 0.5, // kg CO₂ per kWh (includes power generation)
  };
  
  // Fuel consumption rates (liters per 100 km)
  private readonly FUEL_CONSUMPTION = {
    city_stop_go: 12.0, // Heavy traffic, many stops
    city_moderate: 9.0, // Moderate traffic
    city_smooth: 7.0, // Light traffic
    highway: 6.0, // Highway/expressway
  };
  
  /**
   * Calculate emissions for a route
   */
  calculateRouteEmissions(
    distanceKm: number,
    durationMin: number,
    trafficLevel: 'smooth' | 'moderate' | 'heavy',
    stops: number = 0,
    vehicleType: 'petrol' | 'diesel' | 'cng' | 'electric' = 'petrol'
  ): EmissionData {
    // Calculate average speed
    const avgSpeed = (distanceKm / durationMin) * 60; // km/h
    
    // Determine fuel consumption rate based on traffic
    let consumptionRate: number;
    if (trafficLevel === 'heavy' || avgSpeed < 20) {
      consumptionRate = this.FUEL_CONSUMPTION.city_stop_go;
    } else if (trafficLevel === 'moderate' || avgSpeed < 40) {
      consumptionRate = this.FUEL_CONSUMPTION.city_moderate;
    } else if (avgSpeed >= 60) {
      consumptionRate = this.FUEL_CONSUMPTION.highway;
    } else {
      consumptionRate = this.FUEL_CONSUMPTION.city_smooth;
    }
    
    // Add penalty for stops (each stop adds ~0.1L per 100km due to acceleration)
    const stopPenalty = (stops / distanceKm) * 10 * 0.1;
    consumptionRate += stopPenalty;
    
    // Calculate fuel consumed
    const fuelConsumed = (distanceKm / 100) * consumptionRate;
    
    // Calculate CO₂ emissions
    let totalCO2: number;
    if (vehicleType === 'electric') {
      // Electric: kWh consumption instead of liters
      const kwhConsumed = distanceKm * 0.2; // ~0.2 kWh per km
      totalCO2 = kwhConsumed * this.EMISSION_FACTORS.electric;
    } else {
      totalCO2 = fuelConsumed * this.EMISSION_FACTORS[vehicleType];
    }
    
    // Estimate idling time (for heavy traffic)
    const idlingTime = trafficLevel === 'heavy' 
      ? durationMin * 0.3 // 30% of time idling in heavy traffic
      : trafficLevel === 'moderate'
      ? durationMin * 0.15 // 15% in moderate
      : durationMin * 0.05; // 5% in smooth
    
    // Add idling emissions (0.5L per hour = ~0.0083L per minute)
    const idlingFuel = (idlingTime / 60) * 0.5;
    totalCO2 += idlingFuel * this.EMISSION_FACTORS[vehicleType];
    
    // Categorize emissions
    const emissionCategory = this.categorizeEmissions(totalCO2, distanceKm);
    
    // Calculate eco score (inverse of emissions per km)
    const emissionsPerKm = totalCO2 / distanceKm;
    const ecoScore = Math.max(0, Math.min(100, 100 - (emissionsPerKm * 50)));
    
    return {
      totalCO2: parseFloat(totalCO2.toFixed(2)),
      distanceKm,
      avgSpeed: parseFloat(avgSpeed.toFixed(1)),
      idlingTime: parseFloat(idlingTime.toFixed(1)),
      stops,
      fuelConsumed: parseFloat(fuelConsumed.toFixed(2)),
      emissionCategory,
      ecoScore: Math.round(ecoScore),
    };
  }
  
  /**
   * Compare emissions between two routes
   */
  compareRoutes(
    routeA: { distanceKm: number; durationMin: number; trafficLevel: 'smooth' | 'moderate' | 'heavy'; stops: number },
    routeB: { distanceKm: number; durationMin: number; trafficLevel: 'smooth' | 'moderate' | 'heavy'; stops: number },
    vehicleType: 'petrol' | 'diesel' | 'cng' | 'electric' = 'petrol'
  ): RouteEmissionComparison {
    const emissionsA = this.calculateRouteEmissions(
      routeA.distanceKm,
      routeA.durationMin,
      routeA.trafficLevel,
      routeA.stops,
      vehicleType
    );
    
    const emissionsB = this.calculateRouteEmissions(
      routeB.distanceKm,
      routeB.durationMin,
      routeB.trafficLevel,
      routeB.stops,
      vehicleType
    );
    
    const savingsKg = emissionsA.totalCO2 - emissionsB.totalCO2;
    const savingsPercent = (savingsKg / emissionsA.totalCO2) * 100;
    
    let recommendation: string;
    if (savingsPercent > 20) {
      recommendation = `🌱 Route B is much greener! Saves ${Math.abs(savingsKg).toFixed(2)}kg CO₂ (${Math.abs(savingsPercent).toFixed(0)}%)`;
    } else if (savingsPercent > 10) {
      recommendation = `🌿 Route B is eco-friendlier. Saves ${Math.abs(savingsKg).toFixed(2)}kg CO₂`;
    } else if (savingsPercent > -10) {
      recommendation = `♻️ Routes have similar environmental impact`;
    } else if (savingsPercent > -20) {
      recommendation = `🌿 Route A is slightly better for environment`;
    } else {
      recommendation = `🌱 Route A is much greener! Saves ${Math.abs(savingsKg).toFixed(2)}kg CO₂`;
    }
    
    return {
      routeA: emissionsA,
      routeB: emissionsB,
      savingsKg: parseFloat(savingsKg.toFixed(2)),
      savingsPercent: parseFloat(savingsPercent.toFixed(1)),
      recommendation,
    };
  }
  
  /**
   * Calculate eco-friendly route score
   * Prioritizes routes with:
   * - Fewer stops
   * - Higher average speed (but not too high)
   * - Less traffic
   * - Shorter distance
   */
  calculateEcoRouteScore(
    distanceKm: number,
    avgSpeed: number,
    stops: number,
    trafficLevel: 'smooth' | 'moderate' | 'heavy'
  ): number {
    let score = 100;
    
    // Penalize stops (each stop reduces score)
    score -= stops * 2;
    
    // Optimal speed is 50-70 km/h (best fuel efficiency)
    if (avgSpeed < 30) {
      score -= 20; // Too slow, inefficient
    } else if (avgSpeed > 90) {
      score -= 15; // Too fast, high emissions
    } else if (avgSpeed >= 50 && avgSpeed <= 70) {
      score += 10; // Bonus for optimal speed
    }
    
    // Traffic penalty
    if (trafficLevel === 'heavy') score -= 25;
    else if (trafficLevel === 'moderate') score -= 10;
    
    // Distance (longer = more emissions)
    if (distanceKm > 50) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  }
  
  /**
   * Get eco-friendly route suggestions
   */
  getEcoRouteSuggestions(emissions: EmissionData): string[] {
    const suggestions: string[] = [];
    
    if (emissions.avgSpeed < 30) {
      suggestions.push('⚡ Try to maintain steady speed to reduce fuel consumption');
    }
    
    if (emissions.stops > 5) {
      suggestions.push('🚦 Route has many stops. Consider alternative with fewer signals');
    }
    
    if (emissions.idlingTime > 10) {
      suggestions.push('⏰ High idling time detected. Turn off engine at long stops');
    }
    
    if (emissions.ecoScore < 50) {
      suggestions.push('🌱 This route has high emissions. Check for greener alternatives');
    }
    
    if (emissions.emissionCategory === 'very_high') {
      suggestions.push('🚨 Very high emissions! Strongly recommend alternate route or carpooling');
    }
    
    return suggestions;
  }
  
  /**
   * Calculate potential savings from eco-driving
   */
  calculateEcoDrivingSavings(currentEmissions: EmissionData): {
    potentialSavingsKg: number;
    potentialSavingsPercent: number;
    actions: string[];
  } {
    let savingsPercent = 0;
    const actions: string[] = [];
    
    // Smooth acceleration/deceleration can save 10-15%
    if (currentEmissions.stops > 3) {
      savingsPercent += 12;
      actions.push('🚗 Smooth acceleration and deceleration');
    }
    
    // Maintaining steady speed saves 5-10%
    if (currentEmissions.avgSpeed < 40) {
      savingsPercent += 8;
      actions.push('⚡ Maintain steady speed');
    }
    
    // Reducing idling saves 3-5%
    if (currentEmissions.idlingTime > 5) {
      savingsPercent += 4;
      actions.push('⏰ Turn off engine at long stops');
    }
    
    // Optimal speed (50-70 km/h) saves 5-15%
    if (currentEmissions.avgSpeed > 80) {
      savingsPercent += 10;
      actions.push('🐌 Reduce speed to 60-70 km/h');
    }
    
    const potentialSavingsKg = (currentEmissions.totalCO2 * savingsPercent) / 100;
    
    return {
      potentialSavingsKg: parseFloat(potentialSavingsKg.toFixed(2)),
      potentialSavingsPercent: Math.round(savingsPercent),
      actions,
    };
  }
  
  /**
   * Categorize emissions level
   */
  private categorizeEmissions(totalCO2: number, distanceKm: number): EmissionData['emissionCategory'] {
    const emissionsPerKm = totalCO2 / distanceKm;
    
    if (emissionsPerKm < 0.1) return 'very_low';
    if (emissionsPerKm < 0.15) return 'low';
    if (emissionsPerKm < 0.20) return 'moderate';
    if (emissionsPerKm < 0.30) return 'high';
    return 'very_high';
  }
  
  /**
   * Get emission color for UI
   */
  getEmissionColor(category: EmissionData['emissionCategory']): string {
    const colors = {
      very_low: '#00C853', // Dark green
      low: '#64DD17', // Green
      moderate: '#FFD600', // Yellow
      high: '#FF6D00', // Orange
      very_high: '#DD2C00', // Red
    };
    return colors[category];
  }
  
  /**
   * Format CO₂ for display
   */
  formatCO2(kg: number): string {
    if (kg < 1) {
      return `${(kg * 1000).toFixed(0)}g CO₂`;
    }
    return `${kg.toFixed(2)}kg CO₂`;
  }
  
  /**
   * Calculate trees equivalent (1 tree absorbs ~21kg CO₂ per year)
   */
  calculateTreesEquivalent(co2Kg: number): string {
    const trees = co2Kg / 21;
    if (trees < 0.01) {
      return `< 0.01 trees per year`;
    }
    return `${trees.toFixed(2)} trees per year`;
  }
}
