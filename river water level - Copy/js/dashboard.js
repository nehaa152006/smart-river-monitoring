// Smart River Monitoring System - Dashboard Module

// Dashboard state
let dashboardData = null;
let dashboardCharts = {};

// Initialize dashboard
async function initializeDashboard() {
    console.log('Initializing dashboard...');
    
    try {
        // Load dashboard data
        await loadDashboardData();
        
        // Initialize charts
        initializeDashboardCharts();
        
        // Initialize map
        initializeDashboardMap();
        
        console.log('Dashboard initialized successfully');
        
    } catch (error) {
        console.error('Error initializing dashboard:', error);
        showToast('Failed to load dashboard data', 'danger');
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        // Get dashboard summary
        const summaryResponse = await RiverAPI.getDashboardSummary();
        
        if (summaryResponse.success) {
            dashboardData = summaryResponse.data;
            updateDashboardWidgets(dashboardData);
        }
        
        // Get sites data for map
        const sitesResponse = await RiverAPI.getSites();
        
        if (sitesResponse.success) {
            dashboardData.sites = sitesResponse.data;
        }
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        throw error;
    }
}

// Update dashboard widgets
function updateDashboardWidgets(data) {
    // Update water level widget
    updateWaterLevelWidget(data);
    
    // Update device health widget
    updateDeviceHealthWidget(data);
    
    // Update connectivity widget
    updateConnectivityWidget(data);
    
    // Update battery widget
    updateBatteryWidget(data);
    
    // Update notification badge
    updateNotificationBadge();
}

// Update water level widget
function updateWaterLevelWidget(data) {
    const levelElement = document.getElementById('current-level');
    const statusElement = document.querySelector('.level-status');
    
    if (levelElement) {
        levelElement.textContent = data.avgWaterLevel.toFixed(1);
    }
    
    if (statusElement) {
        // Determine status based on average level
        let statusClass = 'safe';
        let statusText = 'Safe Level';
        let statusIcon = 'fa-check-circle';
        
        if (data.dangerSites > 0) {
            statusClass = 'danger';
            statusText = 'Critical Level';
            statusIcon = 'fa-exclamation-triangle';
        } else if (data.warningSites > 0) {
            statusClass = 'warning';
            statusText = 'Warning Level';
            statusIcon = 'fa-exclamation-triangle';
        }
        
        statusElement.className = `level-status ${statusClass}`;
        statusElement.innerHTML = `
            <i class="fas ${statusIcon}"></i>
            <span>${statusText}</span>
        `;
    }
}

// Update device health widget
function updateDeviceHealthWidget(data) {
    const healthElement = document.getElementById('health-score');
    
    if (healthElement) {
        healthElement.textContent = Math.round(data.avgDeviceHealth);
        
        // Update color based on health score
        const healthScore = data.avgDeviceHealth;
        if (healthScore >= 90) {
            healthElement.style.color = 'var(--color-safe)';
        } else if (healthScore >= 70) {
            healthElement.style.color = 'var(--color-warning)';
        } else {
            healthElement.style.color = 'var(--color-danger)';
        }
    }
    
    // Update health breakdown bars
    const batteryFill = document.querySelector('.health-item:first-child .health-fill');
    const connectivityFill = document.querySelector('.health-item:last-child .health-fill');
    
    if (batteryFill) {
        batteryFill.style.width = `${data.avgBatteryLevel}%`;
        batteryFill.parentElement.nextElementSibling.textContent = `${Math.round(data.avgBatteryLevel)}%`;
    }
    
    if (connectivityFill) {
        const connectivityPercent = Math.round((data.onlineSites / data.totalSites) * 100);
        connectivityFill.style.width = `${connectivityPercent}%`;
        connectivityFill.parentElement.nextElementSibling.textContent = `${connectivityPercent}%`;
    }
}

// Update connectivity widget
function updateConnectivityWidget(data) {
    const onlineElement = document.querySelector('.stat-value.online');
    const warningElement = document.querySelector('.stat-value.warning');
    const offlineElement = document.querySelector('.stat-value.offline');
    
    if (onlineElement) {
        onlineElement.textContent = data.onlineSites;
    }
    
    if (warningElement) {
        warningElement.textContent = data.warningSites;
    }
    
    if (offlineElement) {
        offlineElement.textContent = data.offlineSites;
    }
}

// Update battery widget
function updateBatteryWidget(data) {
    const batteryElement = document.querySelector('.battery-value');
    const lowBatteryElement = document.querySelector('.low-battery-count');
    
    if (batteryElement) {
        batteryElement.textContent = Math.round(data.avgBatteryLevel);
        
        // Update color based on battery level
        const batteryLevel = data.avgBatteryLevel;
        if (batteryLevel >= 50) {
            batteryElement.style.color = 'var(--color-safe)';
        } else if (batteryLevel >= 20) {
            batteryElement.style.color = 'var(--color-warning)';
        } else {
            batteryElement.style.color = 'var(--color-danger)';
        }
    }
    
    if (lowBatteryElement && data.sites) {
        const lowBatteryCount = data.sites.filter(site => site.batteryLevel < 20).length;
        lowBatteryElement.textContent = lowBatteryCount;
    }
}

// Update notification badge
async function updateNotificationBadge() {
    try {
        const alertsResponse = await RiverAPI.getAlerts({ status: 'active' });
        
        if (alertsResponse.success) {
            const activeAlerts = alertsResponse.data.length;
            const badge = document.querySelector('.notification-badge');
            
            if (badge) {
                badge.textContent = activeAlerts;
                badge.style.display = activeAlerts > 0 ? 'block' : 'none';
            }
        }
        
    } catch (error) {
        console.error('Error updating notification badge:', error);
    }
}

// Initialize dashboard charts
function initializeDashboardCharts() {
    initializeTrendChart();
    initializeForecastChart();
    initializeWaterLevelGauge();
}

// Initialize trend chart
async function initializeTrendChart() {
    const ctx = document.getElementById('trend-chart');
    if (!ctx) return;
    
    try {
        // Get historical data for the first site as example
        const firstSiteId = dashboardData.sites ? dashboardData.sites[0]?.id : 'RS-001';
        const response = await RiverAPI.getHistoricalData(firstSiteId, '24h');
        
        if (!response.success) {
            console.error('Failed to load historical data:', response.error);
            return;
        }
        
        const data = response.data;
        
        // Destroy existing chart if it exists
        if (dashboardCharts.trendChart) {
            dashboardCharts.trendChart.destroy();
        }
        
        dashboardCharts.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(d => new Date(d.timestamp).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                })),
                datasets: [{
                    label: 'Water Level (m)',
                    data: data.map(d => d.waterLevel),
                    borderColor: 'var(--color-primary)',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 1,
                    pointHoverRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                return `Water Level: ${context.parsed.y.toFixed(2)}m`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Time'
                        },
                        ticks: {
                            maxTicksLimit: 6
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Water Level (m)'
                        },
                        beginAtZero: false
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
        
    } catch (error) {
        console.error('Error initializing trend chart:', error);
    }
}

// Initialize forecast chart
async function initializeForecastChart() {
    const ctx = document.getElementById('forecast-chart');
    if (!ctx) return;
    
    try {
        // Get forecast data for the first site as example
        const firstSiteId = dashboardData.sites ? dashboardData.sites[0]?.id : 'RS-001';
        const response = await RiverAPI.getForecastData(firstSiteId);
        
        if (!response.success) {
            console.error('Failed to load forecast data:', response.error);
            return;
        }
        
        const data = response.data.slice(0, 24); // Show next 24 hours
        
        // Destroy existing chart if it exists
        if (dashboardCharts.forecastChart) {
            dashboardCharts.forecastChart.destroy();
        }
        
        dashboardCharts.forecastChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(d => new Date(d.timestamp).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit'
                })),
                datasets: [
                    {
                        label: 'Confidence High',
                        data: data.map(d => d.confidenceHigh),
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        borderColor: 'transparent',
                        fill: '+1'
                    },
                    {
                        label: 'Predicted Level',
                        data: data.map(d => d.predictedLevel),
                        borderColor: 'var(--color-primary)',
                        backgroundColor: 'transparent',
                        borderWidth: 3,
                        tension: 0.4,
                        pointRadius: 2,
                        pointHoverRadius: 5
                    },
                    {
                        label: 'Confidence Low',
                        data: data.map(d => d.confidenceLow),
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        borderColor: 'transparent',
                        fill: '-1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            filter: function(item) {
                                return item.text !== 'Confidence High' && item.text !== 'Confidence Low';
                            }
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                if (context.dataset.label === 'Predicted Level') {
                                    return `Predicted: ${context.parsed.y.toFixed(2)}m`;
                                }
                                return null;
                            },
                            afterBody: function(tooltipItems) {
                                const dataIndex = tooltipItems[0].dataIndex;
                                const confidence = data[dataIndex].confidence;
                                return [`Confidence: ${confidence}%`];
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Time'
                        },
                        ticks: {
                            maxTicksLimit: 8
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Water Level (m)'
                        },
                        beginAtZero: false
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
        
    } catch (error) {
        console.error('Error initializing forecast chart:', error);
    }
}

// Initialize water level gauge
function initializeWaterLevelGauge() {
    const canvas = document.getElementById('water-level-gauge');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 10;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Get current water level (using average for now)
    const currentLevel = dashboardData ? dashboardData.avgWaterLevel : 2.4;
    const maxLevel = 5.0; // Assuming max level for gauge
    const percentage = (currentLevel / maxLevel) * 100;
    
    // Draw gauge background
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 8;
    ctx.stroke();
    
    // Draw gauge fill
    const startAngle = -Math.PI / 2; // Start from top
    const endAngle = startAngle + (2 * Math.PI * percentage / 100);
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    
    // Color based on level
    if (percentage > 80) {
        ctx.strokeStyle = 'var(--color-danger)';
    } else if (percentage > 60) {
        ctx.strokeStyle = 'var(--color-warning)';
    } else {
        ctx.strokeStyle = 'var(--color-safe)';
    }
    
    ctx.lineWidth = 8;
    ctx.stroke();
    
    // Draw percentage text
    ctx.fillStyle = '#333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${percentage.toFixed(0)}%`, centerX, centerY);
}

// Update trend chart period
async function updateTrendChart() {
    const period = document.getElementById('trend-period').value;
    
    if (!dashboardData.sites || dashboardData.sites.length === 0) return;
    
    try {
        const firstSiteId = dashboardData.sites[0].id;
        const response = await RiverAPI.getHistoricalData(firstSiteId, period);
        
        if (!response.success) {
            console.error('Failed to update trend data:', response.error);
            return;
        }
        
        const data = response.data;
        
        if (dashboardCharts.trendChart) {
            dashboardCharts.trendChart.data.labels = data.map(d => {
                const date = new Date(d.timestamp);
                if (period === '7d') {
                    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                } else {
                    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                }
            });
            
            dashboardCharts.trendChart.data.datasets[0].data = data.map(d => d.waterLevel);
            dashboardCharts.trendChart.update();
        }
        
    } catch (error) {
        console.error('Error updating trend chart:', error);
    }
}

// Update dashboard data (called by real-time updates)
async function updateDashboardData() {
    try {
        await loadDashboardData();
        initializeWaterLevelGauge();
        console.log('Dashboard data updated');
        
    } catch (error) {
        console.error('Error updating dashboard data:', error);
    }
}

// Initialize dashboard map
function initializeDashboardMap() {
    // This will be implemented in maps.js
    if (typeof initializeMap === 'function') {
        initializeMap('dashboard-map', dashboardData.sites);
    }
}

// Export functions
window.initializeDashboard = initializeDashboard;
window.updateDashboardData = updateDashboardData;
window.updateTrendChart = updateTrendChart;