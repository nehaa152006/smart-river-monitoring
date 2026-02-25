/**
 * Device Management Module
 * Handles device listing, filtering, adding new devices, and device settings
 */

let devices = [];
let filteredDevices = [];
let currentDevice = null;

// Initialize device management page
function initializeDevicesPage() {
    loadDevices();
    updateDeviceStats();
    renderDevices();
}

// Load device data from mock API
function loadDevices() {
    devices = [
        {
            id: 'WLS-001',
            name: 'Godavari Main Station',
            type: 'water-level',
            model: 'HydroSense Pro',
            status: 'online',
            location: 'Godavari Main Station',
            coordinates: { lat: 18.7322, lng: 84.3932 },
            lastReading: 3.2,
            batteryLevel: 85,
            signalStrength: -45,
            warningThreshold: 3.5,
            dangerThreshold: 4.2,
            lastUpdate: new Date(Date.now() - 5 * 60 * 1000),
            installDate: '2023-06-15',
            lastCalibration: '2024-01-15',
            lastMaintenance: '2023-12-20'
        },
        {
            id: 'WLS-002',
            name: 'Krishna Bridge Sensor',
            type: 'water-level',
            model: 'AquaGuard X2',
            status: 'warning',
            location: 'Krishna Bridge',
            coordinates: { lat: 16.5062, lng: 80.6480 },
            lastReading: 3.8,
            batteryLevel: 65,
            signalStrength: -62,
            warningThreshold: 3.5,
            dangerThreshold: 4.2,
            lastUpdate: new Date(Date.now() - 15 * 60 * 1000),
            installDate: '2023-08-10',
            lastCalibration: '2024-01-10',
            lastMaintenance: '2024-01-05'
        },
        {
            id: 'WLS-003',
            name: 'Tungabhadra Station',
            type: 'water-level',
            model: 'FlowMaster 500',
            status: 'offline',
            location: 'Tungabhadra Dam',
            coordinates: { lat: 15.3173, lng: 76.4658 },
            lastReading: 2.1,
            batteryLevel: 25,
            signalStrength: -85,
            warningThreshold: 3.0,
            dangerThreshold: 3.8,
            lastUpdate: new Date(Date.now() - 120 * 60 * 1000),
            installDate: '2023-05-20',
            lastCalibration: '2023-12-15',
            lastMaintenance: '2023-11-15'
        },
        {
            id: 'WS-001',
            name: 'Central Weather Hub',
            type: 'weather',
            model: 'WeatherPro 3000',
            status: 'online',
            location: 'Central Station',
            coordinates: { lat: 17.3850, lng: 78.4867 },
            lastReading: null,
            batteryLevel: 92,
            signalStrength: -38,
            warningThreshold: null,
            dangerThreshold: null,
            lastUpdate: new Date(Date.now() - 2 * 60 * 1000),
            installDate: '2023-07-01',
            lastCalibration: '2024-01-20',
            lastMaintenance: '2024-01-10'
        },
        {
            id: 'GW-001',
            name: 'Main Gateway Hub',
            type: 'gateway',
            model: 'ConnectMax Pro',
            status: 'online',
            location: 'Control Center',
            coordinates: { lat: 17.4065, lng: 78.4772 },
            lastReading: null,
            batteryLevel: 88,
            signalStrength: -35,
            warningThreshold: null,
            dangerThreshold: null,
            lastUpdate: new Date(Date.now() - 1 * 60 * 1000),
            installDate: '2023-04-15',
            lastCalibration: '2024-01-25',
            lastMaintenance: '2024-01-15'
        }
    ];
    
    filteredDevices = [...devices];
}

// Update device statistics
function updateDeviceStats() {
    const onlineCount = devices.filter(d => d.status === 'online').length;
    const warningCount = devices.filter(d => d.status === 'warning').length;
    const offlineCount = devices.filter(d => d.status === 'offline').length;
    const avgBattery = Math.round(devices.reduce((sum, d) => sum + d.batteryLevel, 0) / devices.length);
    
    document.getElementById('online-devices').textContent = onlineCount;
    document.getElementById('warning-devices').textContent = warningCount;
    document.getElementById('offline-devices').textContent = offlineCount;
    document.getElementById('avg-battery').textContent = `${avgBattery}%`;
}

// Render device cards
function renderDevices() {
    const grid = document.getElementById('devices-grid');
    if (!grid) return;
    
    grid.innerHTML = filteredDevices.map(device => createDeviceCard(device)).join('');
}

// Create device card HTML
function createDeviceCard(device) {
    const statusClass = device.status;
    const statusIcon = getStatusIcon(device.status);
    const batteryClass = getBatteryClass(device.batteryLevel);
    const signalClass = getSignalClass(device.signalStrength);
    const typeLabel = getTypeLabel(device.type);
    
    return `
        <div class="device-card ${statusClass}">
            <div class="device-card-header">
                <div class="device-info">
                    <h3>${device.name}</h3>
                    <div class="device-id">${device.id} • ${typeLabel}</div>
                </div>
                <div class="device-status ${statusClass}">
                    <i class="fas ${statusIcon}"></i>
                    ${device.status}
                </div>
            </div>
            
            <div class="device-metrics">
                <div class="device-metric">
                    <div class="metric-label">Water Level</div>
                    <div class="metric-value ${getWaterLevelClass(device)}">
                        ${device.lastReading ? device.lastReading + ' m' : 'N/A'}
                    </div>
                </div>
                <div class="device-metric">
                    <div class="metric-label">Battery</div>
                    <div class="metric-value ${batteryClass}">
                        ${device.batteryLevel}%
                    </div>
                </div>
                <div class="device-metric">
                    <div class="metric-label">Signal</div>
                    <div class="metric-value ${signalClass}">
                        ${device.signalStrength} dBm
                    </div>
                </div>
                <div class="device-metric">
                    <div class="metric-label">Last Update</div>
                    <div class="metric-value">
                        ${formatTimeAgo(device.lastUpdate)}
                    </div>
                </div>
            </div>
            
            <div class="device-actions">
                <button class="btn-details" onclick="viewDeviceDetails('${device.id}')">
                    <i class="fas fa-info-circle"></i> Details
                </button>
                <button class="btn-settings" onclick="showDeviceSettings('${device.id}')">
                    <i class="fas fa-cog"></i> Settings
                </button>
            </div>
        </div>
    `;
}

// Helper functions
function getStatusIcon(status) {
    const icons = {
        'online': 'fa-check-circle',
        'warning': 'fa-exclamation-triangle',
        'offline': 'fa-times-circle'
    };
    return icons[status] || 'fa-question-circle';
}

function getBatteryClass(level) {
    if (level > 60) return 'safe';
    if (level > 30) return 'warning';
    return 'danger';
}

function getSignalClass(strength) {
    if (strength > -50) return 'safe';
    if (strength > -70) return 'warning';
    return 'danger';
}

function getTypeLabel(type) {
    const labels = {
        'water-level': 'Water Level Sensor',
        'weather': 'Weather Station',
        'gateway': 'Gateway'
    };
    return labels[type] || 'Unknown';
}

function getWaterLevelClass(device) {
    if (!device.lastReading || device.type !== 'water-level') return '';
    
    if (device.lastReading >= device.dangerThreshold) return 'danger';
    if (device.lastReading >= device.warningThreshold) return 'warning';
    return 'safe';
}

function formatTimeAgo(date) {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

// Device filtering functions
function filterDevices() {
    const statusFilter = document.getElementById('device-status-filter').value;
    const typeFilter = document.getElementById('device-type-filter').value;
    const searchTerm = document.getElementById('device-search').value.toLowerCase();
    
    filteredDevices = devices.filter(device => {
        const matchesStatus = statusFilter === 'all' || device.status === statusFilter;
        const matchesType = typeFilter === 'all' || device.type === typeFilter;
        const matchesSearch = device.name.toLowerCase().includes(searchTerm) ||
                            device.id.toLowerCase().includes(searchTerm) ||
                            device.location.toLowerCase().includes(searchTerm);
        
        return matchesStatus && matchesType && matchesSearch;
    });
    
    renderDevices();
}

function searchDevices() {
    filterDevices();
}

function clearDeviceFilters() {
    document.getElementById('device-status-filter').value = 'all';
    document.getElementById('device-type-filter').value = 'all';
    document.getElementById('device-search').value = '';
    filterDevices();
}

function refreshDevices() {
    const refreshBtn = document.querySelector('.refresh-btn i');
    refreshBtn.style.animation = 'spin 1s linear infinite';
    
    setTimeout(() => {
        loadDevices();
        updateDeviceStats();
        renderDevices();
        refreshBtn.style.animation = '';
        showToast('Device list refreshed', 'success');
    }, 1000);
}

// Add device modal functions
function showAddDeviceModal() {
    document.getElementById('add-device-modal').style.display = 'flex';
}

function closeAddDeviceModal() {
    document.getElementById('add-device-modal').style.display = 'none';
    document.getElementById('add-device-form').reset();
}

function submitAddDevice() {
    const form = document.getElementById('add-device-form');
    const formData = new FormData(form);
    
    // Validate required fields
    const requiredFields = ['device-name', 'device-id', 'device-type', 'device-location', 'device-lat', 'device-lng'];
    let isValid = true;
    
    for (const field of requiredFields) {
        const input = document.getElementById(field);
        if (!input.value.trim()) {
            input.style.borderColor = 'var(--danger-color)';
            isValid = false;
        } else {
            input.style.borderColor = 'var(--border-color)';
        }
    }
    
    if (!isValid) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    // Check if device ID already exists
    const deviceId = document.getElementById('device-id').value;
    if (devices.find(d => d.id === deviceId)) {
        showToast('Device ID already exists', 'error');
        return;
    }
    
    // Create new device object
    const newDevice = {
        id: deviceId,
        name: document.getElementById('device-name').value,
        type: document.getElementById('device-type').value,
        model: document.getElementById('device-model').value || 'Unknown',
        status: 'online',
        location: document.getElementById('device-location').value,
        coordinates: {
            lat: parseFloat(document.getElementById('device-lat').value),
            lng: parseFloat(document.getElementById('device-lng').value)
        },
        lastReading: document.getElementById('device-type').value === 'water-level' ? 2.5 : null,
        batteryLevel: 100,
        signalStrength: -45,
        warningThreshold: parseFloat(document.getElementById('warning-threshold').value) || 3.5,
        dangerThreshold: parseFloat(document.getElementById('danger-threshold').value) || 4.2,
        lastUpdate: new Date(),
        installDate: new Date().toISOString().split('T')[0],
        lastCalibration: new Date().toISOString().split('T')[0],
        lastMaintenance: new Date().toISOString().split('T')[0]
    };
    
    // Add device to list
    devices.push(newDevice);
    filteredDevices = [...devices];
    updateDeviceStats();
    renderDevices();
    
    closeAddDeviceModal();
    showToast('Device added successfully', 'success');
}

// Device settings modal functions
function showDeviceSettings(deviceId) {
    currentDevice = devices.find(d => d.id === deviceId);
    if (!currentDevice) return;
    
    // Update modal title
    document.getElementById('settings-modal-title').textContent = `${currentDevice.name} Settings`;
    
    // Populate form fields
    document.getElementById('settings-device-name').value = currentDevice.name;
    document.getElementById('settings-device-id').value = currentDevice.id;
    document.getElementById('settings-warning-threshold').value = currentDevice.warningThreshold || '';
    document.getElementById('settings-danger-threshold').value = currentDevice.dangerThreshold || '';
    
    // Show modal
    document.getElementById('device-settings-modal').style.display = 'flex';
    showSettingsTab('general');
}

function closeDeviceSettingsModal() {
    document.getElementById('device-settings-modal').style.display = 'none';
    currentDevice = null;
}

function showSettingsTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[onclick="showSettingsTab('${tabName}')"]`).classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.settings-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(`${tabName}-settings`).classList.add('active');
}

function saveDeviceSettings() {
    if (!currentDevice) return;
    
    // Update device data
    currentDevice.name = document.getElementById('settings-device-name').value;
    currentDevice.warningThreshold = parseFloat(document.getElementById('settings-warning-threshold').value) || currentDevice.warningThreshold;
    currentDevice.dangerThreshold = parseFloat(document.getElementById('settings-danger-threshold').value) || currentDevice.dangerThreshold;
    
    // Update displays
    updateDeviceStats();
    renderDevices();
    
    closeDeviceSettingsModal();
    showToast('Device settings saved', 'success');
}

// Calibration functions
function startCalibration() {
    if (!currentDevice) return;
    
    showToast('Starting calibration process...', 'info');
    
    // Simulate calibration process
    setTimeout(() => {
        showToast('Calibration completed successfully', 'success');
        currentDevice.lastCalibration = new Date().toISOString().split('T')[0];
    }, 3000);
}

function resetCalibration() {
    if (!currentDevice) return;
    
    if (confirm('Are you sure you want to reset calibration to factory defaults?')) {
        showToast('Calibration reset to factory defaults', 'warning');
        currentDevice.lastCalibration = new Date().toISOString().split('T')[0];
    }
}

// Maintenance functions
function scheduleMaintenance() {
    showToast('Maintenance scheduled for next week', 'info');
}

function reportIssue() {
    showToast('Issue report submitted to maintenance team', 'info');
}

// Device details function (placeholder for future implementation)
function viewDeviceDetails(deviceId) {
    // This would typically navigate to a detailed device page
    // For now, just show a toast
    const device = devices.find(d => d.id === deviceId);
    showToast(`Viewing details for ${device.name}`, 'info');
}

// CSS animation for refresh button
const style = document.createElement('style');
style.textContent = `
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.currentPage === 'devices') {
            initializeDevicesPage();
        }
    });
} else if (window.currentPage === 'devices') {
    initializeDevicesPage();
}