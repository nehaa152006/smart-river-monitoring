// Smart River Monitoring System - Charts Module

// Chart instances storage
let chartInstances = {};

// Chart.js default configuration
Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = '#666';

// Common chart colors
const CHART_COLORS = {
    primary: '#2196F3',
    safe: '#4CAF50',
    warning: '#FF9800',
    danger: '#F44336',
    info: '#03A9F4',
    secondary: '#607D8B',
    background: 'rgba(33, 150, 243, 0.1)',
    grid: '#e0e0e0'
};

// Create or update line chart
function createLineChart(canvasId, data, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        console.error(`Canvas ${canvasId} not found`);
        return null;
    }
    
    // Destroy existing chart if it exists
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }
    
    const defaultOptions = {
        type: 'line',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: options.showLegend !== false,
                    position: 'top',
                    align: 'end',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: CHART_COLORS.primary,
                    borderWidth: 1,
                    cornerRadius: 6,
                    displayColors: true
                }
            },
            scales: {
                x: {
                    display: true,
                    grid: {
                        color: CHART_COLORS.grid,
                        drawBorder: false
                    },
                    title: {
                        display: !!options.xAxisTitle,
                        text: options.xAxisTitle,
                        color: '#333',
                        font: {
                            size: 14,
                            weight: '500'
                        }
                    },
                    ticks: {
                        maxTicksLimit: options.maxXTicks || 8,
                        color: '#666'
                    }
                },
                y: {
                    display: true,
                    grid: {
                        color: CHART_COLORS.grid,
                        drawBorder: false
                    },
                    title: {
                        display: !!options.yAxisTitle,
                        text: options.yAxisTitle,
                        color: '#333',
                        font: {
                            size: 14,
                            weight: '500'
                        }
                    },
                    ticks: {
                        color: '#666'
                    },
                    beginAtZero: options.beginAtZero || false
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            },
            elements: {
                line: {
                    tension: options.tension || 0.4,
                    borderWidth: options.lineWidth || 2
                },
                point: {
                    radius: options.pointRadius || 1,
                    hoverRadius: options.hoverPointRadius || 4,
                    borderWidth: 2,
                    backgroundColor: '#fff'
                }
            }
        }
    };
    
    // Merge custom options
    const chartConfig = { ...defaultOptions, ...options.config };
    
    // Create chart
    const chart = new Chart(canvas, chartConfig);
    chartInstances[canvasId] = chart;
    
    return chart;
}

// Create or update bar chart
function createBarChart(canvasId, data, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        console.error(`Canvas ${canvasId} not found`);
        return null;
    }
    
    // Destroy existing chart if it exists
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }
    
    const defaultOptions = {
        type: 'bar',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: options.showLegend !== false
                },
                tooltip: {
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff'
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    title: {
                        display: !!options.xAxisTitle,
                        text: options.xAxisTitle
                    }
                },
                y: {
                    grid: {
                        color: CHART_COLORS.grid
                    },
                    title: {
                        display: !!options.yAxisTitle,
                        text: options.yAxisTitle
                    },
                    beginAtZero: true
                }
            }
        }
    };
    
    // Merge custom options
    const chartConfig = { ...defaultOptions, ...options.config };
    
    const chart = new Chart(canvas, chartConfig);
    chartInstances[canvasId] = chart;
    
    return chart;
}

// Create doughnut/pie chart
function createDoughnutChart(canvasId, data, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        console.error(`Canvas ${canvasId} not found`);
        return null;
    }
    
    // Destroy existing chart if it exists
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }
    
    const defaultOptions = {
        type: 'doughnut',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            },
            cutout: options.cutout || '60%'
        }
    };
    
    const chartConfig = { ...defaultOptions, ...options.config };
    
    const chart = new Chart(canvas, chartConfig);
    chartInstances[canvasId] = chart;
    
    return chart;
}

// Create water level trend chart with threshold lines
function createWaterLevelTrendChart(canvasId, historicalData, site) {
    if (!historicalData || historicalData.length === 0) return null;
    
    const chartData = {
        labels: historicalData.map(d => 
            new Date(d.timestamp).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            })
        ),
        datasets: [
            {
                label: 'Water Level',
                data: historicalData.map(d => d.waterLevel),
                borderColor: CHART_COLORS.primary,
                backgroundColor: CHART_COLORS.background,
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                pointHoverRadius: 5
            },
            {
                label: 'Warning Threshold',
                data: new Array(historicalData.length).fill(site.warningThreshold),
                borderColor: CHART_COLORS.warning,
                backgroundColor: 'transparent',
                borderDash: [5, 5],
                pointRadius: 0,
                tension: 0
            },
            {
                label: 'Danger Threshold',
                data: new Array(historicalData.length).fill(site.dangerThreshold),
                borderColor: CHART_COLORS.danger,
                backgroundColor: 'transparent',
                borderDash: [5, 5],
                pointRadius: 0,
                tension: 0
            }
        ]
    };
    
    const options = {
        xAxisTitle: 'Time',
        yAxisTitle: 'Water Level (m)',
        showLegend: true,
        maxXTicks: 8
    };
    
    return createLineChart(canvasId, chartData, options);
}

// Create forecast chart with confidence intervals
function createForecastChart(canvasId, forecastData) {
    if (!forecastData || forecastData.length === 0) return null;
    
    const chartData = {
        labels: forecastData.map(d => 
            new Date(d.timestamp).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit'
            })
        ),
        datasets: [
            {
                label: 'Confidence High',
                data: forecastData.map(d => d.confidenceHigh),
                backgroundColor: 'rgba(33, 150, 243, 0.1)',
                borderColor: 'transparent',
                fill: '+1',
                pointRadius: 0
            },
            {
                label: 'Predicted Level',
                data: forecastData.map(d => d.predictedLevel),
                borderColor: CHART_COLORS.primary,
                backgroundColor: 'transparent',
                borderWidth: 3,
                tension: 0.4,
                pointRadius: 3,
                pointHoverRadius: 6
            },
            {
                label: 'Confidence Low',
                data: forecastData.map(d => d.confidenceLow),
                backgroundColor: 'rgba(33, 150, 243, 0.1)',
                borderColor: 'transparent',
                fill: '-1',
                pointRadius: 0
            }
        ]
    };
    
    const options = {
        xAxisTitle: 'Time',
        yAxisTitle: 'Water Level (m)',
        showLegend: true,
        config: {
            options: {
                plugins: {
                    legend: {
                        labels: {
                            filter: function(item) {
                                return item.text !== 'Confidence High' && item.text !== 'Confidence Low';
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (context.dataset.label === 'Predicted Level') {
                                    return `Predicted: ${context.parsed.y.toFixed(2)}m`;
                                }
                                return null;
                            },
                            afterBody: function(tooltipItems) {
                                const dataIndex = tooltipItems[0].dataIndex;
                                const confidence = forecastData[dataIndex].confidence;
                                return [`Confidence: ${confidence}%`];
                            }
                        }
                    }
                }
            }
        }
    };
    
    return createLineChart(canvasId, chartData, options);
}

// Create battery level chart for multiple devices
function createBatteryChart(canvasId, sites) {
    if (!sites || sites.length === 0) return null;
    
    const chartData = {
        labels: sites.map(site => site.name),
        datasets: [{
            label: 'Battery Level (%)',
            data: sites.map(site => site.batteryLevel),
            backgroundColor: sites.map(site => {
                if (site.batteryLevel >= 50) return CHART_COLORS.safe;
                if (site.batteryLevel >= 20) return CHART_COLORS.warning;
                return CHART_COLORS.danger;
            }),
            borderColor: sites.map(site => {
                if (site.batteryLevel >= 50) return CHART_COLORS.safe;
                if (site.batteryLevel >= 20) return CHART_COLORS.warning;
                return CHART_COLORS.danger;
            }),
            borderWidth: 2
        }]
    };
    
    const options = {
        xAxisTitle: 'Sites',
        yAxisTitle: 'Battery Level (%)',
        showLegend: false,
        config: {
            options: {
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        }
    };
    
    return createBarChart(canvasId, chartData, options);
}

// Create device health overview chart
function createDeviceHealthChart(canvasId, sites) {
    if (!sites || sites.length === 0) return null;
    
    const healthCategories = {
        'Excellent (90-100%)': 0,
        'Good (70-89%)': 0,
        'Fair (50-69%)': 0,
        'Poor (<50%)': 0
    };
    
    sites.forEach(site => {
        const health = site.deviceHealth;
        if (health >= 90) {
            healthCategories['Excellent (90-100%)']++;
        } else if (health >= 70) {
            healthCategories['Good (70-89%)']++;
        } else if (health >= 50) {
            healthCategories['Fair (50-69%)']++;
        } else {
            healthCategories['Poor (<50%)']++;
        }
    });
    
    const chartData = {
        labels: Object.keys(healthCategories),
        datasets: [{
            data: Object.values(healthCategories),
            backgroundColor: [
                CHART_COLORS.safe,
                CHART_COLORS.info,
                CHART_COLORS.warning,
                CHART_COLORS.danger
            ],
            borderWidth: 2,
            borderColor: '#fff'
        }]
    };
    
    return createDoughnutChart(canvasId, chartData);
}

// Create connectivity status chart
function createConnectivityChart(canvasId, sites) {
    if (!sites || sites.length === 0) return null;
    
    const connectivityStats = {
        'WiFi': 0,
        'GSM': 0,
        'Offline': 0
    };
    
    sites.forEach(site => {
        if (site.connectivity === 'wifi') {
            connectivityStats['WiFi']++;
        } else if (site.connectivity === 'gsm') {
            connectivityStats['GSM']++;
        } else {
            connectivityStats['Offline']++;
        }
    });
    
    const chartData = {
        labels: Object.keys(connectivityStats),
        datasets: [{
            data: Object.values(connectivityStats),
            backgroundColor: [
                CHART_COLORS.safe,
                CHART_COLORS.info,
                CHART_COLORS.secondary
            ],
            borderWidth: 2,
            borderColor: '#fff'
        }]
    };
    
    return createDoughnutChart(canvasId, chartData);
}

// Create tilt analysis chart
function createTiltChart(canvasId, historicalData) {
    if (!historicalData || historicalData.length === 0) return null;
    
    const chartData = {
        labels: historicalData.map(d => 
            new Date(d.timestamp).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            })
        ),
        datasets: [
            {
                label: 'Pitch (°)',
                data: historicalData.map(d => d.tilt.pitch),
                borderColor: CHART_COLORS.primary,
                backgroundColor: 'transparent',
                tension: 0.4,
                pointRadius: 1
            },
            {
                label: 'Roll (°)',
                data: historicalData.map(d => d.tilt.roll),
                borderColor: CHART_COLORS.warning,
                backgroundColor: 'transparent',
                tension: 0.4,
                pointRadius: 1
            }
        ]
    };
    
    const options = {
        xAxisTitle: 'Time',
        yAxisTitle: 'Tilt Angle (degrees)',
        showLegend: true,
        maxXTicks: 8
    };
    
    return createLineChart(canvasId, chartData, options);
}

// Create alert severity distribution chart
function createAlertSeverityChart(canvasId, alerts) {
    if (!alerts || alerts.length === 0) return null;
    
    const severityCount = {
        'Info': 0,
        'Warning': 0,
        'Danger': 0
    };
    
    alerts.forEach(alert => {
        const severity = alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1);
        if (severityCount.hasOwnProperty(severity)) {
            severityCount[severity]++;
        } else if (alert.severity === 'info') {
            severityCount['Info']++;
        }
    });
    
    const chartData = {
        labels: Object.keys(severityCount),
        datasets: [{
            data: Object.values(severityCount),
            backgroundColor: [
                CHART_COLORS.info,
                CHART_COLORS.warning,
                CHART_COLORS.danger
            ],
            borderWidth: 2,
            borderColor: '#fff'
        }]
    };
    
    return createDoughnutChart(canvasId, chartData);
}

// Update existing chart data
function updateChartData(canvasId, newData, datasetIndex = 0) {
    const chart = chartInstances[canvasId];
    if (!chart) return false;
    
    if (newData.labels) {
        chart.data.labels = newData.labels;
    }
    
    if (newData.datasets && newData.datasets[datasetIndex]) {
        chart.data.datasets[datasetIndex].data = newData.datasets[datasetIndex].data;
    }
    
    chart.update('none'); // No animation for real-time updates
    return true;
}

// Animate chart update
function animateChartUpdate(canvasId, newData, datasetIndex = 0) {
    const chart = chartInstances[canvasId];
    if (!chart) return false;
    
    if (newData.labels) {
        chart.data.labels = newData.labels;
    }
    
    if (newData.datasets && newData.datasets[datasetIndex]) {
        chart.data.datasets[datasetIndex].data = newData.datasets[datasetIndex].data;
    }
    
    chart.update(); // With animation
    return true;
}

// Destroy chart
function destroyChart(canvasId) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
        delete chartInstances[canvasId];
        return true;
    }
    return false;
}

// Destroy all charts
function destroyAllCharts() {
    Object.keys(chartInstances).forEach(canvasId => {
        destroyChart(canvasId);
    });
}

// Export chart as image
function exportChartAsImage(canvasId, filename = 'chart.png') {
    const chart = chartInstances[canvasId];
    if (!chart) return null;
    
    const url = chart.toBase64Image();
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    
    return url;
}

// Get chart instance
function getChart(canvasId) {
    return chartInstances[canvasId] || null;
}

// Export functions
window.createLineChart = createLineChart;
window.createBarChart = createBarChart;
window.createDoughnutChart = createDoughnutChart;
window.createWaterLevelTrendChart = createWaterLevelTrendChart;
window.createForecastChart = createForecastChart;
window.createBatteryChart = createBatteryChart;
window.createDeviceHealthChart = createDeviceHealthChart;
window.createConnectivityChart = createConnectivityChart;
window.createTiltChart = createTiltChart;
window.createAlertSeverityChart = createAlertSeverityChart;
window.updateChartData = updateChartData;
window.animateChartUpdate = animateChartUpdate;
window.destroyChart = destroyChart;
window.destroyAllCharts = destroyAllCharts;
window.exportChartAsImage = exportChartAsImage;
window.getChart = getChart;