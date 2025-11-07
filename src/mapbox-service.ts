import { API_CONFIG } from './config';

/**
 * Mapbox Service for Routing (Better CORS support than Mappls/TomTom)
 * Free tier: 100,000 requests/month
 */
export class MapboxService {
  private apiKey: string;
  
  constructor() {
    this.apiKey = API_CONFIG.MAPBOX_API_KEY;
  }
  
  /**
   * Get directions with traffic using Mapbox Directions API
   * @param coordinates Array of [lon, lat] pairs
   * @param options Routing options
   */
  async getDirections(
    coordinates: [number, number][],
    options: {
      alternatives?: boolean;
      steps?: boolean;
      geometries?: 'geojson' | 'polyline' | 'polyline6';
      overview?: 'full' | 'simplified' | 'false';
      annotations?: string[];
    } = {}
  ): Promise<any> {
    try {
      // Mapbox uses [lon, lat] format
      const coords = coordinates.map(coord => `${coord[1]},${coord[0]}`).join(';');
      
      const params = new URLSearchParams({
        access_token: this.apiKey,
        alternatives: options.alternatives !== false ? 'true' : 'false',
        steps: options.steps !== false ? 'true' : 'false',
        geometries: options.geometries || 'geojson',
        overview: options.overview || 'full',
        annotations: options.annotations?.join(',') || 'duration,distance,speed,congestion'
      });
      
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coords}?${params}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting directions (Mapbox):', error);
      throw error;
    }
  }
  
  /**
   * Get route with turn-by-turn directions
   */
  async getRoute(start: [number, number], end: [number, number], alternatives = true): Promise<any> {
    return this.getDirections([start, end], {
      alternatives,
      steps: true,
      geometries: 'geojson',
      overview: 'full',
      annotations: ['duration', 'distance', 'speed', 'congestion']
    });
  }
  
  /**
   * Get multiple route alternatives
   */
  async getRouteAlternatives(start: [number, number], end: [number, number]): Promise<any> {
    return this.getRoute(start, end, true);
  }
}
