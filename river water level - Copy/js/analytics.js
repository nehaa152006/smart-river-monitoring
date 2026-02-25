/**
 * Analytics and Data Export Module
 * Handles analytics charts, statistics, performance metrics, and data export functionality
 */

let analyticsCharts = {};
let analyticsData = {};
let currentTimeRange = '30d';

// Initialize analytics page
function initializeAnalyticsPage() {
    loadAnalyticsData();
    setupAnalyticsCharts();
    populateAnalyticsTables();
    setupExportModal();
    updateAnalytics();
}

// Load analytics data
function loadAnalyticsData() {
    analyticsData = {
        performance: {
            uptime: 99.2,
            accuracy: 97.8,
            avgResponse: 2.1,
            totalReadings: 45623,
            totalAlerts: 187,
            dailyPoints: 1520,
            predictionAccuracy: 94.5,
            falsePositives: 3.2,
            modelVersion: '2.4.1'
        },
        trends: {
            waterLevels: generateTrendData(),
            alertDistribution: {
                labels: ['Info', 'Warning', 'Critical', 'Emergency'],
                data: [45, 28, 18, 9],
                colors: ['#4CAF50', '#FF9800', '#FF5722', '#F44336']
            },
            deviceHealth: {
                labels: ['Excellent', 'Good', 'Fair', 'Poor'],
                data: [60, 25, 12, 3],
                colors: ['#4CAF50', '#2196F3', '#FF9800', '#F44336']
            },
            collectionRate: generateCollectionRateData(),
            predictionVsActual: generatePredictionData()
        },
        sitePerformance: [
            {
                name: 'Godavari Main Station',
                uptime: 99.5,
                avgLevel: 3.2,
                peakLevel: 4.1,
                alerts: 12,
                accuracy: 98.2,
                status: 'excellent'
            },
            {
                name: 'Krishna Bridge',
                uptime: 97.8,
                avgLevel: 2.8,
                peakLevel: 3.9,
                alerts: 8,
                accuracy: 95.7,
                status: 'good'
            },
            {
                name: 'Tungabhadra Dam',
                uptime: 94.2,
                avgLevel: 2.1,
                peakLevel: 3.2,
                alerts: 15,
                accuracy: 92.1,
                status: 'fair'
            },
            {
                name: 'Central Weather Hub',
                uptime: 99.8,
                avgLevel: null,
                peakLevel: null,
                alerts: 3,
                accuracy: 99.1,
                status: 'excellent'
            },
            {
                name: 'Gateway Hub',
                uptime: 98.9,
                avgLevel: null,
                peakLevel: null,
                alerts: 5,
                accuracy: 97.5,
                status: 'good'
            }
        ],
        alertResponse: [
            {
                type: 'Water Level Warning',
                count: 45,
                avgResponse: '3.2 min',
                resolution: 89,
                escalations: 5,
                trend: 'down'
            },
            {
                type: 'Device Offline',
                count: 23,
                avgResponse: '1.8 min',
                resolution: 95,
                escalations: 1,
                trend: 'stable'
            },
            {
                type: 'Battery Low',
                count: 34,
                avgResponse: '45.3 min',
                resolution: 100,
                escalations: 0,
                trend: 'up'
            },
            {
                type: 'Communication Error',
                count: 18,
                avgResponse: '2.5 min',
                resolution: 78,
                escalations: 4,
                trend: 'down'
            },
            {
                type: 'Calibration Required',
                count: 12,
                avgResponse: '2.1 hours',
                resolution: 100,
                escalations: 0,
                trend: 'stable'
            }
        ]
    };
}

// Generate trend data
function generateTrendData() {
    const days = getDaysForRange(currentTimeRange);
    const data = [];
    const labels = [];
    
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        
        // Generate realistic water level data
        const baseLevel = 2.5 + Math.sin(i * 0.1) * 0.8;
        const noise = (Math.random() - 0.5) * 0.4;
        data.push(Math.max(0, baseLevel + noise));
    }
    
    return { labels, data };
}

// Generate collection rate data
function generateCollectionRateData() {
    const hours = [];
    const data = [];
    
    for (let i = 0; i < 24; i++) {
        hours.push(`${i.toString().padStart(2, '0')}:00`);
        // Simulate collection rate varying by hour
        const baseRate = 60 + Math.sin(i * Math.PI / 12) * 20;
        const variation = (Math.random() - 0.5) * 10;
        data.push(Math.max(0, Math.round(baseRate + variation)));
    }
    
    return { labels: hours, data };
}

// Generate prediction vs actual data
function generatePredictionData() {
    const labels = [];
    const predicted = [];
    const actual = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        
        const actualValue = 2.5 + Math.sin(i * 0.3) * 0.6;
        const predictionError = (Math.random() - 0.5) * 0.2;
        
        actual.push(actualValue);
        predicted.push(actualValue + predictionError);
    }
    
    return { labels, predicted, actual };
}

// Get number of days for time range
function getDaysForRange(range) {
    switch (range) {
        case '7d': return 7;
        case '30d': return 30;
        case '90d': return 90;
        case '1y': return 365;
        default: return 30;
    }
}

// Setup analytics charts
function setupAnalyticsCharts() {
    // Water level trends chart
    const trendCtx = document.getElementById('analytics-trend-chart');
    if (trendCtx) {
        analyticsCharts.trend = new Chart(trendCtx, {
            type: 'line',
            data: {
                labels: analyticsData.trends.waterLevels.labels,
                datasets: [{
                    label: 'Average Water Level (m)',
                    data: analyticsData.trends.waterLevels.data,
                    borderColor: '#2196F3',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Water Level (m)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }
    
    // Alert distribution chart
    const alertCtx = document.getElementById('alert-distribution-chart');
    if (alertCtx) {
        analyticsCharts.alerts = new Chart(alertCtx, {
            type: 'doughnut',
            data: {
                labels: analyticsData.trends.alertDistribution.labels,
                datasets: [{
                    data: analyticsData.trends.alertDistribution.data,
                    backgroundColor: analyticsData.trends.alertDistribution.colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    // Device health chart
    const healthCtx = document.getElementById('device-health-chart');
    if (healthCtx) {
        analyticsCharts.health = new Chart(healthCtx, {
            type: 'doughnut',
            data: {
                labels: analyticsData.trends.deviceHealth.labels,
                datasets: [{
                    data: analyticsData.trends.deviceHealth.data,
                    backgroundColor: analyticsData.trends.deviceHealth.colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    // Collection rate chart
    const collectionCtx = document.getElementById('collection-rate-chart');
    if (collectionCtx) {
        analyticsCharts.collection = new Chart(collectionCtx, {
            type: 'bar',
            data: {
                labels: analyticsData.trends.collectionRate.labels,
                datasets: [{
                    label: 'Data Points Collected',
                    data: analyticsData.trends.collectionRate.data,
                    backgroundColor: 'rgba(76, 175, 80, 0.8)',
                    borderColor: '#4CAF50',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Data Points'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }
    
    // Prediction accuracy chart
    const predictionCtx = document.getElementById('prediction-accuracy-chart');
    if (predictionCtx) {
        analyticsCharts.prediction = new Chart(predictionCtx, {
            type: 'line',
            data: {
                labels: analyticsData.trends.predictionVsActual.labels,
                datasets: [
                    {
                        label: 'Predicted',
                        data: analyticsData.trends.predictionVsActual.predicted,
                        borderColor: '#FF9800',
                        backgroundColor: 'transparent',
                        borderDash: [5, 5]
                    },
                    {
                        label: 'Actual',
                        data: analyticsData.trends.predictionVsActual.actual,
                        borderColor: '#4CAF50',
                        backgroundColor: 'transparent'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Water Level (m)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
}

// Populate analytics tables
function populateAnalyticsTables() {
    populateSitePerformanceTable();
    populateAlertResponseTable();
}

// Populate site performance table
function populateSitePerformanceTable() {
    const tbody = document.getElementById('site-performance-body');
    if (!tbody) return;
    
    tbody.innerHTML = analyticsData.sitePerformance.map(site => `
        <tr>
            <td>${site.name}</td>
            <td>${site.uptime}%</td>
            <td>${site.avgLevel ? site.avgLevel + ' m' : 'N/A'}</td>
            <td>${site.peakLevel ? site.peakLevel + ' m' : 'N/A'}</td>
            <td>${site.alerts}</td>
            <td>${site.accuracy}%</td>
            <td>
                <span class="status-indicator ${site.status}"></span>
                ${site.status.charAt(0).toUpperCase() + site.status.slice(1)}
            </td>
        </tr>
    `).join('');
}

// Populate alert response table
function populateAlertResponseTable() {
    const tbody = document.getElementById('alert-response-body');
    if (!tbody) return;
    
    tbody.innerHTML = analyticsData.alertResponse.map(alert => `
        <tr>
            <td>${alert.type}</td>
            <td>${alert.count}</td>
            <td>${alert.avgResponse}</td>
            <td>${alert.resolution}%</td>
            <td>${alert.escalations}</td>
            <td>
                <div class="trend-indicator trend-${alert.trend}">
                    <i class="fas fa-${getTrendIcon(alert.trend)}"></i>
                    ${alert.trend}
                </div>
            </td>
        </tr>
    `).join('');
}

// Get trend icon
function getTrendIcon(trend) {
    switch (trend) {
        case 'up': return 'arrow-up';
        case 'down': return 'arrow-down';
        case 'stable': return 'minus';
        default: return 'minus';
    }
}

// Update analytics based on time range
function updateAnalytics() {
    currentTimeRange = document.getElementById('analytics-time-range').value;
    
    // Regenerate trend data for new time range
    analyticsData.trends.waterLevels = generateTrendData();
    
    // Update trend chart
    if (analyticsCharts.trend) {
        analyticsCharts.trend.data.labels = analyticsData.trends.waterLevels.labels;
        analyticsCharts.trend.data.datasets[0].data = analyticsData.trends.waterLevels.data;
        analyticsCharts.trend.update();
    }
    
    showToast(`Analytics updated for ${getTimeRangeLabel(currentTimeRange)}`, 'info');
}

// Update trend chart based on metric selection
function updateTrendChart() {
    const metric = document.getElementById('trend-metric').value;
    
    if (!analyticsCharts.trend) return;
    
    let data, label;
    
    switch (metric) {
        case 'average':
            data = analyticsData.trends.waterLevels.data;
            label = 'Average Water Level (m)';
            break;
        case 'max':
            data = analyticsData.trends.waterLevels.data.map(d => d * 1.3);
            label = 'Maximum Water Level (m)';
            break;
        case 'min':
            data = analyticsData.trends.waterLevels.data.map(d => d * 0.7);
            label = 'Minimum Water Level (m)';
            break;
        case 'variance':
            data = analyticsData.trends.waterLevels.data.map(d => Math.abs(d - 2.5));
            label = 'Level Variance (m)';
            break;
    }
    
    analyticsCharts.trend.data.datasets[0].data = data;
    analyticsCharts.trend.data.datasets[0].label = label;
    analyticsCharts.trend.update();
}

// Get time range label
function getTimeRangeLabel(range) {
    const labels = {
        '7d': 'last 7 days',
        '30d': 'last 30 days',
        '90d': 'last 90 days',
        '1y': 'last year',
        'custom': 'custom range'
    };
    return labels[range] || range;
}

// Export modal functions
function setupExportModal() {
    // Set default date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    
    document.getElementById('export-end-date').value = endDate.toISOString().split('T')[0];
    document.getElementById('export-start-date').value = startDate.toISOString().split('T')[0];
    
    // Populate site selection
    populateSiteSelection();
}

function populateSiteSelection() {
    const container = document.getElementById('site-selection');
    if (!container) return;
    
    const sites = analyticsData.sitePerformance;
    
    container.innerHTML = sites.map(site => `
        <label class="checkbox-option">
            <input type="checkbox" class="site-checkbox" value="${site.name}" checked>
            <span class="checkmark"></span>
            ${site.name}
        </label>
    `).join('');
}

function showExportModal() {
    document.getElementById('export-modal').style.display = 'flex';
}

function closeExportModal() {
    document.getElementById('export-modal').style.display = 'none';
}

function toggleAllSites() {
    const allSitesCheckbox = document.getElementById('export-all-sites');
    const siteCheckboxes = document.querySelectorAll('.site-checkbox');
    
    siteCheckboxes.forEach(checkbox => {
        checkbox.checked = allSitesCheckbox.checked;
    });
}

function startExport() {
    // Validate form
    const startDate = document.getElementById('export-start-date').value;
    const endDate = document.getElementById('export-end-date').value;
    
    if (!startDate || !endDate) {
        showToast('Please select start and end dates', 'error');
        return;
    }
    
    if (new Date(startDate) > new Date(endDate)) {
        showToast('Start date cannot be after end date', 'error');
        return;
    }
    
    // Get selected options
    const exportOptions = getExportOptions();
    
    // Simulate export process
    showToast('Starting data export...', 'info');
    
    setTimeout(() => {
        const filename = `water_level_data_${startDate}_to_${endDate}.${exportOptions.format}`;
        simulateDownload(filename);
        showToast(`Export completed: ${filename}`, 'success');
        
        if (exportOptions.emailExport) {
            setTimeout(() => {
                showToast('Export link sent to your email', 'info');
            }, 2000);
        }
    }, 3000);
    
    closeExportModal();
}

function getExportOptions() {
    return {
        waterLevels: document.getElementById('export-water-levels').checked,
        alerts: document.getElementById('export-alerts').checked,
        deviceHealth: document.getElementById('export-device-health').checked,
        weather: document.getElementById('export-weather').checked,
        predictions: document.getElementById('export-predictions').checked,
        format: document.querySelector('input[name="export-format"]:checked').value,
        includeMetadata: document.getElementById('include-metadata').checked,
        compress: document.getElementById('compress-export').checked,
        emailExport: document.getElementById('email-export').checked,
        sites: Array.from(document.querySelectorAll('.site-checkbox:checked')).map(cb => cb.value)
    };
}

function simulateDownload(filename) {
    // Create a temporary download link
    const link = document.createElement('a');
    link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent('Sample export data');
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Individual export functions
function exportSiteAnalytics() {
    showToast('Exporting site performance data...', 'info');
    setTimeout(() => {
        simulateDownload('site_performance_analytics.csv');
        showToast('Site analytics exported successfully', 'success');
    }, 1000);
}

function exportAlertAnalytics() {
    showToast('Exporting alert response data...', 'info');
    setTimeout(() => {
        simulateDownload('alert_response_analytics.csv');
        showToast('Alert analytics exported successfully', 'success');
    }, 1000);
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.currentPage === 'analytics') {
            initializeAnalyticsPage();
        }
    });
} else if (window.currentPage === 'analytics') {
    initializeAnalyticsPage();
}