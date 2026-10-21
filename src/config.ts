// API Configuration
//
// SECURITY: keys come from environment variables (see .env.example), NOT hardcoded.
// Vite exposes only vars prefixed with VITE_ to the browser. Create a local .env
// (git-ignored) from .env.example and put your keys there.
//
// NOTE: a browser app cannot truly hide a secret. MAPPLS_CLIENT_SECRET in
// particular should be used only via a server-side token proxy in production
// (e.g. the TraffixAI backend), never shipped to the client. The value below is
// read from env purely so local dev keeps working.
const env = import.meta.env as Record<string, string | undefined>;

function requireKey(name: string): string {
  const v = env[name];
  if (!v) {
    console.warn(`[config] missing ${name} — set it in your .env file`);
  }
  return v ?? '';
}

export const API_CONFIG = {
  // TomTom API Key
  TOMTOM_API_KEY: requireKey('VITE_TOMTOM_API_KEY'),

  // Mapbox API Key
  MAPBOX_API_KEY: requireKey('VITE_MAPBOX_API_KEY'),

  // Mappls (MapmyIndia) API Keys - Sign up at https://apis.mappls.com/
  MAPPLS_API_KEY: requireKey('VITE_MAPPLS_API_KEY'),       // REST API Key
  MAPPLS_CLIENT_ID: requireKey('VITE_MAPPLS_CLIENT_ID'),   // Client ID
  MAPPLS_CLIENT_SECRET: requireKey('VITE_MAPPLS_CLIENT_SECRET'), // Client Secret (dev only)

  // TraffixAI backend (the control brain) — live junction data lives here.
  TRAFFIXAI_API: env['VITE_TRAFFIXAI_API'] ?? 'http://localhost:8000',

  // TomTom API Endpoints
  TOMTOM_ENDPOINTS: {
    // Map Display API
    MAP_DISPLAY: 'https://api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png',
    
    // Search API
    SEARCH: 'https://api.tomtom.com/search/2/search/{query}.json',
    
    // Geocoding API
    GEOCODING: 'https://api.tomtom.com/search/2/geocode/{query}.json',
    
    // Reverse Geocoding API
    REVERSE_GEOCODING: 'https://api.tomtom.com/search/2/reverseGeocode/{lat},{lon}.json',
    
    // Routing API
    ROUTING: 'https://api.tomtom.com/routing/1/calculateRoute/{locations}/json',
    
    // Traffic API
    TRAFFIC_INCIDENTS: 'https://api.tomtom.com/traffic/services/4/incidentDetails',
    TRAFFIC_FLOW: 'https://api.tomtom.com/traffic/services/4/flowSegmentData',
    
    // EV Charging Stations API
    EV_CHARGING_STATIONS: 'https://api.tomtom.com/search/2/categorySearch/EV-charging-station.json',
  },
  
  // Mapbox API Endpoints
  MAPBOX_ENDPOINTS: {
    // Directions API (with Traffic)
    DIRECTIONS: 'https://api.mapbox.com/directions/v5/mapbox/driving-traffic/{coordinates}',
    
    // Matrix API
    MATRIX: 'https://api.mapbox.com/directions-matrix/v1/mapbox/driving/{coordinates}',
    
    // Traffic Vector Tiles
    TRAFFIC_TILES: 'https://api.mapbox.com/v4/mapbox.traffic-vectors/{z}/{x}/{y}.vector.pbf',
    
    // Map Tiles
    MAP_TILES: 'https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}',
  },
  
  // Mappls (MapmyIndia) API Endpoints - Best for India
  MAPPLS_ENDPOINTS: {
    // Map Tiles & Display
    MAP_TILES: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/still_map_tile',
    RASTER_TILES: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/raster/{z}/{x}/{y}',
    VECTOR_TILES: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/vector/{z}/{x}/{y}',
    TERRAIN_TILES: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/terrain/{z}/{x}/{y}',
    REGIONAL_MAP_TILE: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/map/{z}/{x}/{y}',
    REGIONAL_MAP_RETINA_TILE: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/map_retina/{z}/{x}/{y}',
    STILL_MAP_IMAGE: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/still_image',
    TRAVELED_ROUTE_IMAGE: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/traveled_route',
    
    // Search APIs
    AUTOSUGGEST: 'https://atlas.mappls.com/api/places/search/json',
    TEXT_SEARCH: 'https://atlas.mappls.com/api/places/textsearch/json',
    NEARBY: 'https://atlas.mappls.com/api/places/nearby/json',
    PLACE_DETAIL: 'https://atlas.mappls.com/api/places/detail',
    ELOC_MARKER: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/eloc',
    
    // Geocoding APIs
    GEOCODE: 'https://atlas.mappls.com/api/places/geocode',
    REVERSE_GEOCODE: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/rev_geocode',
    ADDRESS_STANDARDIZATION: 'https://atlas.mappls.com/api/places/address/standardize',
    
    // Routing APIs
    ROUTE_ADV: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/route_adv/driving',
    ROUTE_ETA: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/route_eta',
    DISTANCE_MATRIX: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/distance_matrix/driving',
    DISTANCE_MATRIX_ETA: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/distance_matrix_eta/driving',
    POI_ALONG_ROUTE: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/poi_along_route',
    
    // Utility APIs
    SNAP_TO_ROAD: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/snapToRoad',
    ELEVATION: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/elevation',
    
    // SDK Initialization
    INTERACTIVE_JS_SDK: 'https://apis.mappls.com/advancedmaps/api/{api_key}/map_sdk',
    VECTOR_MAP_JS_SDK: 'https://apis.mappls.com/advancedmaps/api/{api_key}/map_sdk_plugins',
    VECTOR_KEYGEN: 'https://atlas.mappls.com/api/security/api/vector-token',
    
    // Session Management
    UPDATE_SESSIONS: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/session_update',
    
    // Traffic API (if available)
    TRAFFIC: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/traffic',
    
    // List Styles
    LIST_STYLES: 'https://apis.mappls.com/advancedmaps/v1/{api_key}/styles/list'
  }
};