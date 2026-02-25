// Smart River Monitoring System - Heatmap Module

// Heatmap state
let heatmapInstance = null;
let riskLayers = {};
let currentForecastHour = 0;
let isPlaying = false;
let playInterval = null;
let overlayStates = {
    floodZones: true,
    population: false,
    infrastructure: true
};

// Initialize heatmap page
async function initializeHeatMapPage() {
    console.log('Initializing Heat Map page...');
    
    try {
        // Initialize the risk heat map
        initializeRiskHeatMap();
        
        // Load initial data
        await loadHeatmapData();
        
        // Initialize confidence gauge
        initializeConfidenceGauge();
        
        // Update time display
        updateTimeDisplay(0);
        
        console.log('Heat map page initialized successfully');
        
    } catch (error) {
        console.error('Error initializing heat map page:', error);
        showToast('Failed to load heat map data', 'danger');
    }
}

// Initialize risk heat map
function initializeRiskHeatMap() {
    const container = document.getElementById('risk-heatmap');
    if (!container) {
        console.error('Risk heatmap container not found');
        return;
    }
    
    // Default center (India - Godavari region)
    const defaultCenter = [18.7322, 84.3932];
    const defaultZoom = 10;
    
    // Create map instance
    heatmapInstance = L.map('risk-heatmap', {
        center: defaultCenter,
        zoom: defaultZoom,
        zoomControl: true,
        scrollWheelZoom: true,
        doubleClickZoom: true
    });
    
    // Add base layer
    addHeatmapBaseLayer('street');
    
    // Add risk overlays
    addRiskOverlays();
    
    // Add monitoring stations
    addMonitoringStations();
}

// Add base layer to heatmap
function addHeatmapBaseLayer(layerType = 'street') {
    // Remove existing tile layers
    heatmapInstance.eachLayer(function(layer) {
        if (layer instanceof L.TileLayer) {
            heatmapInstance.removeLayer(layer);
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
    
    tileLayer.addTo(heatmapInstance);
}

// Add risk overlays to map
function addRiskOverlays() {
    // High risk zones (circles around problematic areas)
    const highRiskZones = [
        {
            center: [18.6522, 84.4932], // Godavari Downstream (high water level)
            radius: 8000,
            risk: 'high'
        },
        {
            center: [18.7322, 84.3932], // Godavari Main Station (approaching warning)
            radius: 5000,
            risk: 'medium'
        }
    ];
    
    riskLayers.floodZones = L.layerGroup();
    
    highRiskZones.forEach((zone, index) => {
        const color = zone.risk === 'high' ? '#F44336' : '#FF9800';
        const opacity = zone.risk === 'high' ? 0.3 : 0.2;
        
        const circle = L.circle(zone.center, {
            radius: zone.radius,
            color: color,
            fillColor: color,
            fillOpacity: opacity,
            weight: 2
        });
        
        circle.bindPopup(`
            <div class="risk-zone-popup">
                <h4>${zone.risk === 'high' ? 'High' : 'Medium'} Risk Zone</h4>
                <p>Radius: ${(zone.radius / 1000).toFixed(1)}km</p>
                <p>Population at risk: ~${zone.risk === 'high' ? '2,500' : '1,200'}</p>
                <p>Risk level based on current water levels and forecast data</p>
            </div>
        `);
        
        riskLayers.floodZones.addLayer(circle);
    });
    
    // Add to map if enabled
    if (overlayStates.floodZones) {
        riskLayers.floodZones.addTo(heatmapInstance);
    }
    
    // Population density overlay (simulated)
    riskLayers.population = L.layerGroup();
    
    // Infrastructure overlay
    riskLayers.infrastructure = L.layerGroup();
    
    const infrastructurePoints = [
        { pos: [18.7500, 84.4100], type: 'hospital', name: 'District Hospital' },
        { pos: [18.7200, 84.3800], type: 'school', name: 'Primary School' },
        { pos: [18.6800, 84.4200], type: 'bridge', name: 'Main Bridge' },
        { pos: [18.6300, 84.4800], type: 'power', name: 'Power Substation' }
    ];
    
    infrastructurePoints.forEach(point => {
        const icon = getInfrastructureIcon(point.type);
        const marker = L.marker(point.pos, {
            icon: L.divIcon({
                className: 'infrastructure-marker',
                html: `<i class="fas ${icon}" style="color: #2196F3; font-size: 16px;"></i>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            })
        });
        
        marker.bindPopup(`
            <div class="infrastructure-popup">
                <h4>${point.name}</h4>
                <p>Type: ${point.type.charAt(0).toUpperCase() + point.type.slice(1)}</p>
                <p>Status: Operational</p>
            </div>
        `);
        
        riskLayers.infrastructure.addLayer(marker);
    });
    
    if (overlayStates.infrastructure) {
        riskLayers.infrastructure.addTo(heatmapInstance);
    }
}

// Get infrastructure icon
function getInfrastructureIcon(type) {
    const icons = {
        hospital: 'fa-hospital',
        school: 'fa-school',
        bridge: 'fa-road',
        power: 'fa-bolt'
    };
    return icons[type] || 'fa-building';
}

// Add monitoring stations to map
function addMonitoringStations() {
    if (!MOCK_DATA || !MOCK_DATA.sites) return;
    
    MOCK_DATA.sites.forEach(site => {
        const statusColors = {
            safe: '#4CAF50',
            warning: '#FF9800',
            danger: '#F44336',
            offline: '#9E9E9E'
        };
        
        const color = statusColors[site.status] || statusColors.offline;
        
        const marker = L.marker([site.location.lat, site.location.lng], {
            icon: L.divIcon({
                className: 'monitoring-station-marker',
                html: `
                    <div class="station-marker" style="background-color: ${color};">
                        <i class="fas fa-tint"></i>
                    </div>
                `,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            })
        });
        
        marker.bindPopup(`
            <div class="station-popup">
                <h4>${site.name}</h4>
                <p>Current Level: ${site.currentLevel.toFixed(1)}m</p>
                <p>Status: ${site.status.charAt(0).toUpperCase() + site.status.slice(1)}</p>
                <p>Battery: ${Math.round(site.batteryLevel)}%</p>
                <p>Last Update: ${new Date(site.lastUpdate).toLocaleString()}</p>
            </div>
        `);
        
        marker.addTo(heatmapInstance);
    });
}

// Load heatmap data
async function loadHeatmapData() {
    try {
        // Update risk statistics
        updateRiskStatistics();
        
        // Update forecast confidence
        updateForecastConfidence();
        
    } catch (error) {
        console.error('Error loading heatmap data:', error);
        throw error;
    }
}

// Update risk statistics
function updateRiskStatistics() {
    // Calculate risk areas based on current water levels
    const sites = MOCK_DATA?.sites || [];
    let highRisk = 0;
    let mediumRisk = 0;
    let lowRisk = 0;
    
    sites.forEach(site => {
        if (site.status === 'danger') {
            highRisk++;
        } else if (site.status === 'warning') {
            mediumRisk++;
        } else {
            lowRisk++;
        }
    });
    
    // Update the display
    const highRiskElement = document.getElementById('high-risk-count');
    const mediumRiskElement = document.getElementById('medium-risk-count');
    const lowRiskElement = document.getElementById('low-risk-count');
    
    if (highRiskElement) highRiskElement.textContent = highRisk;
    if (mediumRiskElement) mediumRiskElement.textContent = mediumRisk;
    if (lowRiskElement) lowRiskElement.textContent = lowRisk;
}

// Update forecast confidence based on time
function updateForecastConfidence() {
    const confidence6h = Math.max(85, 95 - currentForecastHour * 0.5);
    const confidence24h = Math.max(60, 85 - currentForecastHour * 1.2);
    const confidence48h = Math.max(45, 70 - currentForecastHour * 1.8);
    
    const elements = {
        '6h': document.querySelector('.confidence-item:nth-child(1) .confidence-value'),
        '24h': document.querySelector('.confidence-item:nth-child(2) .confidence-value'),
        '48h': document.querySelector('.confidence-item:nth-child(3) .confidence-value')
    };
    
    if (elements['6h']) {
        elements['6h'].textContent = `${Math.round(confidence6h)}%`;
        elements['6h'].className = `confidence-value ${getConfidenceClass(confidence6h)}`;
    }
    if (elements['24h']) {
        elements['24h'].textContent = `${Math.round(confidence24h)}%`;
        elements['24h'].className = `confidence-value ${getConfidenceClass(confidence24h)}`;
    }
    if (elements['48h']) {
        elements['48h'].textContent = `${Math.round(confidence48h)}%`;
        elements['48h'].className = `confidence-value ${getConfidenceClass(confidence48h)}`;
    }
}

// Get confidence class based on percentage
function getConfidenceClass(confidence) {
    if (confidence >= 80) return 'high';
    if (confidence >= 60) return 'medium';
    return 'low';
}

// Initialize confidence gauge
function initializeConfidenceGauge() {
    const canvas = document.getElementById('confidence-gauge');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    canvas.width = 120;
    canvas.height = 120;
    
    drawConfidenceGauge(ctx, 95 - currentForecastHour * 2);
}

// Draw confidence gauge
function drawConfidenceGauge(ctx, confidence) {
    const centerX = 60;
    const centerY = 60;
    const radius = 45;
    
    // Clear canvas
    ctx.clearRect(0, 0, 120, 120);
    
    // Draw background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 8;
    ctx.stroke();
    
    // Draw confidence arc
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (2 * Math.PI * confidence / 100);
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.strokeStyle = confidence >= 80 ? '#4CAF50' : confidence >= 60 ? '#FF9800' : '#F44336';
    ctx.lineWidth = 8;
    ctx.stroke();
    
    // Draw percentage text
    ctx.fillStyle = '#333';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(confidence)}%`, centerX, centerY);
}

// Switch heatmap layer
function switchHeatmapLayer(layerType) {
    // Update button states
    document.querySelectorAll('.layer-btn').forEach(btn => btn.classList.remove('active'));
    event.target.closest('.layer-btn').classList.add('active');
    
    // Switch layer
    addHeatmapBaseLayer(layerType);
    
    showToast(`Switched to ${layerType} layer`, 'info');
}

// Toggle overlay functions
function toggleFloodZones() {
    overlayStates.floodZones = document.getElementById('show-flood-zones').checked;
    
    if (overlayStates.floodZones && riskLayers.floodZones) {
        riskLayers.floodZones.addTo(heatmapInstance);
    } else if (riskLayers.floodZones) {
        heatmapInstance.removeLayer(riskLayers.floodZones);
    }
}

function togglePopulationDensity() {
    overlayStates.population = document.getElementById('show-population').checked;
    // Population overlay implementation would go here
    showToast(overlayStates.population ? 'Population overlay enabled' : 'Population overlay disabled', 'info');
}

function toggleInfrastructure() {
    overlayStates.infrastructure = document.getElementById('show-infrastructure').checked;
    
    if (overlayStates.infrastructure && riskLayers.infrastructure) {
        riskLayers.infrastructure.addTo(heatmapInstance);
    } else if (riskLayers.infrastructure) {
        heatmapInstance.removeLayer(riskLayers.infrastructure);
    }
}

// Update forecast time display
function updateForecastTime(hours) {
    currentForecastHour = parseInt(hours);
    updateTimeDisplay(currentForecastHour);
}

// Update time display
function updateTimeDisplay(hours) {
    const timeDisplay = document.getElementById('forecast-time-display');
    const statusLabel = document.getElementById('current-time-label');
    
    if (hours === 0) {
        if (timeDisplay) timeDisplay.textContent = 'Current';
        if (statusLabel) statusLabel.textContent = 'Current Conditions';
    } else {
        if (timeDisplay) timeDisplay.textContent = `+${hours}h`;
        if (statusLabel) statusLabel.textContent = `Forecast +${hours}h`;
    }
}

// Update risk visualization based on forecast time
function updateRiskVisualization(hours) {
    currentForecastHour = parseInt(hours);
    
    // Update confidence gauge
    const confidence = Math.max(50, 95 - hours * 1.5);
    const canvas = document.getElementById('confidence-gauge');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        drawConfidenceGauge(ctx, confidence);
    }
    
    // Update forecast confidence
    updateForecastConfidence();
    
    // Simulate risk zone changes based on forecast
    if (riskLayers.floodZones && overlayStates.floodZones) {
        // In a real implementation, this would update risk zones based on forecast data
        const intensity = Math.min(1, 0.2 + (hours / 48) * 0.3);
        // Update risk zone opacity or size based on forecast
    }
    
    showToast(`Updated forecast visualization for +${hours}h`, 'info');
}

// Play forecast animation
function playForecast() {
    const playBtn = document.getElementById('play-btn');
    const slider = document.getElementById('time-slider');
    
    if (isPlaying) {
        // Stop playing
        isPlaying = false;
        if (playInterval) {
            clearInterval(playInterval);
            playInterval = null;
        }
        playBtn.innerHTML = '<i class="fas fa-play"></i> Play';
    } else {
        // Start playing
        isPlaying = true;
        playBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
        
        playInterval = setInterval(() => {
            let currentValue = parseInt(slider.value);
            currentValue += 2; // Advance by 2 hours each step
            
            if (currentValue > 48) {
                currentValue = 0; // Reset to beginning
            }
            
            slider.value = currentValue;
            updateForecastTime(currentValue);
            updateRiskVisualization(currentValue);
            
        }, 1000); // Update every second
    }
}

// Reset forecast to current time
function resetForecast() {
    if (isPlaying) {
        playForecast(); // Stop if playing
    }
    
    const slider = document.getElementById('time-slider');
    if (slider) {
        slider.value = 0;
    }
    
    currentForecastHour = 0;
    updateTimeDisplay(0);
    updateRiskVisualization(0);
    
    showToast('Reset to current conditions', 'info');
}

// Export heatmap
function exportHeatmap() {
    // In a real implementation, this would export the map as an image
    showToast('Exporting heatmap... (Feature not implemented in demo)', 'info');
    
    // Simulate export
    setTimeout(() => {
        showToast('Heatmap export completed', 'success');
    }, 2000);
}

// Toggle legend visibility
function toggleLegend() {
    const legendContent = document.querySelector('.legend-content');
    const toggleBtn = document.querySelector('.legend-toggle i');
    
    if (legendContent.style.display === 'none') {
        legendContent.style.display = 'block';
        toggleBtn.classList.remove('fa-chevron-left');
        toggleBtn.classList.add('fa-chevron-right');
    } else {
        legendContent.style.display = 'none';
        toggleBtn.classList.remove('fa-chevron-right');
        toggleBtn.classList.add('fa-chevron-left');
    }
}

// Refresh heatmap data
async function refreshHeatmapData() {
    try {
        await loadHeatmapData();
        
        // Refresh monitoring stations
        heatmapInstance.eachLayer(function(layer) {
            if (layer instanceof L.Marker) {
                heatmapInstance.removeLayer(layer);
            }
        });
        addMonitoringStations();
        
        showToast('Heatmap data refreshed successfully', 'success');
        
    } catch (error) {
        console.error('Error refreshing heatmap data:', error);
        showToast('Failed to refresh heatmap data', 'danger');
    }
}

// Export functions
window.initializeHeatMapPageModule = initializeHeatMapPage;
window.switchHeatmapLayer = switchHeatmapLayer;
window.toggleFloodZones = toggleFloodZones;
window.togglePopulationDensity = togglePopulationDensity;
window.toggleInfrastructure = toggleInfrastructure;
window.updateForecastTime = updateForecastTime;
window.updateRiskVisualization = updateRiskVisualization;
window.playForecast = playForecast;
window.resetForecast = resetForecast;
window.exportHeatmap = exportHeatmap;
window.toggleLegend = toggleLegend;
window.refreshHeatmapData = refreshHeatmapData;