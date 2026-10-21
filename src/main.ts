import './style.css'
import { createMapApp } from './map-app.ts'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="menu-bar">
    <button id="menu-toggle">☰ Menu</button>
    <div id="menu-dropdown" class="menu-dropdown">
      <button id="my-location-top">📍 My Location</button>
      <button id="find-parking-top">🅿️ Parking</button>
      <button id="find-charging-top">⚡ EV Charging</button>
      <div class="separator"></div>
      <button id="show-adaptive-learning" class="ai-feature">🧠 AI Learning</button>
      <button id="show-micro-signals" class="ai-feature">🚦 Live Signals</button>
      <button id="show-weather" class="ai-feature">🌦️ Weather</button>
      <button id="show-anomalies" class="ai-feature">🔍 Anomalies</button>
      <button id="show-events" class="ai-feature">📅 Events</button>
      <button id="show-traffixai" class="ai-feature">🤖 Live AI Junction</button>
      <div class="separator"></div>
      <button id="show-analytics-top">📊 Analytics</button>
    </div>
  </div>
  <div id="map-container">
    <div id="sidebar">
      <div class="sidebar-header">
        <h2>🚦 AI Traffic Control</h2>
        <button id="toggle-sidebar" class="toggle-button">×</button>
      </div>
      <div class="sidebar-content">
        <div class="feature-section">
          <h3>🔍 Search Location</h3>
          <div id="search-box">
            <input type="text" id="search-input" placeholder="Search places, addresses..." />
            <button id="search-button">Search</button>
          </div>
          <small style="color: #666; display: block; margin-top: 5px;">
            Auto-calculates shortest route from your location
          </small>
        </div>
        
        <div class="feature-section">
          <h3>📍 Navigation</h3>
          <button id="my-location" class="feature-button">📍 My Location</button>
        </div>
        
        <div class="feature-section">
          <h3>🅿️ Services</h3>
          <button id="find-parking" class="feature-button">🅿️ Find Parking</button>
          <button id="find-charging" class="feature-button">⚡ EV Charging</button>
        </div>
        
        <div class="feature-section">
          <h3>🚨 Report Incident</h3>
          <button id="report-incident" class="feature-button">📢 Report Traffic</button>
        </div>
        
        <div class="feature-section">
          <h3>🛡️ Geofencing</h3>
          <button id="create-geofence" class="feature-button">➕ Create Zone</button>
          <small style="color: #666; display: block; margin-top: 5px;">
            Create restricted zones (schools, VIP routes)
          </small>
        </div>
        
        <div class="feature-section">
          <h3>📊 Analytics</h3>
          <button id="show-analytics" class="feature-button">📈 View Dashboard</button>
        </div>
        
        <div class="feature-section">
          <h3>ℹ️ Map Layers</h3>
          <p style="font-size: 12px; color: #666;">
            Use layer control (top-right) to toggle:
            <br>• Traffic Incidents (Red)
            <br>• Traffic Flow (Green/Orange/Red)
            <br>• Parking & EV Charging
          </p>
        </div>
      </div>
    </div>
    <div id="map-wrapper">
      <div id="map"></div>
      <button id="show-sidebar" class="show-sidebar-button">☰</button>
    </div>
  </div>
`

createMapApp()

// Add event listeners for menu bar buttons
const setupMenuBarListeners = () => {
  // Map menu bar buttons to existing sidebar buttons
  const buttonMappings = [
    { topId: 'my-location-top', sideId: 'my-location' },
    { topId: 'find-parking-top', sideId: 'find-parking' },
    { topId: 'find-charging-top', sideId: 'find-charging' },
    { topId: 'show-analytics-top', sideId: 'show-analytics' },
  ];
  
  buttonMappings.forEach(({ topId, sideId }) => {
    const topBtn = document.getElementById(topId);
    const sideBtn = document.getElementById(sideId);
    if (topBtn && sideBtn) {
      topBtn.addEventListener('click', () => sideBtn.click());
    }
  });
  
  // Add AI features listeners (will be implemented)
  document.getElementById('show-adaptive-learning')?.addEventListener('click', () => {
    import('./adaptive-learning-service').then(({ AdaptiveLearningService }) => {
      const service = new AdaptiveLearningService();
      showAdaptiveLearningDashboard(service);
    });
  });
  
  document.getElementById('show-micro-signals')?.addEventListener('click', () => {
    import('./micro-time-adaptive-service').then(({ MicroTimeAdaptiveService }) => {
      const service = new MicroTimeAdaptiveService();
      showMicroSignalsDashboard(service);
    });
  });
  
  document.getElementById('show-weather')?.addEventListener('click', () => {
    import('./weather-aware-service').then(({ WeatherAwareService }) => {
      const service = new WeatherAwareService();
      showWeatherDashboard(service);
    });
  });
  
  document.getElementById('show-anomalies')?.addEventListener('click', () => {
    import('./anomaly-detection-service').then(({ AnomalyDetectionService }) => {
      const service = new AnomalyDetectionService();
      showAnomalyDashboard(service);
    });
  });
  
  document.getElementById('show-events')?.addEventListener('click', () => {
    import('./event-driven-service').then(({ EventDrivenService }) => {
      const service = new EventDrivenService();
      showEventsDashboard(service);
    });
  });

  document.getElementById('show-traffixai')?.addEventListener('click', () => {
    import('./traffixai-service').then(({ TraffixAIService }) => {
      showTraffixAIDashboard(new TraffixAIService());
    });
  });
};

// Live AI junction dashboard — real data from the TraffixAI control brain.
function showTraffixAIDashboard(service: any) {
  const existing = document.getElementById('traffixai-dashboard');
  if (existing) existing.remove();

  const panel = document.createElement('div');
  panel.id = 'traffixai-dashboard';
  panel.className = 'ai-dashboard';
  panel.style.cssText =
    'position:fixed;top:60px;right:20px;width:340px;max-height:80vh;overflow:auto;' +
    'background:#0b1120;color:#e2e8f0;border:1px solid #1e293b;border-radius:14px;' +
    'padding:16px;z-index:9999;font-family:system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)';
  document.body.appendChild(panel);

  const render = (junctions: any[]) => {
    if (!junctions.length) {
      panel.innerHTML =
        `<b>🤖 Live AI Junction</b><p style="color:#94a3b8">Waiting for TraffixAI backend…<br>` +
        `Start it: <code>uvicorn backend.main:app --port 8000</code></p>` +
        `<button id="traffixai-close" style="margin-top:8px">Close</button>`;
      document.getElementById('traffixai-close')?.addEventListener('click', () => {
        service.stop(); panel.remove();
      });
      return;
    }
    const j = junctions[0];
    const color = j.density === 'HIGH' ? '#ef4444' : j.density === 'MEDIUM' ? '#f59e0b' : '#22c55e';
    const row = (d: string) =>
      `<tr><td>${d}</td><td style="text-align:right">${j.vehicleCount[d]}</td>` +
      `<td style="text-align:right;color:${j.queue[d] >= 7 ? '#ef4444' : j.queue[d] >= 3 ? '#f59e0b' : '#22c55e'}">${j.queue[d]}</td></tr>`;
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <b>🤖 Live AI Junction</b>
        <span style="background:${color};color:#04283a;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700">${j.density}</span>
      </div>
      <div style="font-size:12px;color:#94a3b8;margin:4px 0 10px">${j.name} · t=${Math.round(j.sim_time)}s · phase ${j.phase}</div>
      <table style="width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums">
        <thead><tr style="color:#94a3b8;font-size:12px"><th style="text-align:left">Dir</th><th style="text-align:right">Cars</th><th style="text-align:right">Queue</th></tr></thead>
        <tbody>${['N', 'S', 'E', 'W'].map(row).join('')}</tbody>
      </table>
      <div style="display:flex;gap:10px;margin-top:12px">
        <div style="flex:1;text-align:center;background:#0b1428;border:1px solid #1e293b;border-radius:10px;padding:8px"><div style="font-size:22px;font-weight:800">${j.totalQueue}</div><div style="font-size:11px;color:#94a3b8">queued</div></div>
        <div style="flex:1;text-align:center;background:#0b1428;border:1px solid #1e293b;border-radius:10px;padding:8px"><div style="font-size:22px;font-weight:800">${Math.round(j.avgWaitTime)}s</div><div style="font-size:11px;color:#94a3b8">max wait</div></div>
      </div>
      <div style="margin-top:12px;font-size:12px;color:#cbd5e1;line-height:1.5;border-left:3px solid #38bdf8;padding-left:10px">${service.explain(j)}</div>
      <button id="traffixai-close" style="margin-top:12px">Close</button>
    `;
    document.getElementById('traffixai-close')?.addEventListener('click', () => {
      service.stop(); panel.remove();
    });
  };

  service.startPolling(render, 1500);
}

// AI Dashboard Functions
function showAdaptiveLearningDashboard(service: any) {
  const patterns = service.patterns || [];
  const predictions = service.predictTraffic ? service.predictTraffic() : [];
  
  showDashboard('🧠 Adaptive Learning System', `
    <div style="padding: 20px;">
      <h3>Traffic Pattern Learning</h3>
      <div style="background: #E3F2FD; padding: 15px; border-radius: 8px; margin: 10px 0;">
        <div style="font-size: 24px; font-weight: bold; color: #1976D2;">${patterns.length || 0}</div>
        <div style="color: #666;">Learned Traffic Patterns</div>
      </div>
      
      <h3 style="margin-top: 20px;">Current Predictions</h3>
      ${predictions.length > 0 ? predictions.map((pred: any) => `
        <div style="background: #f5f5f5; padding: 12px; margin: 8px 0; border-radius: 8px; border-left: 4px solid ${
          pred.congestionLevel === 'heavy' || pred.congestionLevel === 'critical' ? '#f44336' : 
          pred.congestionLevel === 'moderate' ? '#ff9800' : '#4caf50'
        };">
          <div style="font-weight: bold;">${pred.hour}:00</div>
          <div style="font-size: 14px; color: #666;">
            Congestion: ${pred.congestionLevel} (${((pred.confidence || 0) * 100).toFixed(0)}% confidence)
          </div>
        </div>
      `).join('') : `
        <div style="background: #f5f5f5; padding: 20px; text-align: center; border-radius: 8px; color: #999;">
          No predictions available yet. System is learning from traffic patterns.
        </div>
      `}
      
      <div style="margin-top: 20px; padding: 15px; background: #FFF3E0; border-radius: 8px;">
        <strong>💡 AI Insights:</strong><br>
        <small style="color: #666;">
          System continuously learns from traffic patterns and optimizes signal timings in real-time.
          Learning rate: 0.1 | Discount factor: 0.95
        </small>
      </div>
    </div>
  `);
}

function showMicroSignalsDashboard(service: any) {
  // Get all signals from service
  const signals = service.getAllSignals ? service.getAllSignals() : [];
  const avgWaitTime = service.getAverageWaitTime ? service.getAverageWaitTime() : 0;
  const efficiencyScore = service.getEfficiencyScore ? service.getEfficiencyScore() : 100;
  
  showDashboard('🚦 Live Traffic Signals (15s Updates)', `
    <div style="padding: 20px;">
      <div style="display: flex; gap: 15px; margin-bottom: 20px; flex-wrap: wrap;">
        <div style="flex: 1; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 12px; min-width: 200px;">
          <div style="font-size: 32px; font-weight: bold;">${signals.length}</div>
          <div style="font-size: 14px; opacity: 0.9;">Active Signals</div>
        </div>
        <div style="flex: 1; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 20px; border-radius: 12px; min-width: 200px;">
          <div style="font-size: 32px; font-weight: bold;">${avgWaitTime.toFixed(0)}s</div>
          <div style="font-size: 14px; opacity: 0.9;">Avg Wait Time</div>
        </div>
        <div style="flex: 1; background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; padding: 20px; border-radius: 12px; min-width: 200px;">
          <div style="font-size: 32px; font-weight: bold;">${efficiencyScore}%</div>
          <div style="font-size: 14px; opacity: 0.9;">System Efficiency</div>
        </div>
      </div>
      
      <h3 style="margin-top: 20px;">Live Signal Status</h3>
      ${signals.map((signal: any) => {
        const phaseColor = signal.currentPhase === 'green' ? '#4CAF50' : 
                           signal.currentPhase === 'yellow' ? '#FF9800' : '#f44336';
        const phaseIcon = signal.currentPhase === 'green' ? '🟢' : 
                          signal.currentPhase === 'yellow' ? '🟡' : '🔴';
        const congestionColor = signal.congestionLevel === 'low' ? '#4CAF50' :
                                signal.congestionLevel === 'medium' ? '#FF9800' :
                                signal.congestionLevel === 'high' ? '#ff6b6b' : '#c92a2a';
        
        return `
          <div style="background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid ${phaseColor};">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 10px;">
              <div style="flex: 1; min-width: 200px;">
                <div style="font-weight: bold; font-size: 16px; margin-bottom: 5px;">
                  ${phaseIcon} ${signal.location}
                </div>
                <div style="font-size: 12px; color: #666; margin: 3px 0;">
                  ID: ${signal.id} | Updated: ${new Date(signal.lastUpdate).toLocaleTimeString()}
                </div>
                <div style="display: flex; gap: 10px; margin-top: 8px; flex-wrap: wrap;">
                  <span style="background: ${phaseColor}; color: white; padding: 4px 10px; border-radius: 5px; font-size: 12px; font-weight: bold;">
                    ${signal.currentPhase.toUpperCase()}
                  </span>
                  <span style="background: ${congestionColor}; color: white; padding: 4px 10px; border-radius: 5px; font-size: 12px;">
                    ${signal.congestionLevel.toUpperCase()}
                  </span>
                  <span style="background: #2196F3; color: white; padding: 4px 10px; border-radius: 5px; font-size: 12px;">
                    ${signal.vehicleCount} vehicles
                  </span>
                </div>
              </div>
              
              <div style="text-align: right; min-width: 180px;">
                <div style="font-size: 11px; color: #666; margin-bottom: 5px;">WAIT TIME</div>
                <div style="font-size: 28px; font-weight: bold; color: ${phaseColor};">
                  ${signal.waitTime.toFixed(0)}s
                </div>
                <div style="font-size: 11px; color: #666; margin-top: 8px;">
                  🟢 Green: ${signal.greenTime}s<br>
                  🔴 Red: ${signal.redTime}s
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
      
      <div style="margin-top: 20px; padding: 15px; background: #E8F5E9; border-radius: 8px;">
        <strong>⚡ Micro-Time Adaptation:</strong><br>
        <small style="color: #666;">
          Signals update every <strong>15 seconds</strong> based on real-time vehicle counts and congestion levels.
          Green time ranges from 10-90 seconds, automatically adjusted for optimal traffic flow.
        </small>
      </div>
      
      <div style="margin-top: 15px; padding: 15px; background: #FFF3E0; border-radius: 8px;">
        <strong>📊 How It Works:</strong><br>
        <small style="color: #666;">
          • <strong>Low congestion</strong> (< 30 vehicles): Shorter green times (10-25s)<br>
          • <strong>Medium congestion</strong> (30-60 vehicles): Standard green times (30-45s)<br>
          • <strong>High congestion</strong> (60-100 vehicles): Extended green times (45-65s)<br>
          • <strong>Critical congestion</strong> (> 100 vehicles): Maximum green times (65-90s)
        </small>
      </div>
    </div>
  `);
}

function showWeatherDashboard(service: any) {
  // Get weather impact or use demo data
  const impact = service.getWeatherImpact ? service.getWeatherImpact() : null;
  const weather = impact || {
    condition: 'clear',
    temperature: 28,
    speedReduction: 0,
    signalTimeExtension: 1.0,
    accidentRisk: 1.0
  };
  
  showDashboard('🌦️ Weather-Aware Traffic', `
    <div style="padding: 20px;">
      <h3>Current Weather Impact</h3>
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 12px; margin: 10px 0;">
        <div style="font-size: 36px; margin-bottom: 10px;">${getWeatherIcon(weather.condition)}</div>
        <div style="font-size: 24px; font-weight: bold;">${weather.condition}</div>
        <div style="font-size: 16px; margin-top: 5px; opacity: 0.9;">Temperature: ${weather.temperature}°C</div>
      </div>
      
      <h3 style="margin-top: 20px;">Traffic Impact Analysis</h3>
      <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 10px 0;">
        <div style="display: flex; justify-content: space-between; margin: 8px 0;">
          <span>Speed Reduction:</span>
          <strong style="color: #f44336;">${(weather.speedReduction * 100).toFixed(0)}%</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin: 8px 0;">
          <span>Signal Time Extension:</span>
          <strong style="color: #ff9800;">${weather.signalTimeExtension.toFixed(1)}x</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin: 8px 0;">
          <span>Accident Risk:</span>
          <strong style="color: #f44336;">${weather.accidentRisk.toFixed(1)}x</strong>
        </div>
      </div>
      
      <div style="margin-top: 20px; padding: 15px; background: ${
        weather.speedReduction > 0.3 ? '#FFEBEE' : '#E8F5E9'
      }; border-radius: 8px;">
        <strong>${weather.speedReduction > 0.3 ? '⚠️' : '✅'} Travel Recommendation:</strong><br>
        <small style="color: #666;">
          ${weather.speedReduction > 0.3 
            ? 'Expect significant delays. Consider postponing non-essential travel.' 
            : 'Conditions are favorable for travel.'}
        </small>
      </div>
    </div>
  `);
}

function showAnomalyDashboard(service: any) {
  // Get anomalies or use demo data
  const anomaliesMap = service.anomalies || new Map();
  const anomalies = Array.from(anomaliesMap.values()).filter((a: any) => !a.acknowledged).slice(0, 5);
  
  showDashboard('🔍 Traffic Anomaly Detection', `
    <div style="padding: 20px;">
      <h3>Recent Anomalies Detected</h3>
      ${anomalies.length === 0 ? `
        <div style="background: #E8F5E9; padding: 20px; border-radius: 8px; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 10px;">✅</div>
          <div style="font-size: 18px; font-weight: bold; color: #4CAF50;">All Clear</div>
          <div style="color: #666; margin-top: 5px;">No anomalies detected in traffic patterns</div>
        </div>
      ` : anomalies.map((anomaly: any) => `
        <div style="background: #FFF3E0; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #FF9800;">
          <div style="display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 10px;">
            <div style="flex: 1; min-width: 200px;">
              <div style="font-weight: bold; font-size: 16px; color: #E65100;">
                ${getAnomalyIcon(anomaly.type)} ${anomaly.type.replace(/_/g, ' ')}
              </div>
              <div style="font-size: 14px; color: #666; margin-top: 5px;">
                Location: ${anomaly.roadName || 'Unknown'}
              </div>
              <div style="font-size: 12px; color: #999; margin-top: 3px;">
                ${new Date(anomaly.detectedAt || Date.now()).toLocaleString()}
              </div>
            </div>
            <div style="background: white; padding: 8px 12px; border-radius: 5px; text-align: center;">
              <div style="font-size: 20px; font-weight: bold; color: #FF9800;">
                ${((anomaly.confidence || 70) * (anomaly.confidence < 2 ? 100 : 1)).toFixed(0)}%
              </div>
              <div style="font-size: 10px; color: #666;">confidence</div>
            </div>
          </div>
        </div>
      `).join('')}
      
      <div style="margin-top: 20px; padding: 15px; background: #E3F2FD; border-radius: 8px;">
        <strong>🤖 AI Detection System:</strong><br>
        <small style="color: #666;">
          Continuously monitoring traffic patterns for volume spikes, speed anomalies, sudden congestion, 
          unusual patterns, and potential incidents. Confidence threshold: 60%
        </small>
      </div>
    </div>
  `);
}

function showEventsDashboard(service: any) {
  // Get upcoming events or use demo data
  const events = service.getUpcomingEvents ? service.getUpcomingEvents() : [];
  
  // If no events, create demo data
  if (events.length === 0) {
    const now = Date.now();
    events.push(
      { name: 'IPL Cricket Match', location: 'Chinnaswamy Stadium', type: 'sports', startTime: now + 2 * 60 * 60 * 1000, expectedAttendance: 40000 },
      { name: 'Tech Conference', location: 'Convention Center', type: 'concert', startTime: now + 24 * 60 * 60 * 1000, expectedAttendance: 5000 }
    );
  }
  
  showDashboard('📅 Event-Driven Traffic Management', `
    <div style="padding: 20px;">
      <h3>Upcoming Events</h3>
      ${events.length === 0 ? `
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; text-align: center; color: #999;">
          No upcoming events scheduled
        </div>
      ` : events.map((event: any) => {
        const impact = service.calculateEventImpact ? service.calculateEventImpact(event) : {
          congestionLevel: event.expectedAttendance > 30000 ? 'severe' : event.expectedAttendance > 10000 ? 'high' : 'moderate',
          affectedRadius: event.expectedAttendance > 30000 ? 5000 : 3000
        };
        return `
          <div style="background: ${
            impact.congestionLevel === 'severe' ? '#FFEBEE' :
            impact.congestionLevel === 'high' ? '#FFF3E0' :
            impact.congestionLevel === 'moderate' ? '#FFF9C4' : '#E8F5E9'
          }; padding: 15px; margin: 10px 0; border-radius: 8px;">
            <div style="font-weight: bold; font-size: 16px; color: #333;">
              ${getEventIcon(event.type)} ${event.name}
            </div>
            <div style="font-size: 14px; color: #666; margin-top: 5px;">
              📍 ${event.location}<br>
              🕐 ${new Date(event.startTime).toLocaleString()}<br>
              👥 Expected: ${event.expectedAttendance.toLocaleString()} people
            </div>
            <div style="margin-top: 10px; padding: 10px; background: white; border-radius: 5px;">
              <div style="font-size: 12px; color: #666;">Traffic Impact Prediction:</div>
              <div style="font-size: 18px; font-weight: bold; color: ${
                impact.congestionLevel === 'severe' ? '#f44336' :
                impact.congestionLevel === 'high' ? '#ff9800' :
                impact.congestionLevel === 'moderate' ? '#fbc02d' : '#4caf50'
              }; margin-top: 5px;">
                ${impact.congestionLevel.toUpperCase()}
              </div>
              <div style="font-size: 12px; color: #666; margin-top: 5px;">
                Affected radius: ${impact.affectedRadius}m
              </div>
            </div>
          </div>
        `;
      }).join('')}
      
      <div style="margin-top: 20px; padding: 15px; background: #E1F5FE; border-radius: 8px;">
        <strong>🚦 Smart Routing:</strong><br>
        <small style="color: #666;">
          System automatically generates alternative routes and sends pre-event alerts 2 hours before major events.
        </small>
      </div>
    </div>
  `);
}

// Helper functions
function showDashboard(title: string, content: string) {
  const existingDashboard = document.getElementById('ai-dashboard');
  if (existingDashboard) existingDashboard.remove();
  
  const dashboard = document.createElement('div');
  dashboard.id = 'ai-dashboard';
  dashboard.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
    z-index: 10001;
    width: 600px;
    max-width: 90%;
    max-height: 80vh;
    overflow-y: auto;
  `;
  
  dashboard.innerHTML = `
    <div style="position: sticky; top: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 12px 12px 0 0; display: flex; justify-content: space-between; align-items: center; z-index: 1;">
      <h2 style="margin: 0; font-size: 20px;">${title}</h2>
      <button id="close-ai-dashboard" style="background: rgba(255,255,255,0.2); border: none; color: white; font-size: 24px; cursor: pointer; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">×</button>
    </div>
    <div>${content}</div>
  `;
  
  document.body.appendChild(dashboard);
  
  const backdrop = document.createElement('div');
  backdrop.id = 'dashboard-backdrop';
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
  
  document.getElementById('close-ai-dashboard')?.addEventListener('click', closeHandler);
  backdrop.addEventListener('click', closeHandler);
}

function getWeatherIcon(condition: string): string {
  const icons: Record<string, string> = {
    'clear': '☀️',
    'rain': '🌧️',
    'heavy_rain': '⛈️',
    'fog': '🌫️',
    'snow': '❄️',
    'storm': '⚡'
  };
  return icons[condition] || '🌤️';
}

function getAnomalyIcon(type: string): string {
  const icons: Record<string, string> = {
    'volume_spike': '📈',
    'speed_anomaly': '🏎️',
    'sudden_congestion': '🚦',
    'unusual_pattern': '🔄',
    'potential_incident': '🚨'
  };
  return icons[type] || '⚠️';
}

function getEventIcon(type: string): string {
  const icons: Record<string, string> = {
    'sports': '🏏',
    'festival': '🎉',
    'concert': '🎵',
    'rally': '📢'
  };
  return icons[type] || '📅';
}

// Initialize menu bar listeners after DOM is ready
setTimeout(setupMenuBarListeners, 100);

// Add sidebar toggle functionality
document.addEventListener('DOMContentLoaded', () => {
  // Add menu toggle functionality
  const menuToggle = document.getElementById('menu-toggle');
  const menuDropdown = document.getElementById('menu-dropdown');
  
  if (menuToggle && menuDropdown) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      menuDropdown.classList.toggle('show');
    });
    
    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (menuDropdown.classList.contains('show') && 
          e.target !== menuToggle && 
          !menuDropdown.contains(e.target as Node)) {
        menuDropdown.classList.remove('show');
      }
    });
  }
  
  const sidebar = document.getElementById('sidebar')
  const mapWrapper = document.getElementById('map-wrapper')
  const toggleButton = document.getElementById('toggle-sidebar')
  const showButton = document.getElementById('show-sidebar')
  
  if (sidebar && mapWrapper && toggleButton && showButton) {
    toggleButton.addEventListener('click', () => {
      sidebar.classList.add('collapsed')
      mapWrapper.classList.add('full-width')
      showButton.style.display = 'block'
    })
    
    showButton.addEventListener('click', () => {
      sidebar.classList.remove('collapsed')
      mapWrapper.classList.remove('full-width')
      showButton.style.display = 'none'
    })
  }
})