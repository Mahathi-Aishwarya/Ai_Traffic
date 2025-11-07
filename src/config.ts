// API Configuration
export const API_CONFIG = {
  // TomTom API Key
  TOMTOM_API_KEY: 'TGlRQ9m4P8IqWRmgZ0PYcg1TBNhnGthF',
  
  // Mapbox API Key
  MAPBOX_API_KEY: 'pk.eyJ1IjoieWVzaGgiLCJhIjoiY21oaXBoN2kyMHZxbzJsc2hmOHBveTZmaCJ9.DkNrgvhMh1VSxZAIrHWSjA',
  
  // Mappls (MapmyIndia) API Keys - Sign up at https://apis.mappls.com/
  MAPPLS_API_KEY: '20e680d1d47d22072eb1176303c9f84d', // REST API Key
  MAPPLS_CLIENT_ID: '96dHZVzsAuuge7zfpneyT3WXShm334feSF5UZgAa1v7Gq_F9A7LM5ZltAyzW5wCYCUB7Wdk0fUp3451dZoFVfQ==', // Client ID
  MAPPLS_CLIENT_SECRET: 'lrFxI-iSEg99F-5hhe3-QfkAMH6mfFU3aKY0ecNpBcMwCJW0Z19ZIdCvDXa743X3dnH_JuU7MRodG2Pb4UMGso0yCtCDJWLw', // Client Secret
  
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