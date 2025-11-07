import { API_CONFIG } from './config';

export class TomTomService {
  private apiKey: string;
  
  constructor() {
    this.apiKey = API_CONFIG.TOMTOM_API_KEY;
  }
  
  // Search for places using TomTom Search API
  async searchPlaces(query: string): Promise<any> {
    try {
      const url = API_CONFIG.TOMTOM_ENDPOINTS.SEARCH
        .replace('{query}', encodeURIComponent(query)) + 
        `?key=${this.apiKey}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error searching places:', error);
      throw error;
    }
  }
  
  // Geocode an address using TomTom Geocoding API
  async geocodeAddress(query: string): Promise<any> {
    try {
      const url = API_CONFIG.TOMTOM_ENDPOINTS.GEOCODING
        .replace('{query}', encodeURIComponent(query)) + 
        `?key=${this.apiKey}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error geocoding address:', error);
      throw error;
    }
  }
  
  // Reverse geocode coordinates using TomTom Reverse Geocoding API
  async reverseGeocode(lat: number, lon: number): Promise<any> {
    try {
      const url = API_CONFIG.TOMTOM_ENDPOINTS.REVERSE_GEOCODING
        .replace('{lat}', lat.toString())
        .replace('{lon}', lon.toString()) + 
        `?key=${this.apiKey}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      throw error;
    }
  }
  
  // Get route using TomTom Routing API
  async getRoute(locations: [number, number][]): Promise<any> {
    try {
      // Format locations as lat,lon:lat,lon:...
      const locationsStr = locations.map(loc => `${loc[0]},${loc[1]}`).join(':');
      
      const url = API_CONFIG.TOMTOM_ENDPOINTS.ROUTING
        .replace('{locations}', locationsStr) + 
        `?key=${this.apiKey}&traffic=true&routeType=fastest&travelMode=car&computeTravelTimeFor=all`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error getting route:', error);
      throw error;
    }
  }
  
  // Get traffic incidents using TomTom Traffic API
  async getTrafficIncidents(bounds: { topLeft: [number, number], bottomRight: [number, number] }): Promise<any> {
    try {
      const url = API_CONFIG.TOMTOM_ENDPOINTS.TRAFFIC_INCIDENTS + 
        `?key=${this.apiKey}` +
        `&bbox=${bounds.topLeft[1]},${bounds.bottomRight[0]},${bounds.bottomRight[1]},${bounds.topLeft[0]}` +
        `&projection=EPSG4326` +
        `&cluster=true`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error getting traffic incidents:', error);
      throw error;
    }
  }
  
  // Get traffic flow data using TomTom Traffic API
  async getTrafficFlow(point: [number, number]): Promise<any> {
    try {
      const url = API_CONFIG.TOMTOM_ENDPOINTS.TRAFFIC_FLOW + 
        `/absolute/10/json` +
        `?key=${this.apiKey}` +
        `&point=${point[0]},${point[1]}` +
        `&unit=KMPH`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error getting traffic flow:', error);
      throw error;
    }
  }
  
  // Search for EV charging stations
  async searchEVChargingStations(lat: number, lon: number, radius: number = 10000): Promise<any> {
    try {
      const url = API_CONFIG.TOMTOM_ENDPOINTS.EV_CHARGING_STATIONS + 
        `?key=${this.apiKey}` +
        `&lat=${lat}` +
        `&lon=${lon}` +
        `&radius=${radius}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error searching EV charging stations:', error);
      throw error;
    }
  }
  
  // Search for parking locations
  async searchParking(lat: number, lon: number, radius: number = 5000): Promise<any> {
    try {
      const url = `https://api.tomtom.com/search/2/categorySearch/parking.json` +
        `?key=${this.apiKey}` +
        `&lat=${lat}` +
        `&lon=${lon}` +
        `&radius=${radius}` +
        `&limit=20`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error searching parking:', error);
      throw error;
    }
  }
  
  // Get traffic flow tiles for visualization
  async getTrafficFlowSegment(bounds: { topLeft: [number, number], bottomRight: [number, number] }): Promise<any> {
    try {
      // This will sample multiple points in the area to get flow data
      const points: [number, number][] = [];
      const latStep = (bounds.topLeft[0] - bounds.bottomRight[0]) / 5;
      const lonStep = (bounds.bottomRight[1] - bounds.topLeft[1]) / 5;
      
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) {
          points.push([
            bounds.bottomRight[0] + (i * latStep),
            bounds.topLeft[1] + (j * lonStep)
          ]);
        }
      }
      
      const flowData = await Promise.all(
        points.map(point => this.getTrafficFlow(point).catch(() => null))
      );
      
      return flowData.filter(data => data !== null);
    } catch (error) {
      console.error('Error getting traffic flow segment:', error);
      throw error;
    }
  }
  
  // Submit user-reported incident (simulated - would need backend in production)
  async reportIncident(lat: number, lon: number, type: string, description: string): Promise<any> {
    // In production, this would POST to your backend which stores incidents
    console.log('Incident reported:', { lat, lon, type, description });
    return {
      success: true,
      message: 'Incident reported successfully',
      incident: { lat, lon, type, description, timestamp: new Date().toISOString() }
    };
  }
}