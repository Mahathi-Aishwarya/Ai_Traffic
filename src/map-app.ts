import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { API_CONFIG } from './config'
import { TomTomService } from './tomtom-service'
import { MapplsService } from './mappls-service'
import { AdaptiveLearningService } from './adaptive-learning-service'
import { DynamicPricingService } from './dynamic-pricing-service'
import { WeatherAwareService } from './weather-aware-service'
import { AnomalyDetectionService } from './anomaly-detection-service'
import { EventDrivenService } from './event-driven-service'
import { Geolocation } from '@capacitor/geolocation'

// Create custom marker icon
const customIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Delete the default icon URLs that cause issues with Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export function createMapApp() {
  // Initialize services
  const tomtomService = new TomTomService();
  const mapplsService = new MapplsService();
  const adaptiveLearning = new AdaptiveLearningService();
  const dynamicPricing = new DynamicPricingService();
  const weatherAware = new WeatherAwareService();
  const anomalyDetection = new AnomalyDetectionService();
  const eventDriven = new EventDrivenService();
  
  // Create the map centered at a default location (will be replaced by user's location)
  const map = L.map('map', {
    zoomControl: false // We'll add our own zoom control
  }).setView([20.5937, 78.9629], 5); // India center view

  // Store user location marker globally
  let userLocationMarker: L.Marker | null = null;
  let routeLayer: L.Polyline | null = null;
  let trafficIncidentsLayer = new L.LayerGroup();
  let trafficFlowLayer = new L.LayerGroup();
  let parkingMarkersLayer = new L.LayerGroup();
  let evChargingLayer = new L.LayerGroup();
  let geofenceLayer = new L.LayerGroup();
  
  map.addLayer(trafficIncidentsLayer);
  map.addLayer(trafficFlowLayer);
  map.addLayer(parkingMarkersLayer);
  map.addLayer(evChargingLayer);
  map.addLayer(geofenceLayer);

  // Add zoom control
  L.control.zoom({
    position: 'topright'
  }).addTo(map);

  // Add scale control
  L.control.scale({
    position: 'bottomleft',
    imperial: true,
    metric: true
  }).addTo(map);

  // Add OpenStreetMap tiles
  const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  
  // Add satellite view layer
  const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
  });

  // Add TomTom base layer (uses the Map Display API tiles)
  const tomtomLayer = L.tileLayer(API_CONFIG.TOMTOM_ENDPOINTS.MAP_DISPLAY + `?key=${API_CONFIG.TOMTOM_API_KEY}`, {
    attribution: '&copy; TomTom',
    maxZoom: 22
  });

  // Custom traffic visualization function
  async function updateTrafficLayer() {
    const bounds = map.getBounds();
    const topLeft: [number, number] = [bounds.getNorth(), bounds.getWest()];
    const bottomRight: [number, number] = [bounds.getSouth(), bounds.getEast()];
    
    try {
      const trafficData = await tomtomService.getTrafficIncidents({ topLeft, bottomRight });
      
      // Clear existing traffic markers
      trafficIncidentsLayer.clearLayers();
      
      if (trafficData && trafficData.incidents) {
        trafficData.incidents.forEach((incident: any) => {
          const { from, to } = incident.geometry;
          
          // Draw red line for traffic incidents
          const points: [number, number][] = [];
          if (from) points.push([from.latitude, from.longitude]);
          if (to) points.push([to.latitude, to.longitude]);
          
          if (points.length > 0) {
            const trafficLine = L.polyline(points, {
              color: '#FF0000',  // Red like Google Maps
              weight: 6,
              opacity: 0.8
            });
            
            const severity = incident.properties?.magnitude || 'unknown';
            const delay = incident.properties?.delay || 0;
            
            trafficLine.bindPopup(`
              <b>Traffic Incident</b><br>
              Severity: ${severity}<br>
              Delay: ${Math.round(delay / 60)} min
            `);
            
            trafficIncidentsLayer.addLayer(trafficLine);
          }
        });
      }
    } catch (error) {
      console.error('Error loading traffic:', error);
    }
  }
  
  // Traffic Flow Visualization - Color-coded roads
  async function updateTrafficFlowLayer() {
    const bounds = map.getBounds();
    const topLeft: [number, number] = [bounds.getNorth(), bounds.getWest()];
    const bottomRight: [number, number] = [bounds.getSouth(), bounds.getEast()];
    
    try {
      const flowDataArray = await tomtomService.getTrafficFlowSegment({ topLeft, bottomRight });
      
      // Clear existing flow visualization
      trafficFlowLayer.clearLayers();
      
      flowDataArray.forEach((flowData: any) => {
        if (flowData && flowData.flowSegmentData) {
          const { coordinates, currentSpeed, freeFlowSpeed } = flowData.flowSegmentData;
          
          if (!coordinates) return;
          
          // Calculate congestion level
          const speedRatio = currentSpeed / freeFlowSpeed;
          let color = '#00A000'; // Green - smooth traffic
          let congestionLevel = 'Smooth';
          
          if (speedRatio < 0.3) {
            color = '#FF0000'; // Red - heavy traffic
            congestionLevel = 'Heavy';
          } else if (speedRatio < 0.7) {
            color = '#FFA500'; // Orange - moderate traffic
            congestionLevel = 'Moderate';
          }
          
          // Draw flow segment
          const points = coordinates.map((coord: any) => [coord.latitude, coord.longitude]);
          const flowLine = L.polyline(points, {
            color: color,
            weight: 5,
            opacity: 0.7
          });
          
          flowLine.bindPopup(`
            <b>Traffic Flow</b><br>
            Status: <span style="color: ${color}; font-weight: bold;">${congestionLevel}</span><br>
            Current Speed: ${currentSpeed} km/h<br>
            Free Flow Speed: ${freeFlowSpeed} km/h<br>
            Congestion: ${Math.round((1 - speedRatio) * 100)}%
          `);
          
          trafficFlowLayer.addLayer(flowLine);
        }
      });
    } catch (error) {
      console.error('Error loading traffic flow:', error);
    }
  }

  // Update traffic when map moves
  // Disabled TomTom traffic due to CORS/API restrictions - using Mappls/simulation instead
  // map.on('moveend', () => {
  //   updateTrafficLayer();
  //   if (map.getZoom() >= 12) {  // Only show flow at higher zoom levels
  //     updateTrafficFlowLayer();
  //   }
  // });

  // Add layer control
  const baseLayers = {
    "OpenStreetMap": osmLayer,
    "Satellite": satelliteLayer,
    "TomTom": tomtomLayer
  };
  
  // Add overlay control including traffic
  const overlays = {
    'Traffic Incidents (Red)': trafficIncidentsLayer,
    'Traffic Flow (Color-Coded)': trafficFlowLayer,
    'Parking Locations': parkingMarkersLayer,
    'EV Charging Stations': evChargingLayer,
    'Geofence Zones': geofenceLayer
  };

  L.control.layers(baseLayers, overlays).addTo(map);
  
  // Load initial traffic data
  // Disabled TomTom traffic due to CORS/API restrictions
  // updateTrafficLayer();

  // Handle search functionality
  const searchButton = document.getElementById('search-button');
  const searchInput = document.getElementById('search-input') as HTMLInputElement;

  if (searchButton && searchInput) {
    searchButton.addEventListener('click', () => {
      const query = searchInput.value;
      if (query) {
        handleSearch(query, map);
      }
    });

    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const query = searchInput.value;
        if (query) {
          handleSearch(query, map);
        }
      }
    });
  }

  // Handle my location button
  const myLocationButton = document.getElementById('my-location');
  if (myLocationButton) {
    myLocationButton.addEventListener('click', async () => {
      try {
        // Try to get location using Capacitor Geolocation first (for mobile)
        const coordinates = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
        
        const { latitude, longitude } = coordinates.coords;
        map.setView([latitude, longitude], 15);
        
        // Remove existing user location marker if present
        if (userLocationMarker) {
          map.removeLayer(userLocationMarker);
        }
        
        // Create blue pulsing circle for user location
        const userIcon = L.divIcon({
          className: 'user-location-marker',
          html: '<div class="pulse"></div>',
          iconSize: [20, 20]
        });
        
        // Add new user location marker
        userLocationMarker = L.marker([latitude, longitude], { icon: userIcon }).addTo(map);
        userLocationMarker.bindPopup("<b>Your Location</b><br>Lat: " + latitude.toFixed(6) + "<br>Lng: " + longitude.toFixed(6)).openPopup();
        
        // Store reference for routing
        (map as any).userLocationMarker = userLocationMarker;
      } catch (error) {
        console.error("Error getting location with Capacitor:", error);
        
        // Show a more informative message when Capacitor fails
        console.log("Capacitor geolocation failed, falling back to browser geolocation");
        
        // Fallback to browser geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const { latitude, longitude } = position.coords;
              map.setView([latitude, longitude], 15);
              
              // Remove existing user location marker if present
              if (userLocationMarker) {
                map.removeLayer(userLocationMarker);
              }
              
              // Create blue pulsing circle for user location
              const userIcon = L.divIcon({
                className: 'user-location-marker',
                html: '<div class="pulse"></div>',
                iconSize: [20, 20]
              });
              
              // Add new user location marker
              userLocationMarker = L.marker([latitude, longitude], { icon: userIcon }).addTo(map);
              userLocationMarker.bindPopup("<b>Your Location</b><br>Lat: " + latitude.toFixed(6) + "<br>Lng: " + longitude.toFixed(6)).openPopup();
              
              // Store reference for routing
              (map as any).userLocationMarker = userLocationMarker;
            },
            (error) => {
              console.error("Error getting location with browser API:", error);
              
              // More specific error messages
              let errorMessage = "Unable to get your location. ";
              if (error.code === 1) {
                errorMessage += "Please allow location access in your browser settings. Click the location icon in your browser's address bar to grant permission.";
              } else if (error.code === 2) {
                errorMessage += "Location information is unavailable. Please check if location services are enabled on your device.";
              } else if (error.code === 3) {
                errorMessage += "Location request timed out. This may happen if your device has poor GPS signal. Using default location (Bangalore).";
                
                // Use default location (Bangalore) on timeout
                const defaultLat = 12.9716;
                const defaultLng = 77.5946;
                
                map.setView([defaultLat, defaultLng], 13);
                
                if (userLocationMarker) {
                  map.removeLayer(userLocationMarker);
                }
                
                const userIcon = L.divIcon({
                  className: 'user-location-marker',
                  html: '<div class="pulse"></div>',
                  iconSize: [20, 20]
                });
                
                userLocationMarker = L.marker([defaultLat, defaultLng], { icon: userIcon }).addTo(map);
                userLocationMarker.bindPopup("<b>Default Location (Bangalore)</b><br>Enable GPS/location services for accurate location").openPopup();
                
                (map as any).userLocationMarker = userLocationMarker;
                return; // Don't show alert
              } else {
                errorMessage += "An unknown error occurred. Please check your browser settings and try again.";
              }
              
              alert(errorMessage);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000, // Increased to 10 seconds
              maximumAge: 60000 // Allow cached position up to 1 minute old
            }
          );
        } else {
          alert("Geolocation is not supported by this browser");
        }
      }
    });
    
    // Automatically get user location on load with a delay to ensure permissions are granted
    setTimeout(() => {
      myLocationButton.click();
    }, 1000);
  }
  
  // Handle Find Parking button
  const findParkingButton = document.getElementById('find-parking');
  if (findParkingButton) {
    findParkingButton.addEventListener('click', async () => {
      try {
        // Try to get location using Capacitor Geolocation first (for mobile)
        const coordinates = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
        
        const { latitude, longitude } = coordinates.coords;
        await findNearbyParking(latitude, longitude, map, parkingMarkersLayer);
      } catch (error) {
        console.error("Error getting location with Capacitor:", error);
        
        // Fallback to browser geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              const { latitude, longitude } = position.coords;
              await findNearbyParking(latitude, longitude, map, parkingMarkersLayer);
            },
            (error) => {
              console.error("Error getting location with browser API:", error);
              alert("Unable to get your location. Please enable location services.");
            }
          );
        }
      }
    });
  }
  
  // Handle Find EV Charging button
  const findChargingButton = document.getElementById('find-charging');
  if (findChargingButton) {
    findChargingButton.addEventListener('click', async () => {
      try {
        // Try to get location using Capacitor Geolocation first (for mobile)
        const coordinates = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
        
        const { latitude, longitude } = coordinates.coords;
        await findNearbyEVCharging(latitude, longitude, map, evChargingLayer);
      } catch (error) {
        console.error("Error getting location with Capacitor:", error);
        
        // Fallback to browser geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              const { latitude, longitude } = position.coords;
              await findNearbyEVCharging(latitude, longitude, map, evChargingLayer);
            },
            (error) => {
              console.error("Error getting location with browser API:", error);
              alert("Unable to get your location. Please enable location services.");
            }
          );
        }
      }
    });
  }
  
  // Handle Report Incident button
  const reportIncidentButton = document.getElementById('report-incident');
  if (reportIncidentButton) {
    reportIncidentButton.addEventListener('click', async () => {
      try {
        // Try to get location using Capacitor Geolocation first (for mobile)
        const coordinates = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
        
        // Pass location to the dialog
        showIncidentReportDialog(map, tomtomService, { latitude: coordinates.coords.latitude, longitude: coordinates.coords.longitude });
      } catch (error) {
        console.error("Error getting location with Capacitor:", error);
        
        // Fallback to browser geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              // Pass location to the dialog
              showIncidentReportDialog(map, tomtomService, { latitude: position.coords.latitude, longitude: position.coords.longitude });
            },
            (error) => {
              console.error("Error getting location with browser API:", error);
              // Show dialog without location
              showIncidentReportDialog(map, tomtomService);
            }
          );
        } else {
          // Show dialog without location
          showIncidentReportDialog(map, tomtomService);
        }
      }
    });
  }
  
  // Handle Create Geofence button
  const createGeofenceButton = document.getElementById('create-geofence');
  if (createGeofenceButton) {
    createGeofenceButton.addEventListener('click', () => {
      enableGeofenceDrawing(map, geofenceLayer);
    });
  }
  
  // Handle Analytics Dashboard button
  const analyticsButton = document.getElementById('show-analytics');
  if (analyticsButton) {
    analyticsButton.addEventListener('click', () => {
      showAnalyticsDashboard();
    });
  }
}

async function handleSearch(query: string, map: L.Map) {
  const mapplsService = new MapplsService();
  
  try {
    // Search for the location using Mappls Search API (better for India)
    const searchResults = await mapplsService.searchPlaces(query);
    
    if (searchResults && searchResults.suggestedLocations && searchResults.suggestedLocations.length > 0) {
      const result = searchResults.suggestedLocations[0];
      const lat = result.latitude || result.lat;
      const lng = result.longitude || result.lng;
      const name = result.placeName || result.placeAddress || query;
      
      map.setView([lat, lng], 15);
      
      // Remove existing search marker if present
      if ((map as any).searchMarker) {
        map.removeLayer((map as any).searchMarker);
      }
      
      // Add new marker with custom icon
      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
      
      // If user location is available, calculate distance and show route automatically
      if ((map as any).userLocationMarker) {
        const userLatLng = (map as any).userLocationMarker.getLatLng();
        const distance = calculateDistance(
          userLatLng.lat, userLatLng.lng,
          lat, lng
        );
        
        marker.bindPopup(`
          <b>${name}</b><br>
          ${result.placeAddress || result.address || ''}<br>
          <hr style="margin: 5px 0;">
          <b>Distance from you:</b> ${distance.toFixed(2)} km<br>
          <small style="color: #666;">Calculating shortest route...</small>
        `).openPopup();
        
        (map as any).searchMarker = marker;
        
        // Automatically calculate and display the shortest route using Mapbox
        import('./mapbox-service').then(async ({ MapboxService }) => {
          const mapboxService = new MapboxService();
          await calculateAndDisplayRoute(
            [userLatLng.lat, userLatLng.lng],
            [lat, lng],
            map,
            mapboxService
          );
        });
      } else {
        // No user location available
        marker.bindPopup(`
          <b>${name}</b><br>
          ${result.placeAddress || result.address || ''}<br>
          <hr style="margin: 5px 0;">
          <small style="color: orange;">📍 Enable location to see distance and route</small>
        `).openPopup();
        (map as any).searchMarker = marker;
      }
    } else {
      alert(`Location "${query}" not found. Please try a different search.`);
    }
  } catch (error) {
    console.error('Search error:', error);
    alert(`Error searching for "${query}". Please try again.`);
  }
}

// Calculate straight-line distance between two points (Haversine formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

async function calculateAndDisplayRoute(
  start: [number, number],
  end: [number, number],
  map: L.Map,
  service: any
) {
  try {
    // Remove existing route if present
    if ((map as any).routeLayer) {
      map.removeLayer((map as any).routeLayer);
    }
    
    // Remove existing alternative routes
    if ((map as any).alternativeRouteLayers) {
      (map as any).alternativeRouteLayers.forEach((layer: L.Polyline) => {
        map.removeLayer(layer);
      });
    }
    
    // Get route from Mapbox routing service
    const routeData = await service.getRoute(start, end, true);
    
    // Handle Mapbox response format
    if (routeData && routeData.routes && routeData.routes.length > 0) {
      const routes = routeData.routes;
      const primaryRoute = routes[0];
      
      // Extract coordinates from GeoJSON geometry
      const points: [number, number][] = primaryRoute.geometry.coordinates.map(
        (coord: number[]) => [coord[1], coord[0]] // Convert [lon, lat] to [lat, lon]
      );
      
      const distanceKm = (primaryRoute.distance / 1000).toFixed(2);
      const timeMin = Math.round(primaryRoute.duration / 60);
      
      // Draw primary route
      const routeLine = L.polyline(points, {
        color: '#4285F4',
        weight: 6,
        opacity: 0.8
      }).addTo(map);
      
      // Build turn-by-turn directions HTML
      let directionsHTML = '';
      if (primaryRoute.legs && primaryRoute.legs[0].steps) {
        const steps = primaryRoute.legs[0].steps.slice(0, 5); // Show first 5 steps
        directionsHTML = '<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #ddd;">';
        directionsHTML += '<strong>Turn-by-Turn Directions:</strong><br>';
        steps.forEach((step: any, index: number) => {
          const instruction = step.maneuver.instruction;
          const distance = (step.distance / 1000).toFixed(1);
          directionsHTML += `<small>${index + 1}. ${instruction} (${distance} km)</small><br>`;
        });
        if (primaryRoute.legs[0].steps.length > 5) {
          directionsHTML += `<small style="color: #666;">... and ${primaryRoute.legs[0].steps.length - 5} more steps</small>`;
        }
        directionsHTML += '</div>';
      }
      
      routeLine.bindPopup(`
        <b>🚗 Route Details</b><br>
        Distance: ${distanceKm} km<br>
        Estimated Time: ${timeMin} min<br>
        <small style="color: green;">✅ Route calculated successfully</small>
        ${directionsHTML}
      `).openPopup();
      
      (map as any).routeLayer = routeLine;
      
      // Draw alternative routes if available
      if (routes.length > 1) {
        (map as any).alternativeRouteLayers = [];
        
        routes.slice(1, 3).forEach((altRoute: any, index: number) => {
          const altPoints: [number, number][] = altRoute.geometry.coordinates.map(
            (coord: number[]) => [coord[1], coord[0]]
          );
          
          const altDistanceKm = (altRoute.distance / 1000).toFixed(2);
          const altTimeMin = Math.round(altRoute.duration / 60);
          
          const altLine = L.polyline(altPoints, {
            color: index === 0 ? '#FF9800' : '#9E9E9E',
            weight: 4,
            opacity: 0.5,
            dashArray: '10, 5'
          }).addTo(map);
          
          altLine.bindPopup(`
            <b>Alternative Route ${index + 1}</b><br>
            Distance: ${altDistanceKm} km<br>
            Time: ${altTimeMin} min
          `);
          
          (map as any).alternativeRouteLayers.push(altLine);
        });
      }
      
      map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
      showRouteNotification(false, '✅ Route found! ', timeMin, distanceKm);
    } else {
      throw new Error('No routes found');
    }
  } catch (error) {
    console.error('Route calculation error:', error);
    alert('Unable to calculate route. Please try again.');
  }
}

// Check if there's traffic along the route
async function checkTrafficAlongRoute(
  routePoints: [number, number][],
  map: L.Map,
  tomtomService: TomTomService
): Promise<boolean> {
  try {
    // Sample points along the route to check for traffic
    const samplePoints = routePoints.filter((_, index) => index % 5 === 0);
    
    for (const point of samplePoints) {
      // Check traffic flow at this point
      const trafficFlow = await tomtomService.getTrafficFlow(point);
      
      if (trafficFlow && trafficFlow.flowSegmentData) {
        const currentSpeed = trafficFlow.flowSegmentData.currentSpeed;
        const freeFlowSpeed = trafficFlow.flowSegmentData.freeFlowSpeed;
        
        // If current speed is significantly lower than free flow, there's traffic
        if (currentSpeed < freeFlowSpeed * 0.7) {
          return true;
        }
      }
    }
    
    return false;
  } catch (error) {
    console.warn('Traffic check failed:', error);
    return false;
  }
}

// Find alternative route to avoid traffic
async function findAlternativeRoute(
  start: [number, number],
  end: [number, number],
  originalRoutePoints: [number, number][],
  tomtomService: TomTomService
): Promise<any> {
  try {
    // Create a waypoint that deviates from the original route
    // This forces the routing engine to find an alternative path
    const midPoint = originalRoutePoints[Math.floor(originalRoutePoints.length / 2)];
    
    // Offset the midpoint to force alternative route
    const offsetLat = midPoint[0] + (Math.random() - 0.5) * 0.02; // ~2km deviation
    const offsetLng = midPoint[1] + (Math.random() - 0.5) * 0.02;
    
    // Calculate route with waypoint
    const alternativeRouteData = await tomtomService.getRoute([
      start,
      [offsetLat, offsetLng],
      end
    ]);
    
    if (alternativeRouteData && alternativeRouteData.routes && alternativeRouteData.routes.length > 0) {
      return alternativeRouteData.routes[0];
    }
    
    return null;
  } catch (error) {
    console.warn('Alternative route calculation failed:', error);
    return null;
  }
}

// Show notification to user about route status
function showRouteNotification(hasTraffic: boolean, message: string, timeMin: number, distanceKm: string) {
  // Create notification element
  const existingNotification = document.getElementById('route-notification');
  if (existingNotification) {
    existingNotification.remove();
  }
  
  const notification = document.createElement('div');
  notification.id = 'route-notification';
  notification.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: white;
    padding: 15px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    max-width: 300px;
    animation: slideIn 0.3s ease-out;
  `;
  
  const bgColor = hasTraffic ? '#FFF3CD' : '#D4EDDA';
  const borderColor = hasTraffic ? '#FFC107' : '#28A745';
  const icon = hasTraffic ? '⚠️' : '✅';
  
  notification.style.background = bgColor;
  notification.style.border = `2px solid ${borderColor}`;
  
  notification.innerHTML = `
    <div style="display: flex; align-items: start; gap: 10px;">
      <span style="font-size: 24px;">${icon}</span>
      <div>
        <div style="font-weight: bold; margin-bottom: 5px; color: #333;">
          ${message}
        </div>
        <div style="font-size: 14px; color: #666;">
          ${distanceKm} km • ${timeMin} min
        </div>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" 
              style="margin-left: auto; background: none; border: none; font-size: 20px; cursor: pointer; color: #999;">
        ×
      </button>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Add animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(style);
  
  // Auto-remove after 10 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.style.animation = 'slideOut 0.3s ease-in';
      setTimeout(() => notification.remove(), 300);
    }
  }, 10000);
}

// Find nearby parking locations using Mappls API
async function findNearbyParking(lat: number, lon: number, map: L.Map, parkingMarkersLayer: L.LayerGroup) {
  try {
    const mapplsService = new MapplsService();
    const parkingData = await mapplsService.searchNearby(lat, lon, 'parking', 5000);
    
    // Clear existing parking markers
    parkingMarkersLayer.clearLayers();
    
    if (parkingData && parkingData.suggestedLocations && parkingData.suggestedLocations.length > 0) {
      parkingData.suggestedLocations.forEach((parking: any) => {
        const parkingIcon = L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        });
        
        const marker = L.marker(
          [parking.latitude || parking.lat, parking.longitude || parking.lng],
          { icon: parkingIcon }
        );
        
        const distance = calculateDistance(lat, lon, parking.latitude || parking.lat, parking.longitude || parking.lng);
        
        marker.bindPopup(`
          <b>🅿️ ${parking.placeName || 'Parking'}</b><br>
          ${parking.placeAddress || ''}<br>
          <hr style="margin: 5px 0;">
          Distance: ${distance.toFixed(2)} km
        `);
        
        parkingMarkersLayer.addLayer(marker);
      });
      
      showNotification('🅿️ Parking Found', `Found ${parkingData.suggestedLocations.length} parking locations nearby`, 'info');
    } else {
      showNotification('🅿️ No Parking', 'No parking locations found nearby. Showing simulated data...', 'warning');
      // Add simulated parking data
      addSimulatedParking(lat, lon, parkingMarkersLayer);
    }
  } catch (error) {
    console.error('Error finding parking:', error);
    showNotification('🅿️ Simulated Data', 'Using simulated parking locations', 'info');
    addSimulatedParking(lat, lon, parkingMarkersLayer);
  }
}

// Add simulated parking data
function addSimulatedParking(lat: number, lon: number, parkingMarkersLayer: L.LayerGroup) {
  const parkingLocations = [
    { name: 'Central Parking', offset: [0.01, 0.01], price: '₹50/hr' },
    { name: 'Mall Parking', offset: [-0.01, 0.01], price: '₹30/hr' },
    { name: 'Street Parking', offset: [0.01, -0.01], price: '₹20/hr' },
    { name: 'Public Parking', offset: [-0.01, -0.01], price: '₹40/hr' },
  ];
  
  parkingLocations.forEach((parking) => {
    const parkingIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
    
    const marker = L.marker(
      [lat + parking.offset[0], lon + parking.offset[1]],
      { icon: parkingIcon }
    );
    
    const distance = calculateDistance(lat, lon, lat + parking.offset[0], lon + parking.offset[1]);
    
    marker.bindPopup(`
      <b>🅿️ ${parking.name} (Demo)</b><br>
      Available Spots: ${Math.floor(Math.random() * 50 + 10)}<br>
      Price: ${parking.price}<br>
      <hr style="margin: 5px 0;">
      Distance: ${distance.toFixed(2)} km
    `);
    
    parkingMarkersLayer.addLayer(marker);
  });
}

// Find nearby EV charging stations using Mappls API
async function findNearbyEVCharging(lat: number, lon: number, map: L.Map, evChargingLayer: L.LayerGroup) {
  try {
    const mapplsService = new MapplsService();
    const chargingData = await mapplsService.searchNearby(lat, lon, 'EV charging station', 10000);
    
    // Clear existing charging markers
    evChargingLayer.clearLayers();
    
    if (chargingData && chargingData.suggestedLocations && chargingData.suggestedLocations.length > 0) {
      chargingData.suggestedLocations.forEach((station: any) => {
        const chargingIcon = L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        });
        
        const marker = L.marker(
          [station.latitude || station.lat, station.longitude || station.lng],
          { icon: chargingIcon }
        );
        
        const distance = calculateDistance(lat, lon, station.latitude || station.lat, station.longitude || station.lng);
        
        marker.bindPopup(`
          <b>⚡ ${station.placeName || 'EV Charging Station'}</b><br>
          ${station.placeAddress || ''}<br>
          <hr style="margin: 5px 0;">
          Distance: ${distance.toFixed(2)} km<br>
          <small style="color: green;">✓ Available</small>
        `);
        
        evChargingLayer.addLayer(marker);
      });
      
      showNotification('⚡ Charging Stations', `Found ${chargingData.suggestedLocations.length} charging stations nearby`, 'info');
    } else {
      showNotification('⚡ No Stations', 'No charging stations found. Showing simulated data...', 'warning');
      addSimulatedEVCharging(lat, lon, evChargingLayer);
    }
  } catch (error) {
    console.error('Error finding charging stations:', error);
    showNotification('⚡ Simulated Data', 'Using simulated EV charging stations', 'info');
    addSimulatedEVCharging(lat, lon, evChargingLayer);
  }
}

// Add simulated EV charging stations
function addSimulatedEVCharging(lat: number, lon: number, evChargingLayer: L.LayerGroup) {
  const chargingStations = [
    { name: 'Fast Charger Hub', offset: [0.015, 0.015], power: '150kW', type: 'CCS2' },
    { name: 'Slow Charger Point', offset: [-0.015, 0.015], power: '7kW', type: 'Type 2' },
    { name: 'Shopping Mall Charger', offset: [0.015, -0.015], power: '50kW', type: 'CHAdeMO' },
    { name: 'Hotel Parking Charger', offset: [-0.015, -0.015], power: '22kW', type: 'Type 2' },
  ];
  
  chargingStations.forEach((station) => {
    const chargingIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
    
    const marker = L.marker(
      [lat + station.offset[0], lon + station.offset[1]],
      { icon: chargingIcon }
    );
    
    const distance = calculateDistance(lat, lon, lat + station.offset[0], lon + station.offset[1]);
    
    marker.bindPopup(`
      <b>⚡ ${station.name} (Demo)</b><br>
      Power: ${station.power}<br>
      Type: ${station.type}<br>
      Status: <span style="color: green;">Available</span><br>
      <hr style="margin: 5px 0;">
      Distance: ${distance.toFixed(2)} km
    `);
    
    evChargingLayer.addLayer(marker);
  });
}

// Show incident report dialog
function showIncidentReportDialog(map: L.Map, tomtomService: TomTomService, coords?: { latitude: number; longitude: number }) {
  const dialog = document.createElement('div');
  dialog.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    padding: 20px;
    border-radius: 10px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 10001;
    min-width: 300px;
  `;
  
  dialog.innerHTML = `
    <h3 style="margin-top: 0;">📢 Report Traffic Incident</h3>
    <select id="incident-type" style="width: 100%; padding: 8px; margin: 10px 0;">
      <option value="accident">🚗 Accident</option>
      <option value="congestion">🚦 Heavy Traffic</option>
      <option value="roadblock">🚧 Road Blocked</option>
      <option value="construction">👷 Construction</option>
      <option value="other">❓ Other</option>
    </select>
    <textarea id="incident-description" placeholder="Description (optional)" 
              style="width: 100%; padding: 8px; margin: 10px 0; height: 60px;"></textarea>
    <div style="display: flex; gap: 10px; margin-top: 15px;">
      <button id="submit-incident" style="flex: 1; padding: 10px; background: #FF5722; color: white; border: none; border-radius: 5px; cursor: pointer;">
        Submit Report
      </button>
      <button id="cancel-incident" style="flex: 1; padding: 10px; background: #ccc; border: none; border-radius: 5px; cursor: pointer;">
        Cancel
      </button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  const backdrop = document.createElement('div');
  backdrop.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    z-index: 10000;
  `;
  document.body.appendChild(backdrop);
  
  document.getElementById('cancel-incident')?.addEventListener('click', () => {
    dialog.remove();
    backdrop.remove();
  });
  
  document.getElementById('submit-incident')?.addEventListener('click', async () => {
    const type = (document.getElementById('incident-type') as HTMLSelectElement).value;
    const description = (document.getElementById('incident-description') as HTMLTextAreaElement).value;
    
    let latitude: number, longitude: number;
    
    // Use passed coordinates if available, otherwise get current location
    if (coords) {
      latitude = coords.latitude;
      longitude = coords.longitude;
    } else if (navigator.geolocation) {
      try {
        // Try Capacitor geolocation first
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } catch (error) {
        // Fallback to browser geolocation
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
          });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      }
    } else {
      alert("Geolocation is not supported by this browser");
      return;
    }
    
    await tomtomService.reportIncident(
      latitude,
      longitude,
      type,
      description
    );
    
    // Add marker on map
    const incidentMarker = L.marker(
      [latitude, longitude],
      { icon: customIcon }
    ).addTo(map);
    
    incidentMarker.bindPopup(`
      <b>🚨 Reported Incident</b><br>
      Type: ${type}<br>
      ${description ? `Description: ${description}<br>` : ''}
      <small>Thank you for reporting!</small>
    `).openPopup();
    
    showNotification('✅ Reported', 'Incident reported successfully', 'success');
    dialog.remove();
    backdrop.remove();
  });
}

// Enable geofence drawing
function enableGeofenceDrawing(map: L.Map, geofenceLayer: L.LayerGroup) {
  showNotification('🛡️ Geofence Mode', 'Click on map to create zone boundary', 'info');
  
  let points: L.LatLng[] = [];
  let tempMarkers: L.Marker[] = [];
  let tempLines: L.Polyline[] = [];
  
  const clickHandler = (e: L.LeafletMouseEvent) => {
    points.push(e.latlng);
    
    // Add marker
    const marker = L.marker(e.latlng).addTo(map);
    tempMarkers.push(marker);
    
    // Draw line
    if (points.length > 1) {
      const line = L.polyline(points, { color: 'red', dashArray: '5, 10' }).addTo(map);
      tempLines.push(line);
    }
    
    // Complete zone with 3+ points
    if (points.length >= 3) {
      const completeButton = document.createElement('button');
      completeButton.textContent = '✓ Complete Zone';
      completeButton.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 30px;
        background: #4CAF50;
        color: white;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        z-index: 10000;
        font-size: 16px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      `;
      
      completeButton.addEventListener('click', () => {
        // Remove temp markers and lines
        tempMarkers.forEach(m => map.removeLayer(m));
        tempLines.forEach(l => map.removeLayer(l));
        
        // Create polygon
        const polygon = L.polygon(points, {
          color: '#FF5722',
          fillColor: '#FF5722',
          fillOpacity: 0.2,
          weight: 3
        }).addTo(map);
        
        // Prompt for zone name and type
        const zoneName = prompt('Enter zone name:', 'Restricted Zone');
        const zoneType = prompt('Zone type (school/vip/restricted):', 'restricted');
        
        polygon.bindPopup(`
          <b>🛡️ ${zoneName}</b><br>
          Type: ${zoneType}<br>
          <small>Alerts enabled for unauthorized entry</small>
        `);
        
        geofenceLayer.addLayer(polygon);
        
        map.off('click', clickHandler);
        completeButton.remove();
        showNotification('✅ Zone Created', `${zoneName} created successfully`, 'success');
      });
      
      document.body.appendChild(completeButton);
    }
  };
  
  map.on('click', clickHandler);
}

// Show analytics dashboard
function showAnalyticsDashboard() {
  const dashboard = document.createElement('div');
  dashboard.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    padding: 20px;
    border-radius: 10px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 10001;
    width: 600px;
    max-width: 90%;
    max-height: 80vh;
    overflow-y: auto;
  `;
  
  // Simulate analytics data (in production, fetch from backend)
  const analytics = {
    avgSpeed: (45 + Math.random() * 20).toFixed(1),
    peakCongestion: (65 + Math.random() * 25).toFixed(0),
    signalEfficiency: (75 + Math.random() * 15).toFixed(0),
    co2Reduction: (12 + Math.random() * 8).toFixed(1),
    topJammedIntersections: [
      { name: 'MG Road Junction', delay: 8.5 },
      { name: 'Brigade Road Cross', delay: 6.2 },
      { name: 'Silk Board', delay: 12.8 },
      { name: 'Hebbal Flyover', delay: 5.1 },
      { name: 'KR Puram', delay: 7.3 }
    ]
  };
  
  dashboard.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h2 style="margin: 0;">📊 Traffic Analytics Dashboard</h2>
      <button id="close-dashboard" style="background: none; border: none; font-size: 24px; cursor: pointer;">×</button>
    </div>
    
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 20px;">
      <div style="background: #E3F2FD; padding: 15px; border-radius: 8px;">
        <div style="font-size: 24px; font-weight: bold; color: #1976D2;">${analytics.avgSpeed} km/h</div>
        <div style="color: #666; margin-top: 5px;">Average City Speed</div>
      </div>
      
      <div style="background: #FFEBEE; padding: 15px; border-radius: 8px;">
        <div style="font-size: 24px; font-weight: bold; color: #C62828;">${analytics.peakCongestion}%</div>
        <div style="color: #666; margin-top: 5px;">Peak Hour Congestion</div>
      </div>
      
      <div style="background: #E8F5E9; padding: 15px; border-radius: 8px;">
        <div style="font-size: 24px; font-weight: bold; color: #2E7D32;">${analytics.signalEfficiency}%</div>
        <div style="color: #666; margin-top: 5px;">Signal Efficiency</div>
      </div>
      
      <div style="background: #FFF3E0; padding: 15px; border-radius: 8px;">
        <div style="font-size: 24px; font-weight: bold; color: #EF6C00;">${analytics.co2Reduction}%</div>
        <div style="color: #666; margin-top: 5px;">CO₂ Reduction</div>
      </div>
    </div>
    
    <h3>🔴 Top Jammed Intersections</h3>
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr style="background: #f5f5f5;">
          <th style="padding: 10px; text-align: left;">Intersection</th>
          <th style="padding: 10px; text-align: right;">Avg Delay (min)</th>
        </tr>
      </thead>
      <tbody>
        ${analytics.topJammedIntersections.map((intersection, i) => `
          <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px;">${i + 1}. ${intersection.name}</td>
            <td style="padding: 10px; text-align: right; color: ${intersection.delay > 10 ? '#C62828' : intersection.delay > 5 ? '#EF6C00' : '#2E7D32'};">
              ${intersection.delay}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    
    <div style="margin-top: 20px; padding: 15px; background: #F5F5F5; border-radius: 8px;">
      <small style="color: #666;">
        📈 Real-time data updates every 5 minutes<br>
        🕐 Last updated: ${new Date().toLocaleTimeString()}
      </small>
    </div>
  `;
  
  document.body.appendChild(dashboard);
  
  const backdrop = document.createElement('div');
  backdrop.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.5);
    z-index: 10000;
  `;
  document.body.appendChild(backdrop);
  
  const closeHandler = () => {
    dashboard.remove();
    backdrop.remove();
  };
  
  document.getElementById('close-dashboard')?.addEventListener('click', closeHandler);
  backdrop.addEventListener('click', closeHandler);
}

// Generic notification function
function showNotification(title: string, message: string, type: 'success' | 'error' | 'warning' | 'info') {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: white;
    padding: 15px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    max-width: 300px;
    animation: slideIn 0.3s ease-out;
  `;
  
  const colors = {
    success: { bg: '#D4EDDA', border: '#28A745', icon: '✅' },
    error: { bg: '#F8D7DA', border: '#DC3545', icon: '❌' },
    warning: { bg: '#FFF3CD', border: '#FFC107', icon: '⚠️' },
    info: { bg: '#D1ECF1', border: '#17A2B8', icon: 'ℹ️' }
  };
  
  const color = colors[type];
  notification.style.background = color.bg;
  notification.style.border = `2px solid ${color.border}`;
  
  notification.innerHTML = `
    <div style="display: flex; align-items: start; gap: 10px;">
      <span style="font-size: 24px;">${color.icon}</span>
      <div style="flex: 1;">
        <div style="font-weight: bold; margin-bottom: 3px; color: #333;">
          ${title}
        </div>
        <div style="font-size: 14px; color: #666;">
          ${message}
        </div>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" 
              style="background: none; border: none; font-size: 20px; cursor: pointer; color: #999;">
        ×
      </button>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    if (notification.parentElement) {
      notification.style.animation = 'slideOut 0.3s ease-in';
      setTimeout(() => notification.remove(), 300);
    }
  }, 5000);
}