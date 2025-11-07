import { API_CONFIG } from './config';

/**
 * Mappls (MapmyIndia) Service
 * Best coverage for Indian cities including Tier 2/3 cities
 * Better local POI data for India
 */
export class MapplsService {
  private apiKey: string;
  
  constructor() {
    this.apiKey = API_CONFIG.MAPPLS_API_KEY;
  }
  
  /**
   * Get OAuth2 access token for Mappls APIs
   * Token expires after 24 hours
   * NOTE: Using API key directly due to CORS restrictions in browser
   */
  private async getAccessToken(): Promise<string> {
    // For browser environments, we use the REST API key directly
    // OAuth2 requires server-side implementation due to CORS
    return this.apiKey;
  }
  
  /**
   * Search places using Mappls Autosuggest API
   * Falls back to Nominatim (OpenStreetMap) for India if CORS issues
   */
  async searchPlaces(query: string): Promise<any> {
    try {
      // Try Mappls first (often has CORS issues in browser)
      const url = `${API_CONFIG.MAPPLS_ENDPOINTS.AUTOSUGGEST}?query=${encodeURIComponent(query)}`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.warn('Mappls search failed (CORS), using Nominatim fallback:', error);
      
      // Fallback to Nominatim (OpenStreetMap) - CORS-friendly
      return this.searchWithNominatim(query);
    }
  }
  
  /**
   * Fallback search using Nominatim (OpenStreetMap API)
   * Free, CORS-enabled, good coverage for India
   */
  private async searchWithNominatim(query: string): Promise<any> {
    try {
      // Add "India" to query for better results
      const searchQuery = query.toLowerCase().includes('india') ? query : `${query}, India`;
      
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5&addressdetails=1`;
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'AI-Traffic-Control-App/1.0'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Convert Nominatim format to Mappls-like format
      if (data && data.length > 0) {
        return {
          suggestedLocations: data.map((result: any) => ({
            latitude: parseFloat(result.lat),
            longitude: parseFloat(result.lon),
            lat: parseFloat(result.lat),
            lng: parseFloat(result.lon),
            placeName: result.display_name.split(',')[0],
            placeAddress: result.display_name,
            address: result.display_name,
            type: result.type,
            class: result.class
          }))
        };
      }
      
      return { suggestedLocations: [] };
    } catch (error) {
      console.error('Nominatim search also failed:', error);
      
      // Last resort: Return demo Indian locations if search term matches
      return this.getDemoLocationFallback(query);
    }
  }
  
  /**
   * Demo location fallback for common Indian cities
   */
  private getDemoLocationFallback(query: string): any {
    const lowerQuery = query.toLowerCase();
    
    const demoLocations: { [key: string]: { lat: number; lon: number; name: string } } = {
      'bangalore': { lat: 12.9716, lon: 77.5946, name: 'Bangalore, Karnataka, India' },
      'bengaluru': { lat: 12.9716, lon: 77.5946, name: 'Bengaluru, Karnataka, India' },
      'delhi': { lat: 28.6139, lon: 77.2090, name: 'Delhi, India' },
      'mumbai': { lat: 19.0760, lon: 72.8777, name: 'Mumbai, Maharashtra, India' },
      'chennai': { lat: 13.0827, lon: 80.2707, name: 'Chennai, Tamil Nadu, India' },
      'hyderabad': { lat: 17.3850, lon: 78.4867, name: 'Hyderabad, Telangana, India' },
      'pune': { lat: 18.5204, lon: 73.8567, name: 'Pune, Maharashtra, India' },
      'kolkata': { lat: 22.5726, lon: 88.3639, name: 'Kolkata, West Bengal, India' },
      'whitefield': { lat: 12.9698, lon: 77.7500, name: 'Whitefield, Bangalore, India' },
      'koramangala': { lat: 12.9352, lon: 77.6245, name: 'Koramangala, Bangalore, India' },
      'indiranagar': { lat: 12.9719, lon: 77.6412, name: 'Indiranagar, Bangalore, India' },
      'electronic city': { lat: 12.8456, lon: 77.6603, name: 'Electronic City, Bangalore, India' },
      'mg road': { lat: 12.9716, lon: 77.5946, name: 'MG Road, Bangalore, India' },
      'silk board': { lat: 12.9176, lon: 77.6227, name: 'Silk Board, Bangalore, India' },
      'khammam': { lat: 17.2473, lon: 80.1514, name: 'Khammam, Telangana, India' },
      'warangal': { lat: 17.9689, lon: 79.5941, name: 'Warangal, Telangana, India' },
      'vijayawada': { lat: 16.5062, lon: 80.6480, name: 'Vijayawada, Andhra Pradesh, India' },
      'visakhapatnam': { lat: 17.6868, lon: 83.2185, name: 'Visakhapatnam, Andhra Pradesh, India' },
      'vizag': { lat: 17.6868, lon: 83.2185, name: 'Visakhapatnam, Andhra Pradesh, India' }
    };
    
    // Check if query matches any demo location
    for (const [key, value] of Object.entries(demoLocations)) {
      if (lowerQuery.includes(key)) {
        return {
          suggestedLocations: [{
            latitude: value.lat,
            longitude: value.lon,
            lat: value.lat,
            lng: value.lon,
            placeName: value.name.split(',')[0],
            placeAddress: value.name,
            address: value.name
          }]
        };
      }
    }
    
    // No match found
    return { suggestedLocations: [] };
  }
  
  /**
   * Get route with traffic using Mappls Routing API
   */
  async getRoute(locations: [number, number][], options: any = {}): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.ROUTE_ADV.replace('{api_key}', this.apiKey);
      
      // Format: lat1,lng1;lat2,lng2
      const coordinates = locations.map(loc => `${loc[0]},${loc[1]}`).join(';');
      
      const params = new URLSearchParams({
        start: `${locations[0][0]},${locations[0][1]}`,
        destination: `${locations[locations.length - 1][0]},${locations[locations.length - 1][1]}`,
        alternatives: options.alternatives || 'true',
        steps: 'true',
        overview: 'full',
        geometries: 'polyline',
        traffic_info: 'true',
        ...options,
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting route (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Reverse geocode coordinates to get address
   */
  async reverseGeocode(lat: number, lon: number): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.REVERSE_GEOCODE
        .replace('{api_key}', this.apiKey);
      
      const params = new URLSearchParams({
        lat: lat.toString(),
        lng: lon.toString(),
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error reverse geocoding (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Find nearby places (parking, charging stations, etc.)
   */
  async searchNearby(lat: number, lon: number, keywords: string, radius: number = 5000): Promise<any> {
    try {
      const token = await this.getAccessToken();
      const url = API_CONFIG.MAPPLS_ENDPOINTS.NEARBY;
      
      const params = new URLSearchParams({
        keywords: keywords,
        refLocation: `${lat},${lon}`,
        radius: radius.toString(),
      });
      
      const response = await fetch(`${url}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error searching nearby (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Get distance matrix between multiple locations
   */
  async getDistanceMatrix(sources: [number, number][], destinations: [number, number][]): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.DISTANCE_MATRIX
        .replace('{api_key}', this.apiKey);
      
      const sourcesStr = sources.map(loc => `${loc[0]},${loc[1]}`).join(';');
      const destStr = destinations.map(loc => `${loc[0]},${loc[1]}`).join(';');
      
      const params = new URLSearchParams({
        sources: sourcesStr,
        destinations: destStr,
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting distance matrix (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Get distance matrix with ETA (traffic-aware)
   */
  async getDistanceMatrixETA(sources: [number, number][], destinations: [number, number][]): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.DISTANCE_MATRIX_ETA
        .replace('{api_key}', this.apiKey);
      
      const sourcesStr = sources.map(loc => `${loc[0]},${loc[1]}`).join(';');
      const destStr = destinations.map(loc => `${loc[0]},${loc[1]}`).join(';');
      
      const params = new URLSearchParams({
        sources: sourcesStr,
        destinations: destStr,
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting distance matrix ETA (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Get elevation data for location(s)
   */
  async getElevation(locations: [number, number][]): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.ELEVATION
        .replace('{api_key}', this.apiKey);
      
      const locationsStr = locations.map(loc => `${loc[0]},${loc[1]}`).join('|');
      
      const params = new URLSearchParams({
        locations: locationsStr,
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting elevation (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Find POIs along a route
   */
  async getPOIAlongRoute(path: [number, number][], category: string, buffer: number = 200): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.POI_ALONG_ROUTE
        .replace('{api_key}', this.apiKey);
      
      const pathStr = path.map(loc => `${loc[0]},${loc[1]}`).join(';');
      
      const params = new URLSearchParams({
        path: pathStr,
        category: category,
        buffer: buffer.toString(),
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting POI along route (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Snap GPS points to nearest road
   */
  async snapToRoad(points: [number, number][]): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.SNAP_TO_ROAD
        .replace('{api_key}', this.apiKey);
      
      const pointsStr = points.map(p => `${p[0]},${p[1]}`).join(';');
      
      const params = new URLSearchParams({
        points: pointsStr,
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error snapping to road (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Get route ETA with traffic
   */
  async getRouteETA(start: [number, number], end: [number, number]): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.ROUTE_ETA
        .replace('{api_key}', this.apiKey);
      
      const params = new URLSearchParams({
        start: `${start[0]},${start[1]}`,
        end: `${end[0]},${end[1]}`,
      });
      
      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting route ETA (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Text search for places
   */
  async textSearch(query: string): Promise<any> {
    try {
      const token = await this.getAccessToken();
      const url = API_CONFIG.MAPPLS_ENDPOINTS.TEXT_SEARCH;
      
      const params = new URLSearchParams({
        query: query,
      });
      
      const response = await fetch(`${url}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error in text search (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Get place details by eLoc
   */
  async getPlaceDetail(eLoc: string): Promise<any> {
    try {
      const token = await this.getAccessToken();
      const url = API_CONFIG.MAPPLS_ENDPOINTS.PLACE_DETAIL;
      
      const params = new URLSearchParams({
        place_id: eLoc,
      });
      
      const response = await fetch(`${url}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting place detail (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Geocode address to coordinates
   */
  async geocode(address: string): Promise<any> {
    try {
      const token = await this.getAccessToken();
      const url = API_CONFIG.MAPPLS_ENDPOINTS.GEOCODE;
      
      const params = new URLSearchParams({
        address: address,
      });
      
      const response = await fetch(`${url}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error geocoding (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Standardize address format
   */
  async standardizeAddress(address: string): Promise<any> {
    try {
      const token = await this.getAccessToken();
      const url = API_CONFIG.MAPPLS_ENDPOINTS.ADDRESS_STANDARDIZATION;
      
      const params = new URLSearchParams({
        address: address,
      });
      
      const response = await fetch(`${url}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error standardizing address (Mappls):', error);
      throw error;
    }
  }
  
  /**
   * Get still map image URL
   */
  getStillMapImageURL(center: [number, number], zoom: number = 15, width: number = 400, height: number = 400, markers?: [number, number][]): string {
    let url = API_CONFIG.MAPPLS_ENDPOINTS.STILL_MAP_IMAGE
      .replace('{api_key}', this.apiKey);
    
    url += `?center=${center[0]},${center[1]}&zoom=${zoom}&size=${width}x${height}`;
    
    if (markers && markers.length > 0) {
      const markersStr = markers.map(m => `${m[0]},${m[1]}`).join('|');
      url += `&markers=${markersStr}`;
    }
    
    return url;
  }
  
  /**
   * Get list of available map styles
   */
  async getMapStyles(): Promise<any> {
    try {
      const url = API_CONFIG.MAPPLS_ENDPOINTS.LIST_STYLES
        .replace('{api_key}', this.apiKey);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting map styles (Mappls):', error);
      throw error;
    }
  }
}
