// Smart River Monitoring System - Maps Module

// Map instances and state
let maps = {};
let markers = {};
let currentMapLayer = 'street';

// Initialize map
function initializeMap(containerId, sitesData = []) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`Map container ${containerId} not found`);
        return null;
    }
    
    // Default center (India)
    const defaultCenter = [20.5937, 78.9629];
    const defaultZoom = 6;
    
    // Create map instance
    const map = L.map(containerId, {
        center: defaultCenter,
        zoom: defaultZoom,
        zoomControl: true,
        scrollWheelZoom: true,
        doubleClickZoom: true
    });
    
    // Add base layer
    addBaseLayer(map, currentMapLayer);
    
    // Store map instance
    maps[containerId] = map;
    markers[containerId] = [];
    
    // Add sites if provided
    if (sitesData && sitesData.length > 0) {
        addSiteMarkers(containerId, sitesData);
        fitMapToBounds(containerId, sitesData);
    }
    
    // Add map controls
    addMapControls(map, containerId);
    
    return map;
}

// Add base layer to map
function addBaseLayer(map, layerType = 'street') {
    // Remove existing layers
    map.eachLayer(function(layer) {
        if (layer instanceof L.TileLayer) {
            map.removeLayer(layer);
        }
    });
    
    let tileLayer;
    
    switch (layerType) {
        case 'satellite':
            tileLayer = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
                attribution: '© Google Maps'
            });
            break;
        case 'terrain':
            tileLayer = L.tileLayer('https://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
                attribution: '© Google Maps'
            });
            break;
        case 'street':
        default:
            tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '© OpenStreetMap contributors'
            });
    }
    
    tileLayer.addTo(map);
    currentMapLayer = layerType;
}

// Add site markers to map
function addSiteMarkers(containerId, sitesData) {
    const map = maps[containerId];
    if (!map) return;
    
    // Clear existing markers
    clearMarkers(containerId);
    
    sitesData.forEach(site => {
        const marker = createSiteMarker(site);
        marker.addTo(map);
        markers[containerId].push(marker);
    });
}

// Create marker for a site
function createSiteMarker(site) {
    // Determine marker color based on status
    const statusColors = {
        safe: '#4CAF50',
        warning: '#FF9800', 
        danger: '#F44336',
        offline: '#9E9E9E'
    };
    
    const color = statusColors[site.status] || statusColors.offline;
    
    // Create custom icon
    const customIcon = L.divIcon({
        className: 'custom-marker',
        html: `
            <div class="marker-pin" style="background-color: ${color};">
                <i class="fas fa-tint"></i>
            </div>
            <div class="marker-pulse" style="background-color: ${color};"></div>
        `,
        iconSize: [30, 40],
        iconAnchor: [15, 40],
        popupAnchor: [0, -40]
    });
    
    // Create marker
    const marker = L.marker([site.location.lat, site.location.lng], {
        icon: customIcon
    });
    
    // Create popup content
    const popupContent = createMarkerPopup(site);
    marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'site-popup'
    });
    
    // Add click event to show site details
    marker.on('click', function() {
        showSiteDetails(site.id);
    });
    
    return marker;
}

// Create popup content for marker
function createMarkerPopup(site) {
    const lastUpdateTime = new Date(site.lastUpdate).toLocaleString();
    const statusClass = site.status;
    const statusText = site.status.charAt(0).toUpperCase() + site.status.slice(1);
    
    return `
        <div class="site-popup-content">
            <div class="site-header">
                <h4>${site.name}</h4>
                <span class="site-id">${site.id}</span>
            </div>
            
            <div class="site-metrics">
                <div class="metric">
                    <i class="fas fa-tint"></i>
                    <span class="metric-label">Water Level</span>
                    <span class="metric-value">${site.currentLevel.toFixed(1)}m</span>
                </div>
                
                <div class="metric">
                    <i class="fas fa-battery-three-quarters"></i>
                    <span class="metric-label">Battery</span>
                    <span class="metric-value">${Math.round(site.batteryLevel)}%</span>
                </div>
                
                <div class="metric">
                    <i class="fas fa-wifi"></i>
                    <span class="metric-label">Connectivity</span>
                    <span class="metric-value">${site.connectivity.toUpperCase()}</span>
                </div>
            </div>
            
            <div class="site-status">
                <span class="status-indicator ${statusClass}">
                    <i class="fas fa-circle"></i>
                    ${statusText}
                </span>
            </div>
            
            <div class="site-updated">
                <small>Last updated: ${lastUpdateTime}</small>
            </div>
            
            <div class="site-actions">
                <button onclick="showSiteDetails('${site.id}')" class="btn btn-primary btn-sm">
                    View Details
                </button>
            </div>
        </div>
    `;
}

// Clear markers from map
function clearMarkers(containerId) {
    if (markers[containerId]) {
        markers[containerId].forEach(marker => {
            marker.remove();
        });
        markers[containerId] = [];
    }
}

// Fit map to show all sites
function fitMapToBounds(containerId, sitesData) {
    const map = maps[containerId];
    if (!map || !sitesData || sitesData.length === 0) return;
    
    if (sitesData.length === 1) {
        // Single site - center on it
        const site = sitesData[0];
        map.setView([site.location.lat, site.location.lng], 12);
    } else {
        // Multiple sites - fit bounds
        const group = L.featureGroup(markers[containerId]);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

// Add map controls
function addMapControls(map, containerId) {
    // Layer control
    const baseLayers = {
        'Street': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
        }),
        'Satellite': L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
            attribution: '© Google'
        }),
        'Terrain': L.tileLayer('https://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
            attribution: '© Google'
        })
    };
    
    // Add layer control
    L.control.layers(baseLayers).addTo(map);
    
    // Custom controls container
    const customControls = L.control({ position: 'topright' });
    
    customControls.onAdd = function() {
        const div = L.DomUtil.create('div', 'map-controls');
        
        div.innerHTML = `
            <button class="map-control-btn" onclick="zoomToFit('${containerId}')" title="Fit to sites">
                <i class="fas fa-expand-arrows-alt"></i>
            </button>
            <button class="map-control-btn" onclick="refreshMapData('${containerId}')" title="Refresh data">
                <i class="fas fa-sync-alt"></i>
            </button>
        `;
        
        // Prevent map interaction when clicking controls
        L.DomEvent.disableClickPropagation(div);
        
        return div;
    };
    
    customControls.addTo(map);
}

// Toggle map layer
function toggleMapLayer(layerType) {
    Object.keys(maps).forEach(containerId => {
        const map = maps[containerId];
        if (map) {
            addBaseLayer(map, layerType);
        }
    });
}

// Zoom to fit all markers
function zoomToFit(containerId = 'dashboard-map') {
    const map = maps[containerId];
    if (!map || !markers[containerId] || markers[containerId].length === 0) return;
    
    const group = L.featureGroup(markers[containerId]);
    map.fitBounds(group.getBounds().pad(0.1));
}

// Refresh map data
async function refreshMapData(containerId = 'dashboard-map') {
    try {
        const response = await RiverAPI.getSites();
        
        if (response.success) {
            addSiteMarkers(containerId, response.data);
            showToast('Map data refreshed', 'success');
        }
        
    } catch (error) {
        console.error('Error refreshing map data:', error);
        showToast('Failed to refresh map data', 'danger');
    }
}

// Show site details (to be connected with site detail page)
function showSiteDetails(siteId) {
    // For now, just show page transition
    // This will be connected to the site detail page later
    console.log('Show site details for:', siteId);
    showToast(`Loading details for site ${siteId}...`, 'info');
    
    // Simulate navigation to site detail page
    setTimeout(() => {
        showPage('sites');
    }, 500);
}

// Update marker status (for real-time updates)
function updateMarkerStatus(containerId, siteId, newStatus) {
    if (!markers[containerId]) return;
    
    const marker = markers[containerId].find(m => 
        m.options.siteId === siteId
    );
    
    if (marker) {
        // Update marker color
        const statusColors = {
            safe: '#4CAF50',
            warning: '#FF9800',
            danger: '#F44336',
            offline: '#9E9E9E'
        };
        
        const color = statusColors[newStatus] || statusColors.offline;
        
        // Update marker icon
        const newIcon = L.divIcon({
            className: 'custom-marker',
            html: `
                <div class="marker-pin" style="background-color: ${color};">
                    <i class="fas fa-tint"></i>
                </div>
                <div class="marker-pulse" style="background-color: ${color};"></div>
            `,
            iconSize: [30, 40],
            iconAnchor: [15, 40],
            popupAnchor: [0, -40]
        });
        
        marker.setIcon(newIcon);
    }
}

// Initialize risk heat map (for heat map page)
function initializeRiskHeatMap(containerId) {
    const map = initializeMap(containerId);
    
    if (map) {
        // Add risk overlay layers
        addRiskOverlays(map);
        
        // Add time control
        addTimeControl(map);
        
        // Add legend
        addRiskLegend(map);
    }
    
    return map;
}

// Add risk overlay layers
function addRiskOverlays(map) {
    // This would typically come from a risk modeling service
    // For now, we'll simulate risk zones around our sensors
    
    const riskZones = [
        {
            center: [18.7322, 84.3932], // Godavari Main Station
            radius: 5000,
            risk: 'high',
            opacity: 0.3
        },
        {
            center: [18.6522, 84.4932], // Godavari Downstream
            radius: 8000,
            risk: 'medium',
            opacity: 0.2
        }
    ];
    
    const riskColors = {
        low: '#4CAF50',
        medium: '#FF9800',
        high: '#F44336'
    };
    
    riskZones.forEach(zone => {
        const circle = L.circle(zone.center, {
            radius: zone.radius,
            color: riskColors[zone.risk],
            fillColor: riskColors[zone.risk],
            fillOpacity: zone.opacity,
            weight: 2
        });
        
        circle.addTo(map);
        
        circle.bindPopup(`
            <strong>Risk Zone</strong><br>
            Level: ${zone.risk.charAt(0).toUpperCase() + zone.risk.slice(1)}<br>
            Radius: ${zone.radius / 1000}km
        `);
    });
}

// Add time control for forecast
function addTimeControl(map) {
    const timeControl = L.control({ position: 'bottomleft' });
    
    timeControl.onAdd = function() {
        const div = L.DomUtil.create('div', 'time-control');
        
        div.innerHTML = `
            <div class="time-control-content">
                <label for="forecast-time">Forecast Time:</label>
                <input type="range" id="forecast-time" min="0" max="48" value="0" step="1">
                <span id="forecast-time-label">Current</span>
            </div>
        `;
        
        // Add event listener for time slider
        const slider = div.querySelector('#forecast-time');
        const label = div.querySelector('#forecast-time-label');
        
        slider.addEventListener('input', function() {
            const hours = parseInt(this.value);
            if (hours === 0) {
                label.textContent = 'Current';
            } else {
                label.textContent = `+${hours}h`;
            }
            
            // Update risk visualization based on forecast time
            updateRiskForecast(map, hours);
        });
        
        L.DomEvent.disableClickPropagation(div);
        
        return div;
    };
    
    timeControl.addTo(map);
}

// Add risk legend
function addRiskLegend(map) {
    const legend = L.control({ position: 'bottomright' });
    
    legend.onAdd = function() {
        const div = L.DomUtil.create('div', 'risk-legend');
        
        div.innerHTML = `
            <h4>Risk Level</h4>
            <div class="legend-item">
                <span class="legend-color" style="background: #4CAF50;"></span>
                Low Risk
            </div>
            <div class="legend-item">
                <span class="legend-color" style="background: #FF9800;"></span>
                Medium Risk
            </div>
            <div class="legend-item">
                <span class="legend-color" style="background: #F44336;"></span>
                High Risk
            </div>
        `;
        
        return div;
    };
    
    legend.addTo(map);
}

// Update risk forecast visualization
function updateRiskForecast(map, forecastHours) {
    // This would update the risk zones based on forecast data
    // For demo purposes, we'll just show a simple animation
    
    console.log(`Updating risk forecast for +${forecastHours} hours`);
    
    // In a real implementation, this would:
    // 1. Fetch forecast data for the specified time
    // 2. Update risk zones based on predicted water levels
    // 3. Animate the transition between current and forecasted risk
}

// Export functions
window.initializeMap = initializeMap;
window.addSiteMarkers = addSiteMarkers;
window.toggleMapLayer = toggleMapLayer;
window.zoomToFit = zoomToFit;
window.refreshMapData = refreshMapData;
window.showSiteDetails = showSiteDetails;
window.initializeRiskHeatMap = initializeRiskHeatMap;

// Add custom CSS for markers and popups
const mapStyles = `
    .custom-marker {
        position: relative;
    }
    
    .marker-pin {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        border: 2px solid white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        position: relative;
        z-index: 2;
    }
    
    .marker-pulse {
        position: absolute;
        top: -3px;
        left: -3px;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        animation: pulse 2s infinite;
        opacity: 0.6;
        z-index: 1;
    }
    
    @keyframes pulse {
        0% {
            transform: scale(0.8);
            opacity: 0.8;
        }
        50% {
            transform: scale(1.2);
            opacity: 0.4;
        }
        100% {
            transform: scale(0.8);
            opacity: 0.8;
        }
    }
    
    .site-popup-content {
        font-family: inherit;
    }
    
    .site-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid #eee;
    }
    
    .site-header h4 {
        margin: 0;
        color: #333;
        font-size: 16px;
    }
    
    .site-id {
        background: #f0f0f0;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 12px;
        color: #666;
    }
    
    .site-metrics {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 12px;
    }
    
    .metric {
        display: flex;
        align-items: center;
        gap: 8px;
    }
    
    .metric i {
        width: 16px;
        text-align: center;
        color: #666;
    }
    
    .metric-label {
        flex: 1;
        font-size: 13px;
        color: #666;
    }
    
    .metric-value {
        font-weight: 600;
        color: #333;
        font-size: 13px;
    }
    
    .site-status {
        margin-bottom: 8px;
    }
    
    .status-indicator {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
    }
    
    .status-indicator.safe {
        background: #e8f5e8;
        color: #4caf50;
    }
    
    .status-indicator.warning {
        background: #fff3e0;
        color: #ff9800;
    }
    
    .status-indicator.danger {
        background: #ffebee;
        color: #f44336;
    }
    
    .status-indicator i {
        font-size: 8px;
    }
    
    .site-updated {
        margin-bottom: 12px;
        color: #999;
        font-size: 11px;
    }
    
    .site-actions .btn {
        background: #2196f3;
        color: white;
        border: none;
        padding: 6px 12px;
        border-radius: 4px;
        font-size: 12px;
        cursor: pointer;
        transition: background 0.2s;
    }
    
    .site-actions .btn:hover {
        background: #1976d2;
    }
    
    .map-controls {
        display: flex;
        flex-direction: column;
        gap: 4px;
        background: white;
        border-radius: 4px;
        box-shadow: 0 1px 5px rgba(0,0,0,0.4);
    }
    
    .map-control-btn {
        width: 34px;
        height: 34px;
        background: white;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        color: #333;
        transition: background 0.2s;
    }
    
    .map-control-btn:hover {
        background: #f5f5f5;
    }
    
    .map-control-btn:first-child {
        border-radius: 4px 4px 0 0;
    }
    
    .map-control-btn:last-child {
        border-radius: 0 0 4px 4px;
    }
    
    .time-control {
        background: white;
        padding: 12px;
        border-radius: 4px;
        box-shadow: 0 1px 5px rgba(0,0,0,0.4);
        min-width: 200px;
    }
    
    .time-control-content label {
        display: block;
        margin-bottom: 6px;
        font-size: 12px;
        font-weight: 500;
        color: #333;
    }
    
    .time-control-content input {
        width: 100%;
        margin-bottom: 6px;
    }
    
    .time-control-content span {
        font-size: 12px;
        color: #666;
    }
    
    .risk-legend {
        background: white;
        padding: 12px;
        border-radius: 4px;
        box-shadow: 0 1px 5px rgba(0,0,0,0.4);
    }
    
    .risk-legend h4 {
        margin: 0 0 8px 0;
        font-size: 14px;
        color: #333;
    }
    
    .legend-item {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 4px;
        font-size: 12px;
        color: #666;
    }
    
    .legend-color {
        width: 16px;
        height: 12px;
        border-radius: 2px;
    }
`;

// Inject map styles
const mapStyleSheet = document.createElement('style');
mapStyleSheet.textContent = mapStyles;
document.head.appendChild(mapStyleSheet);