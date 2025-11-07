/**
 * Weather-Aware Traffic Prediction Service
 * Adjusts traffic predictions and signal timings based on weather conditions
 */

interface WeatherCondition {
  temperature: number; // Celsius
  humidity: number; // percentage
  precipitation: number; // mm/hour
  visibility: number; // km
  windSpeed: number; // km/h
  condition: 'clear' | 'cloudy' | 'rain' | 'heavy_rain' | 'fog' | 'storm';
  timestamp: number;
}

interface WeatherImpact {
  speedReductionFactor: number; // 0-1
  signalExtensionFactor: number; // 1.0 - 2.0
  accidentRiskMultiplier: number; // 1.0 - 5.0
  recommendedSpeedLimit: number; // km/h
  alerts: string[];
}

interface WeatherForecast {
  hour: number;
  condition: string;
  temperature: number;
  precipitation: number;
  trafficImpact: 'minimal' | 'moderate' | 'significant' | 'severe';
}

export class WeatherAwareService {
  private currentWeather: WeatherCondition | null = null;
  private weatherHistory: WeatherCondition[] = [];
  private readonly STORAGE_KEY = 'weather_aware_data';
  private readonly OPENWEATHER_API_KEY = 'your_openweather_api_key'; // User should replace
  
  // Weather impact coefficients
  private readonly IMPACT_COEFFICIENTS = {
    clear: { speed: 1.0, signal: 1.0, accident: 1.0 },
    cloudy: { speed: 0.95, signal: 1.05, accident: 1.1 },
    rain: { speed: 0.75, signal: 1.15, accident: 2.0 },
    heavy_rain: { speed: 0.50, signal: 1.30, accident: 3.5 },
    fog: { speed: 0.60, signal: 1.25, accident: 3.0 },
    storm: { speed: 0.40, signal: 1.50, accident: 5.0 }
  };
  
  constructor() {
    this.loadData();
    this.startWeatherMonitoring();
  }
  
  /**
   * Fetch current weather from OpenWeather API
   */
  async fetchCurrentWeather(lat: number, lon: number): Promise<void> {
    try {
      // In production, use real OpenWeather API
      // For now, simulate weather data
      const weather = this.simulateWeather();
      
      this.currentWeather = weather;
      this.weatherHistory.push(weather);
      
      // Keep only last 100 records
      if (this.weatherHistory.length > 100) {
        this.weatherHistory = this.weatherHistory.slice(-100);
      }
      
      this.saveData();
      
      /* Production code:
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${this.OPENWEATHER_API_KEY}&units=metric`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      this.currentWeather = {
        temperature: data.main.temp,
        humidity: data.main.humidity,
        precipitation: data.rain?.['1h'] || 0,
        visibility: (data.visibility || 10000) / 1000,
        windSpeed: data.wind.speed * 3.6,
        condition: this.mapWeatherCondition(data.weather[0].main),
        timestamp: Date.now()
      };
      */
    } catch (error) {
      console.error('Error fetching weather:', error);
    }
  }
  
  /**
   * Simulate weather data (for demo)
   */
  private simulateWeather(): WeatherCondition {
    const conditions: ('clear' | 'cloudy' | 'rain' | 'heavy_rain' | 'fog' | 'storm')[] = 
      ['clear', 'cloudy', 'rain', 'heavy_rain', 'fog', 'storm'];
    
    const hour = new Date().getHours();
    
    // Simulate monsoon season (June-September)
    const month = new Date().getMonth();
    const isMonsoon = month >= 5 && month <= 8;
    
    let condition: 'clear' | 'cloudy' | 'rain' | 'heavy_rain' | 'fog' | 'storm';
    
    if (isMonsoon) {
      // Higher chance of rain during monsoon
      const rand = Math.random();
      if (rand < 0.3) condition = 'rain';
      else if (rand < 0.5) condition = 'heavy_rain';
      else if (rand < 0.7) condition = 'cloudy';
      else condition = 'clear';
    } else {
      // Normal conditions
      const rand = Math.random();
      if (rand < 0.6) condition = 'clear';
      else if (rand < 0.85) condition = 'cloudy';
      else if (rand < 0.95) condition = 'rain';
      else condition = 'fog';
    }
    
    // Simulate fog in early morning
    if (hour >= 5 && hour <= 7 && Math.random() < 0.3) {
      condition = 'fog';
    }
    
    return {
      temperature: 25 + Math.random() * 15, // 25-40°C
      humidity: 50 + Math.random() * 40, // 50-90%
      precipitation: condition.includes('rain') ? Math.random() * 20 : 0,
      visibility: condition === 'fog' ? 0.5 + Math.random() * 2 : 5 + Math.random() * 10,
      windSpeed: Math.random() * 30, // 0-30 km/h
      condition,
      timestamp: Date.now()
    };
  }
  
  /**
   * Map OpenWeather condition to our categories
   */
  private mapWeatherCondition(condition: string): 'clear' | 'cloudy' | 'rain' | 'heavy_rain' | 'fog' | 'storm' {
    const lower = condition.toLowerCase();
    
    if (lower.includes('clear') || lower.includes('sun')) return 'clear';
    if (lower.includes('cloud')) return 'cloudy';
    if (lower.includes('drizzle') || lower.includes('light rain')) return 'rain';
    if (lower.includes('heavy') || lower.includes('thunderstorm')) return 'heavy_rain';
    if (lower.includes('fog') || lower.includes('mist')) return 'fog';
    if (lower.includes('storm')) return 'storm';
    
    return 'clear';
  }
  
  /**
   * Calculate weather impact on traffic
   */
  getWeatherImpact(): WeatherImpact | null {
    if (!this.currentWeather) {
      return null;
    }
    
    const coefficients = this.IMPACT_COEFFICIENTS[this.currentWeather.condition];
    const alerts: string[] = [];
    
    // Speed reduction
    let speedReductionFactor = coefficients.speed;
    
    // Additional reduction for poor visibility
    if (this.currentWeather.visibility < 1) {
      speedReductionFactor *= 0.6;
      alerts.push('⚠️ Severe visibility issue - Drive very slowly');
    } else if (this.currentWeather.visibility < 3) {
      speedReductionFactor *= 0.8;
      alerts.push('⚠️ Poor visibility - Exercise caution');
    }
    
    // Additional reduction for high wind
    if (this.currentWeather.windSpeed > 50) {
      speedReductionFactor *= 0.85;
      alerts.push('🌪️ Strong winds - Hold steering firmly');
    }
    
    // Temperature alerts
    if (this.currentWeather.temperature > 40) {
      alerts.push('🌡️ Extreme heat - Risk of tire blowouts');
    }
    
    // Precipitation alerts
    if (this.currentWeather.precipitation > 10) {
      alerts.push('🌧️ Heavy rainfall - Risk of flooding');
    } else if (this.currentWeather.precipitation > 5) {
      alerts.push('🌧️ Moderate rain - Roads may be slippery');
    }
    
    // Weather-specific alerts
    if (this.currentWeather.condition === 'storm') {
      alerts.push('⛈️ Thunderstorm - Avoid travel if possible');
    } else if (this.currentWeather.condition === 'fog') {
      alerts.push('🌫️ Fog - Use fog lights and maintain distance');
    }
    
    // Calculate recommended speed limit
    const baseSpeedLimit = 60; // km/h
    const recommendedSpeedLimit = Math.round(baseSpeedLimit * speedReductionFactor);
    
    return {
      speedReductionFactor,
      signalExtensionFactor: coefficients.signal,
      accidentRiskMultiplier: coefficients.accident,
      recommendedSpeedLimit,
      alerts
    };
  }
  
  /**
   * Get weather-adjusted signal timing
   */
  getAdjustedSignalTiming(baseGreenDuration: number, baseRedDuration: number): {
    adjustedGreen: number;
    adjustedRed: number;
    reason: string;
  } {
    const impact = this.getWeatherImpact();
    
    if (!impact) {
      return {
        adjustedGreen: baseGreenDuration,
        adjustedRed: baseRedDuration,
        reason: 'No weather data available'
      };
    }
    
    const adjustedGreen = Math.round(baseGreenDuration * impact.signalExtensionFactor);
    const adjustedRed = Math.round(baseRedDuration * impact.signalExtensionFactor);
    
    const condition = this.currentWeather?.condition || 'clear';
    const percentage = Math.round((impact.signalExtensionFactor - 1) * 100);
    
    let reason = 'Normal weather conditions';
    if (percentage > 0) {
      reason = `Extended by ${percentage}% due to ${condition} conditions`;
    }
    
    return {
      adjustedGreen,
      adjustedRed,
      reason
    };
  }
  
  /**
   * Get weather-adjusted route ETA
   */
  getAdjustedETA(baseETA: number, distance: number): {
    adjustedETA: number;
    delayMinutes: number;
    reason: string;
  } {
    const impact = this.getWeatherImpact();
    
    if (!impact) {
      return {
        adjustedETA: baseETA,
        delayMinutes: 0,
        reason: 'No weather data available'
      };
    }
    
    // ETA increases inversely to speed reduction
    const etaMultiplier = 1 / impact.speedReductionFactor;
    const adjustedETA = Math.round(baseETA * etaMultiplier);
    const delayMinutes = Math.round((adjustedETA - baseETA) / 60);
    
    const condition = this.currentWeather?.condition || 'clear';
    let reason = 'Normal weather conditions';
    
    if (delayMinutes > 0) {
      reason = `${delayMinutes} min delay expected due to ${condition}`;
    }
    
    return {
      adjustedETA,
      delayMinutes,
      reason
    };
  }
  
  /**
   * Get weather forecast (simulated for demo)
   */
  getWeatherForecast(hours: number = 6): WeatherForecast[] {
    const forecast: WeatherForecast[] = [];
    const currentHour = new Date().getHours();
    
    for (let i = 1; i <= hours; i++) {
      const hour = (currentHour + i) % 24;
      
      // Simulate forecast
      const condition = this.simulateWeather().condition;
      const temperature = 25 + Math.random() * 15;
      const precipitation = condition.includes('rain') ? Math.random() * 20 : 0;
      
      let trafficImpact: 'minimal' | 'moderate' | 'significant' | 'severe';
      if (condition === 'storm' || condition === 'heavy_rain') {
        trafficImpact = 'severe';
      } else if (condition === 'rain' || condition === 'fog') {
        trafficImpact = 'significant';
      } else if (condition === 'cloudy') {
        trafficImpact = 'moderate';
      } else {
        trafficImpact = 'minimal';
      }
      
      forecast.push({
        hour,
        condition,
        temperature,
        precipitation,
        trafficImpact
      });
    }
    
    return forecast;
  }
  
  /**
   * Check if travel is safe
   */
  isSafeToTravel(): {
    safe: boolean;
    recommendation: string;
    risk: 'low' | 'moderate' | 'high' | 'extreme';
  } {
    const impact = this.getWeatherImpact();
    
    if (!impact) {
      return {
        safe: true,
        recommendation: 'Weather data unavailable',
        risk: 'low'
      };
    }
    
    let safe = true;
    let recommendation = 'Safe to travel';
    let risk: 'low' | 'moderate' | 'high' | 'extreme' = 'low';
    
    if (impact.accidentRiskMultiplier >= 5.0) {
      safe = false;
      recommendation = 'Avoid travel - Extreme weather conditions';
      risk = 'extreme';
    } else if (impact.accidentRiskMultiplier >= 3.0) {
      recommendation = 'Travel with extreme caution - High accident risk';
      risk = 'high';
    } else if (impact.accidentRiskMultiplier >= 2.0) {
      recommendation = 'Exercise caution - Moderate weather impact';
      risk = 'moderate';
    }
    
    return { safe, recommendation, risk };
  }
  
  /**
   * Get current weather summary
   */
  getCurrentWeatherSummary(): string {
    if (!this.currentWeather) {
      return 'Weather data unavailable';
    }
    
    const condition = this.currentWeather.condition.replace('_', ' ').toUpperCase();
    const temp = Math.round(this.currentWeather.temperature);
    
    return `${condition} • ${temp}°C • Visibility: ${this.currentWeather.visibility.toFixed(1)}km`;
  }
  
  /**
   * Load data from storage
   */
  private loadData(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.currentWeather = data.currentWeather || null;
        this.weatherHistory = data.weatherHistory || [];
      }
    } catch (error) {
      console.error('Error loading weather data:', error);
    }
  }
  
  /**
   * Save data to storage
   */
  private saveData(): void {
    try {
      const data = {
        currentWeather: this.currentWeather,
        weatherHistory: this.weatherHistory
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving weather data:', error);
    }
  }
  
  /**
   * Start weather monitoring
   */
  private startWeatherMonitoring(): void {
    // Update weather every 10 minutes
    setInterval(() => {
      // In production, get user location and fetch real weather
      this.fetchCurrentWeather(12.9716, 77.5946); // Bangalore coordinates
    }, 10 * 60 * 1000);
    
    // Initial fetch
    this.fetchCurrentWeather(12.9716, 77.5946);
  }
  
  /**
   * Get statistics
   */
  getStatistics(): {
    currentCondition: string;
    avgTemperature: number;
    totalRainyHours: number;
    avgAccidentRisk: number;
  } {
    const avgTemp = this.weatherHistory.length > 0
      ? this.weatherHistory.reduce((sum, w) => sum + w.temperature, 0) / this.weatherHistory.length
      : 0;
    
    const rainyHours = this.weatherHistory.filter(w => 
      w.condition === 'rain' || w.condition === 'heavy_rain'
    ).length;
    
    const avgRisk = this.currentWeather
      ? this.IMPACT_COEFFICIENTS[this.currentWeather.condition].accident
      : 1.0;
    
    return {
      currentCondition: this.currentWeather?.condition || 'unknown',
      avgTemperature: Math.round(avgTemp),
      totalRainyHours: rainyHours,
      avgAccidentRisk: avgRisk
    };
  }
}
