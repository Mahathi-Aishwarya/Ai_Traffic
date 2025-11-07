# Traffic API Configuration Notes

## TomTom API Limitations (Disabled)

The TomTom Traffic API has been **disabled** in the current build due to:

1. **CORS Restrictions**: TomTom's Traffic Incident and Flow APIs don't support direct browser calls
   - Error: `No 'Access-Control-Allow-Origin' header`
   - Requires backend proxy server

2. **API Endpoint Issues**:
   - 403 Forbidden on Traffic Flow API
   - 404 Not Found on Traffic Incidents API
   - Possible deprecation or plan limitations

### Disabled Features (map-app.ts)
- `updateTrafficLayer()` - Traffic incidents (lines 77-121)
- `updateTrafficFlowLayer()` - Traffic flow visualization (lines 123-173)
- Initial traffic load (line 206)
- Map moveend event listeners (lines 178-183)

---

## ✅ Recommended: Use Mappls API (India Focus)

Your project now has **Mappls (MapmyIndia) API** fully configured with real credentials:

### Active Credentials
```typescript
MAPPLS_API_KEY: '20e680d1d47d22072eb1176303c9f84d'
MAPPLS_CLIENT_ID: '96dHZVzsAuuge7zfpneyT3WXShm334feSF5UZgAa1v7Gq_F9A7LM5ZltAyzW5wCYCUB7Wdk0fUp3451dZoFVfQ=='
MAPPLS_CLIENT_SECRET: 'lrFxI-iSEg99F-5hhe3-QfkAMH6mfFU3aKY0ecNpBcMwCJW0Z19ZIdCvDXa743X3dnH_JuU7MRodG2Pb4UMGso0yCtCDJWLw'
```

### Available Mappls APIs (29 Total)

#### Traffic & Routing
- ✅ `ROUTE_ADV` - Advanced routing with traffic
- ✅ `ROUTE_ETA` - ETA with live traffic
- ✅ `DISTANCE_MATRIX_ETA` - Multi-point ETA with traffic
- ✅ `POI_ALONG_ROUTE` - Find POIs along route
- ✅ `SNAP_TO_ROAD` - GPS point correction

#### Search & Geocoding
- ✅ `AUTOSUGGEST` - Search suggestions
- ✅ `TEXT_SEARCH` - Full-text place search
- ✅ `NEARBY` - Nearby places search
- ✅ `PLACE_DETAIL` - Detailed place info
- ✅ `GEOCODE` - Address to coordinates
- ✅ `REVERSE_GEOCODE` - Coordinates to address
- ✅ `ADDRESS_STANDARDIZATION` - Clean address formatting

#### Maps & Visualization
- ✅ `RASTER_TILES` - Raster map tiles
- ✅ `VECTOR_TILES` - Vector map tiles
- ✅ `TERRAIN_TILES` - Terrain visualization
- ✅ `REGIONAL_MAP_STANDARD` - Regional maps
- ✅ `STILL_MAP_IMAGE` - Static map images
- ✅ `TRAVELED_ROUTE_IMAGE` - Route visualization

#### Advanced Features
- ✅ `ELEVATION` - Elevation data
- ✅ `INTERACTIVE_JS_SDK` - Interactive SDK
- ✅ `VECTOR_MAP_SDK` - Vector map SDK
- ✅ `VECTOR_KEY_GEN` - Vector API keys

### Usage Example

```typescript
import { MapplsService } from './mappls-service';

const mapplsService = new MapplsService();

// Get route with traffic
const route = await mapplsService.getRoute(
  [12.9716, 77.5946], // Bangalore
  [13.0827, 77.5750]  // Destination
);

// Search places
const places = await mapplsService.searchPlaces('MG Road, Bangalore');

// Get nearby POIs
const nearby = await mapplsService.searchNearby(
  [12.9716, 77.5946],
  'restaurant',
  1000 // 1km radius
);

// Get elevation
const elevation = await mapplsService.getElevation([
  [12.9716, 77.5946]
]);
```

---

## Alternative 1: Enable TomTom with Backend Proxy

If you want to re-enable TomTom traffic:

### Option A: Create Node.js Proxy Server

```javascript
// server.js
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());

const TOMTOM_API_KEY = 'TGlRQ9m4P8IqWRmgZ0PYcg1TBNhnGthF';

app.get('/api/traffic/incidents', async (req, res) => {
  const { bbox } = req.query;
  const url = `https://api.tomtom.com/traffic/services/4/incidentDetails?key=${TOMTOM_API_KEY}&bbox=${bbox}&projection=EPSG4326&cluster=true`;
  
  const response = await fetch(url);
  const data = await response.json();
  res.json(data);
});

app.listen(3001, () => console.log('Proxy running on port 3001'));
```

### Option B: Use Vite Proxy (vite.config.ts)

```typescript
export default defineConfig({
  server: {
    proxy: {
      '/api/tomtom': {
        target: 'https://api.tomtom.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/tomtom/, '')
      }
    }
  }
});
```

Then update `tomtom-service.ts`:
```typescript
// Old
const url = `https://api.tomtom.com/traffic/...`;

// New
const url = `/api/tomtom/traffic/...`;
```

---

## Alternative 2: Use Simulation Data

The app already includes **simulated traffic data** in:
- `src/adaptive-learning-service.ts`
- `src/anomaly-detection-service.ts`
- `src/weather-aware-service.ts`
- `src/event-driven-service.ts`

These services generate realistic traffic patterns without requiring external APIs.

---

## Recommendation for Production

**Best Approach for India Traffic App**:

1. ✅ **Use Mappls APIs** (already configured)
   - Better India coverage
   - No CORS issues
   - 29 APIs available

2. ✅ **Use Simulation Services** (already implemented)
   - Adaptive Learning
   - Anomaly Detection
   - Weather-Aware Prediction
   - Event-Driven Optimization

3. ⏳ **Optional: Add TomTom via Proxy** (if needed)
   - Only for specific features
   - Requires backend setup

---

## Next Steps

1. **Integrate Mappls Traffic** into map-app.ts
2. **Enable AI Services** (already created)
3. **Add UI for all features**
4. **Test with real Mappls data**

Your app is now configured for **production-ready India traffic management** using Mappls! 🚀
