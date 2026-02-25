// Smart River Monitoring System - Data Layer

// Mock data for demonstration
const MOCK_DATA = {
    sites: [
        {
            id: 'RS-001',
            name: 'Godavari Main Station',
            location: { lat: 18.7322, lng: 84.3932 },
            currentLevel: 3.2,
            maxLevel: 5.0,
            warningThreshold: 3.5,
            dangerThreshold: 4.2,
            batteryLevel: 78,
            connectivity: 'wifi',
            tiltReading: { pitch: 0.2, roll: 0.1 },
            deviceHealth: 92,
            lastUpdate: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
            status: 'warning'
        },
        {
            id: 'RS-002',
            name: 'Godavari Upstream',
            location: { lat: 18.8122, lng: 84.2932 },
            currentLevel: 2.4,
            maxLevel: 4.5,
            warningThreshold: 3.0,
            dangerThreshold: 3.8,
            batteryLevel: 85,
            connectivity: 'wifi',
            tiltReading: { pitch: 0.1, roll: 0.0 },
            deviceHealth: 95,
            lastUpdate: new Date(Date.now() - 2 * 60 * 1000), // 2 minutes ago
            status: 'safe'
        },
        {
            id: 'RS-003',
            name: 'Godavari Downstream',
            location: { lat: 18.6522, lng: 84.4932 },
            currentLevel: 4.8,
            maxLevel: 5.5,
            warningThreshold: 4.0,
            dangerThreshold: 5.0,
            batteryLevel: 15,
            connectivity: 'gsm',
            tiltReading: { pitch: 0.8, roll: 0.3 },
            deviceHealth: 65,
            lastUpdate: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
            status: 'danger'
        },
        {
            id: 'RS-004',
            name: 'Krishna River Point A',
            location: { lat: 16.5062, lng: 81.8040 },
            currentLevel: 2.1,
            maxLevel: 4.0,
            warningThreshold: 2.8,
            dangerThreshold: 3.5,
            batteryLevel: 92,
            connectivity: 'wifi',
            tiltReading: { pitch: 0.0, roll: 0.1 },
            deviceHealth: 98,
            lastUpdate: new Date(Date.now() - 1 * 60 * 1000), // 1 minute ago
            status: 'safe'
        },
        {
            id: 'RS-005',
            name: 'Krishna River Point B',
            location: { lat: 16.4162, lng: 81.7040 },
            currentLevel: 3.6,
            maxLevel: 4.2,
            warningThreshold: 3.2,
            dangerThreshold: 3.8,
            batteryLevel: 67,
            connectivity: 'wifi',
            tiltReading: { pitch: 0.3, roll: 0.2 },
            deviceHealth: 88,
            lastUpdate: new Date(Date.now() - 8 * 60 * 1000), // 8 minutes ago
            status: 'warning'
        }
    ],
    
    alerts: [
        {
            id: 'ALERT-001',
            siteId: 'RS-001',
            siteName: 'Godavari Main Station',
            type: 'water_level',
            severity: 'warning',
            message: 'Water level approaching warning threshold (3.2m / 3.5m)',
            timestamp: new Date(Date.now() - 10 * 60 * 1000),
            acknowledged: false,
            status: 'active'
        },
        {
            id: 'ALERT-002',
            siteId: 'RS-003',
            siteName: 'Godavari Downstream',
            type: 'water_level',
            severity: 'danger',
            message: 'CRITICAL: Water level exceeded safe threshold (4.8m / 5.0m)',
            timestamp: new Date(Date.now() - 25 * 60 * 1000),
            acknowledged: true,
            acknowledgedBy: 'operator@rivermonitor.com',
            acknowledgedAt: new Date(Date.now() - 20 * 60 * 1000),
            status: 'acknowledged'
        },
        {
            id: 'ALERT-003',
            siteId: 'RS-003',
            siteName: 'Godavari Downstream',
            type: 'battery',
            severity: 'warning',
            message: 'Low battery warning: 15% remaining',
            timestamp: new Date(Date.now() - 45 * 60 * 1000),
            acknowledged: false,
            status: 'active'
        },
        {
            id: 'ALERT-004',
            siteId: 'RS-003',
            siteName: 'Godavari Downstream',
            type: 'tilt',
            severity: 'warning',
            message: 'Device tilt detected: pitch 0.8°, roll 0.3°',
            timestamp: new Date(Date.now() - 60 * 60 * 1000),
            acknowledged: false,
            status: 'active'
        }
    ],
    
    historicalData: {
        'RS-001': generateHistoricalData(3.2, 30), // 30 data points
        'RS-002': generateHistoricalData(2.4, 30),
        'RS-003': generateHistoricalData(4.8, 30),
        'RS-004': generateHistoricalData(2.1, 30),
        'RS-005': generateHistoricalData(3.6, 30)
    },
    
    forecastData: {
        'RS-001': generateForecastData(3.2, 48), // 48 hours forecast
        'RS-002': generateForecastData(2.4, 48),
        'RS-003': generateForecastData(4.8, 48),
        'RS-004': generateForecastData(2.1, 48),
        'RS-005': generateForecastData(3.6, 48)
    }
};

// Generate historical water level data
function generateHistoricalData(currentLevel, hours) {
    const data = [];
    const now = new Date();
    
    for (let i = hours; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000);
        const variation = (Math.random() - 0.5) * 0.8; // ±0.4m variation
        const trendFactor = Math.sin((i / hours) * Math.PI) * 0.3; // Slight trend
        const level = Math.max(0.5, currentLevel + variation + trendFactor);
        
        data.push({
            timestamp,
            waterLevel: parseFloat(level.toFixed(2)),
            tilt: {
                pitch: parseFloat((Math.random() * 0.4 - 0.2).toFixed(2)),
                roll: parseFloat((Math.random() * 0.3 - 0.15).toFixed(2))
            },
            temperature: parseFloat((20 + Math.random() * 15).toFixed(1)),
            batteryLevel: Math.max(10, 100 - i * 2 + Math.random() * 10)
        });
    }
    
    return data;
}

// Generate forecast data
function generateForecastData(currentLevel, hours) {
    const data = [];
    const now = new Date();
    
    for (let i = 1; i <= hours; i++) {
        const timestamp = new Date(now.getTime() + i * 60 * 60 * 1000);
        
        // Simulate weather influence and seasonal patterns
        const weatherFactor = Math.sin(i / 12) * 0.5; // 12-hour weather cycle
        const seasonalTrend = Math.cos(i / 168) * 0.2; // Weekly seasonal trend
        const randomVariation = (Math.random() - 0.5) * 0.3;
        
        const predictedLevel = currentLevel + weatherFactor + seasonalTrend + randomVariation;
        const confidence = Math.max(0.6, 0.95 - (i / hours) * 0.3); // Decreasing confidence over time
        
        data.push({
            timestamp,
            predictedLevel: parseFloat(Math.max(0.5, predictedLevel).toFixed(2)),
            confidenceHigh: parseFloat((predictedLevel + confidence * 0.5).toFixed(2)),
            confidenceLow: parseFloat(Math.max(0.5, predictedLevel - confidence * 0.5).toFixed(2)),
            confidence: parseFloat((confidence * 100).toFixed(1))
        });
    }
    
    return data;
}

// API Simulation Functions
const API = {
    // Get all sites
    async getSites() {
        await simulateNetworkDelay();
        return {
            success: true,
            data: MOCK_DATA.sites,
            timestamp: new Date().toISOString()
        };
    },
    
    // Get specific site data
    async getSite(siteId) {
        await simulateNetworkDelay();
        const site = MOCK_DATA.sites.find(s => s.id === siteId);
        
        if (!site) {
            return {
                success: false,
                error: 'Site not found',
                timestamp: new Date().toISOString()
            };
        }
        
        return {
            success: true,
            data: {
                ...site,
                historicalData: MOCK_DATA.historicalData[siteId] || [],
                forecastData: MOCK_DATA.forecastData[siteId] || []
            },
            timestamp: new Date().toISOString()
        };
    },
    
    // Get dashboard summary
    async getDashboardSummary() {
        await simulateNetworkDelay();
        
        const sites = MOCK_DATA.sites;
        const totalSites = sites.length;
        const onlineSites = sites.filter(s => 
            new Date() - s.lastUpdate < 10 * 60 * 1000 // Online if updated within 10 minutes
        ).length;
        const warningSites = sites.filter(s => s.status === 'warning').length;
        const dangerSites = sites.filter(s => s.status === 'danger').length;
        
        const avgWaterLevel = sites.reduce((sum, s) => sum + s.currentLevel, 0) / totalSites;
        const avgBatteryLevel = sites.reduce((sum, s) => sum + s.batteryLevel, 0) / totalSites;
        const avgDeviceHealth = sites.reduce((sum, s) => sum + s.deviceHealth, 0) / totalSites;
        
        return {
            success: true,
            data: {
                totalSites,
                onlineSites,
                warningSites,
                dangerSites,
                offlineSites: totalSites - onlineSites,
                avgWaterLevel: parseFloat(avgWaterLevel.toFixed(2)),
                avgBatteryLevel: parseFloat(avgBatteryLevel.toFixed(1)),
                avgDeviceHealth: parseFloat(avgDeviceHealth.toFixed(1)),
                connectivityStats: {
                    wifi: sites.filter(s => s.connectivity === 'wifi').length,
                    gsm: sites.filter(s => s.connectivity === 'gsm').length,
                    offline: sites.filter(s => s.connectivity === 'offline').length
                }
            },
            timestamp: new Date().toISOString()
        };
    },
    
    // Get alerts
    async getAlerts(filters = {}) {
        await simulateNetworkDelay();
        
        let alerts = [...MOCK_DATA.alerts];
        
        // Apply filters
        if (filters.severity) {
            alerts = alerts.filter(a => a.severity === filters.severity);
        }
        
        if (filters.status) {
            alerts = alerts.filter(a => a.status === filters.status);
        }
        
        if (filters.siteId) {
            alerts = alerts.filter(a => a.siteId === filters.siteId);
        }
        
        // Sort by timestamp (newest first)
        alerts.sort((a, b) => b.timestamp - a.timestamp);
        
        return {
            success: true,
            data: alerts,
            timestamp: new Date().toISOString()
        };
    },
    
    // Acknowledge alert
    async acknowledgeAlert(alertId, userId) {
        await simulateNetworkDelay();
        
        const alert = MOCK_DATA.alerts.find(a => a.id === alertId);
        
        if (!alert) {
            return {
                success: false,
                error: 'Alert not found',
                timestamp: new Date().toISOString()
            };
        }
        
        alert.acknowledged = true;
        alert.acknowledgedBy = userId;
        alert.acknowledgedAt = new Date();
        alert.status = 'acknowledged';
        
        return {
            success: true,
            data: alert,
            timestamp: new Date().toISOString()
        };
    },
    
    // Get historical data
    async getHistoricalData(siteId, period = '24h') {
        await simulateNetworkDelay();
        
        const data = MOCK_DATA.historicalData[siteId];
        
        if (!data) {
            return {
                success: false,
                error: 'Site data not found',
                timestamp: new Date().toISOString()
            };
        }
        
        // Filter data based on period
        const now = new Date();
        let cutoffTime;
        
        switch (period) {
            case '1h':
                cutoffTime = new Date(now.getTime() - 60 * 60 * 1000);
                break;
            case '24h':
                cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                break;
            case '7d':
                cutoffTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            default:
                cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        }
        
        const filteredData = data.filter(d => d.timestamp >= cutoffTime);
        
        return {
            success: true,
            data: filteredData,
            timestamp: new Date().toISOString()
        };
    },
    
    // Get forecast data
    async getForecastData(siteId) {
        await simulateNetworkDelay();
        
        const data = MOCK_DATA.forecastData[siteId];
        
        if (!data) {
            return {
                success: false,
                error: 'Site forecast not found',
                timestamp: new Date().toISOString()
            };
        }
        
        return {
            success: true,
            data: data,
            timestamp: new Date().toISOString()
        };
    },
    
    // Update site settings
    async updateSiteSettings(siteId, settings) {
        await simulateNetworkDelay();
        
        const site = MOCK_DATA.sites.find(s => s.id === siteId);
        
        if (!site) {
            return {
                success: false,
                error: 'Site not found',
                timestamp: new Date().toISOString()
            };
        }
        
        // Update site settings
        Object.assign(site, settings);
        
        return {
            success: true,
            data: site,
            timestamp: new Date().toISOString()
        };
    }
};

// Simulate network delay
async function simulateNetworkDelay(min = 200, max = 1000) {
    const delay = Math.random() * (max - min) + min;
    await new Promise(resolve => setTimeout(resolve, delay));
}

// Real-time data simulation
function startDataSimulation() {
    setInterval(() => {
        // Update water levels slightly
        MOCK_DATA.sites.forEach(site => {
            const variation = (Math.random() - 0.5) * 0.1; // Small random variation
            site.currentLevel = Math.max(0.5, site.currentLevel + variation);
            site.currentLevel = parseFloat(site.currentLevel.toFixed(2));
            site.lastUpdate = new Date();
            
            // Update status based on new level
            if (site.currentLevel >= site.dangerThreshold) {
                site.status = 'danger';
            } else if (site.currentLevel >= site.warningThreshold) {
                site.status = 'warning';
            } else {
                site.status = 'safe';
            }
            
            // Slight battery drain
            site.batteryLevel = Math.max(5, site.batteryLevel - 0.01);
        });
        
        // Generate new alerts occasionally
        if (Math.random() < 0.1) { // 10% chance every interval
            generateRandomAlert();
        }
        
    }, 30000); // Update every 30 seconds
}

// Generate random alert for simulation
function generateRandomAlert() {
    const site = MOCK_DATA.sites[Math.floor(Math.random() * MOCK_DATA.sites.length)];
    const alertTypes = ['water_level', 'battery', 'connectivity', 'tilt'];
    const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
    
    let severity, message;
    
    switch (alertType) {
        case 'water_level':
            severity = site.status === 'danger' ? 'danger' : 'warning';
            message = `Water level ${severity === 'danger' ? 'critical' : 'warning'}: ${site.currentLevel}m`;
            break;
        case 'battery':
            severity = site.batteryLevel < 20 ? 'warning' : 'info';
            message = `Battery level: ${site.batteryLevel.toFixed(0)}%`;
            break;
        case 'connectivity':
            severity = 'warning';
            message = 'Intermittent connectivity detected';
            break;
        case 'tilt':
            severity = 'warning';
            message = `Device tilt detected: ${site.tiltReading.pitch}°`;
            break;
    }
    
    const alert = {
        id: `ALERT-${Date.now()}`,
        siteId: site.id,
        siteName: site.name,
        type: alertType,
        severity,
        message,
        timestamp: new Date(),
        acknowledged: false,
        status: 'active'
    };
    
    MOCK_DATA.alerts.unshift(alert); // Add to beginning
    
    // Keep only last 50 alerts
    if (MOCK_DATA.alerts.length > 50) {
        MOCK_DATA.alerts = MOCK_DATA.alerts.slice(0, 50);
    }
}

// Export API and data
window.RiverAPI = API;
window.MOCK_DATA = MOCK_DATA;

// Start data simulation when the page loads
document.addEventListener('DOMContentLoaded', function() {
    startDataSimulation();
});