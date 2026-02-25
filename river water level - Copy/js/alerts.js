// Smart River Monitoring System - Alerts Module

// Alerts state
let alertsData = [];
let filteredAlerts = [];
let selectedAlerts = new Set();
let currentFilters = {
    severity: 'all',
    status: 'all',
    site: 'all'
};
let currentAlert = null;

// Initialize alerts page
async function initializeAlertsPageModule() {
    console.log('Initializing alerts page...');
    
    try {
        // Load alerts data
        await loadAlertsData();
        
        // Initialize site filter
        populateSiteFilter();
        
        // Render alerts
        renderAlerts();
        
        // Update summary counts
        updateAlertSummary();
        
        console.log('Alerts page initialized successfully');
        
    } catch (error) {
        console.error('Error initializing alerts page:', error);
        showToast('Failed to load alerts data', 'danger');
    }
}

// Load alerts data
async function loadAlertsData() {
    try {
        const response = await RiverAPI.getAlerts();
        
        if (response.success) {
            alertsData = response.data;
            applyFilters();
        } else {
            throw new Error(response.error || 'Failed to load alerts');
        }
        
    } catch (error) {
        console.error('Error loading alerts data:', error);
        throw error;
    }
}

// Populate site filter dropdown
function populateSiteFilter() {
    const siteFilter = document.getElementById('site-filter');
    if (!siteFilter) return;
    
    // Get unique sites from alerts
    const sites = [...new Set(alertsData.map(alert => alert.siteName))];
    
    // Clear existing options except "All Sites"
    siteFilter.innerHTML = '<option value="all">All Sites</option>';
    
    // Add site options
    sites.forEach(site => {
        const option = document.createElement('option');
        option.value = site;
        option.textContent = site;
        siteFilter.appendChild(option);
    });
}

// Apply filters to alerts
function applyFilters() {
    filteredAlerts = alertsData.filter(alert => {
        // Severity filter
        if (currentFilters.severity !== 'all' && alert.severity !== currentFilters.severity) {
            return false;
        }
        
        // Status filter
        if (currentFilters.status !== 'all' && alert.status !== currentFilters.status) {
            return false;
        }
        
        // Site filter
        if (currentFilters.site !== 'all' && alert.siteName !== currentFilters.site) {
            return false;
        }
        
        return true;
    });
    
    // Clear selected alerts when filters change
    selectedAlerts.clear();
    updateBulkActionButtons();
}

// Filter alerts based on current filter values
function filterAlerts() {
    currentFilters.severity = document.getElementById('severity-filter').value;
    currentFilters.status = document.getElementById('status-filter').value;
    currentFilters.site = document.getElementById('site-filter').value;
    
    applyFilters();
    renderAlerts();
    updateAlertSummary();
}

// Clear all filters
function clearAlertFilters() {
    document.getElementById('severity-filter').value = 'all';
    document.getElementById('status-filter').value = 'all';
    document.getElementById('site-filter').value = 'all';
    
    currentFilters = {
        severity: 'all',
        status: 'all',
        site: 'all'
    };
    
    applyFilters();
    renderAlerts();
    updateAlertSummary();
    
    showToast('Filters cleared', 'info');
}

// Render alerts list
function renderAlerts() {
    const alertsList = document.getElementById('alerts-list');
    if (!alertsList) return;
    
    if (filteredAlerts.length === 0) {
        alertsList.innerHTML = `
            <div class="no-alerts">
                <i class="fas fa-info-circle"></i>
                <h3>No alerts found</h3>
                <p>No alerts match the current filters.</p>
            </div>
        `;
        return;
    }
    
    alertsList.innerHTML = filteredAlerts.map(alert => createAlertItem(alert)).join('');
}

// Create individual alert item HTML
function createAlertItem(alert) {
    const alertTime = formatAlertTime(alert.timestamp);
    const severityIcon = getSeverityIcon(alert.severity);
    const statusText = alert.status.charAt(0).toUpperCase() + alert.status.slice(1);
    const isSelected = selectedAlerts.has(alert.id);
    
    return `
        <div class="alert-item ${alert.status}" data-alert-id="${alert.id}">
            <div class="alert-checkbox">
                <label class="checkbox-container">
                    <input type="checkbox" ${isSelected ? 'checked' : ''} 
                           onchange="toggleAlertSelection('${alert.id}')">
                    <span class="checkmark"></span>
                </label>
            </div>
            
            <div class="alert-severity ${alert.severity}"></div>
            
            <div class="alert-icon ${alert.severity}">
                <i class="fas ${severityIcon}"></i>
            </div>
            
            <div class="alert-content" onclick="showAlertDetails('${alert.id}')">
                <div class="alert-header">
                    <h4 class="alert-title">${getAlertTitle(alert)}</h4>
                    <span class="alert-time">${alertTime}</span>
                </div>
                
                <div class="alert-message">${alert.message}</div>
                
                <div class="alert-meta">
                    <span class="alert-site">
                        <i class="fas fa-map-marker-alt"></i>
                        ${alert.siteName}
                    </span>
                    <span class="alert-status ${alert.status}">
                        <i class="fas ${getStatusIcon(alert.status)}"></i>
                        ${statusText}
                    </span>
                    ${alert.acknowledgedBy ? 
                        `<span class="acknowledged-by">
                            <i class="fas fa-user"></i>
                            ${alert.acknowledgedBy}
                        </span>` : ''
                    }
                </div>
            </div>
            
            <div class="alert-actions-btn">
                ${!alert.acknowledged ? 
                    `<button class="alert-action acknowledge" 
                             onclick="acknowledgeAlert('${alert.id}')">
                        <i class="fas fa-check"></i>
                        Acknowledge
                    </button>` : ''
                }
                <button class="alert-action" onclick="showAlertDetails('${alert.id}')">
                    <i class="fas fa-eye"></i>
                    Details
                </button>
            </div>
        </div>
    `;
}

// Get alert title based on type and severity
function getAlertTitle(alert) {
    const typeMap = {
        water_level: 'Water Level Alert',
        battery: 'Battery Alert',
        connectivity: 'Connectivity Alert',
        tilt: 'Device Tilt Alert',
        maintenance: 'Maintenance Alert'
    };
    
    return typeMap[alert.type] || 'System Alert';
}

// Get severity icon
function getSeverityIcon(severity) {
    const iconMap = {
        danger: 'fa-exclamation-triangle',
        warning: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };
    
    return iconMap[severity] || 'fa-bell';
}

// Get status icon
function getStatusIcon(status) {
    const iconMap = {
        active: 'fa-exclamation',
        acknowledged: 'fa-check',
        resolved: 'fa-check-double'
    };
    
    return iconMap[status] || 'fa-question';
}

// Format alert timestamp
function formatAlertTime(timestamp) {
    const now = new Date();
    const alertTime = new Date(timestamp);
    const diffMs = now - alertTime;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return alertTime.toLocaleDateString();
}

// Update alert summary counts
function updateAlertSummary() {
    const dangerCount = filteredAlerts.filter(a => a.severity === 'danger').length;
    const warningCount = filteredAlerts.filter(a => a.severity === 'warning').length;
    const infoCount = filteredAlerts.filter(a => a.severity === 'info').length;
    
    const dangerElement = document.getElementById('danger-count');
    const warningElement = document.getElementById('warning-count');
    const infoElement = document.getElementById('info-count');
    
    if (dangerElement) dangerElement.textContent = dangerCount;
    if (warningElement) warningElement.textContent = warningCount;
    if (infoElement) infoElement.textContent = infoCount;
}

// Toggle alert selection
function toggleAlertSelection(alertId) {
    if (selectedAlerts.has(alertId)) {
        selectedAlerts.delete(alertId);
    } else {
        selectedAlerts.add(alertId);
    }
    
    updateBulkActionButtons();
    updateSelectAllCheckbox();
}

// Toggle select all alerts
function toggleSelectAll() {
    const selectAllCheckbox = document.getElementById('select-all-alerts');
    
    if (selectAllCheckbox.checked) {
        // Select all filtered alerts
        filteredAlerts.forEach(alert => selectedAlerts.add(alert.id));
    } else {
        // Deselect all alerts
        selectedAlerts.clear();
    }
    
    updateBulkActionButtons();
    renderAlerts(); // Re-render to update checkboxes
}

// Update select all checkbox state
function updateSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('select-all-alerts');
    if (!selectAllCheckbox) return;
    
    const filteredIds = new Set(filteredAlerts.map(a => a.id));
    const selectedFilteredIds = new Set([...selectedAlerts].filter(id => filteredIds.has(id)));
    
    if (selectedFilteredIds.size === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
    } else if (selectedFilteredIds.size === filteredAlerts.length) {
        selectAllCheckbox.checked = true;
        selectAllCheckbox.indeterminate = false;
    } else {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = true;
    }
}

// Update bulk action buttons state
function updateBulkActionButtons() {
    const buttons = document.querySelectorAll('.bulk-action-btn');
    const hasSelection = selectedAlerts.size > 0;
    
    buttons.forEach(button => {
        button.disabled = !hasSelection;
    });
}

// Acknowledge single alert
async function acknowledgeAlert(alertId) {
    try {
        const user = getCurrentUser();
        const response = await RiverAPI.acknowledgeAlert(alertId, user?.username || 'Unknown');
        
        if (response.success) {
            // Update local data
            const alert = alertsData.find(a => a.id === alertId);
            if (alert) {
                alert.acknowledged = true;
                alert.acknowledgedBy = user?.username || 'Unknown';
                alert.acknowledgedAt = new Date();
                alert.status = 'acknowledged';
            }
            
            applyFilters();
            renderAlerts();
            updateAlertSummary();
            
            showToast('Alert acknowledged successfully', 'success');
        } else {
            throw new Error(response.error || 'Failed to acknowledge alert');
        }
        
    } catch (error) {
        console.error('Error acknowledging alert:', error);
        showToast('Failed to acknowledge alert', 'danger');
    }
}

// Bulk acknowledge selected alerts
async function bulkAcknowledge() {
    if (selectedAlerts.size === 0) return;
    
    try {
        const user = getCurrentUser();
        const promises = Array.from(selectedAlerts).map(alertId => 
            RiverAPI.acknowledgeAlert(alertId, user?.username || 'Unknown')
        );
        
        const results = await Promise.all(promises);
        const successCount = results.filter(r => r.success).length;
        
        if (successCount > 0) {
            // Update local data
            selectedAlerts.forEach(alertId => {
                const alert = alertsData.find(a => a.id === alertId);
                if (alert && !alert.acknowledged) {
                    alert.acknowledged = true;
                    alert.acknowledgedBy = user?.username || 'Unknown';
                    alert.acknowledgedAt = new Date();
                    alert.status = 'acknowledged';
                }
            });
            
            selectedAlerts.clear();
            applyFilters();
            renderAlerts();
            updateAlertSummary();
            updateBulkActionButtons();
            
            showToast(`${successCount} alerts acknowledged successfully`, 'success');
        }
        
    } catch (error) {
        console.error('Error bulk acknowledging alerts:', error);
        showToast('Failed to acknowledge some alerts', 'danger');
    }
}

// Bulk resolve selected alerts (placeholder)
async function bulkResolve() {
    if (selectedAlerts.size === 0) return;
    
    // This would be implemented with actual API call
    showToast(`Resolving ${selectedAlerts.size} alerts...`, 'info');
    
    // Simulate resolution
    setTimeout(() => {
        selectedAlerts.forEach(alertId => {
            const alert = alertsData.find(a => a.id === alertId);
            if (alert) {
                alert.status = 'resolved';
            }
        });
        
        selectedAlerts.clear();
        applyFilters();
        renderAlerts();
        updateAlertSummary();
        updateBulkActionButtons();
        
        showToast('Selected alerts resolved', 'success');
    }, 1000);
}

// Show alert details in modal
function showAlertDetails(alertId) {
    const alert = alertsData.find(a => a.id === alertId);
    if (!alert) return;
    
    currentAlert = alert;
    
    // Update modal content
    document.getElementById('alert-modal-title').textContent = getAlertTitle(alert);
    document.getElementById('alert-modal-body').innerHTML = createAlertDetailContent(alert);
    
    // Show modal
    const modal = document.getElementById('alert-detail-modal');
    modal.classList.add('active');
    
    // Update acknowledge button
    const ackButton = modal.querySelector('.btn-primary');
    if (ackButton) {
        if (alert.acknowledged) {
            ackButton.style.display = 'none';
        } else {
            ackButton.style.display = 'flex';
        }
    }
}

// Create alert detail content
function createAlertDetailContent(alert) {
    const alertTime = new Date(alert.timestamp).toLocaleString();
    const acknowledgedTime = alert.acknowledgedAt ? 
        new Date(alert.acknowledgedAt).toLocaleString() : null;
    
    return `
        <div class="alert-detail">
            <div class="detail-row">
                <strong>Alert ID:</strong>
                <span>${alert.id}</span>
            </div>
            
            <div class="detail-row">
                <strong>Severity:</strong>
                <span class="alert-severity-badge ${alert.severity}">
                    <i class="fas ${getSeverityIcon(alert.severity)}"></i>
                    ${alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                </span>
            </div>
            
            <div class="detail-row">
                <strong>Site:</strong>
                <span>${alert.siteName}</span>
            </div>
            
            <div class="detail-row">
                <strong>Type:</strong>
                <span>${alert.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
            </div>
            
            <div class="detail-row">
                <strong>Message:</strong>
                <span>${alert.message}</span>
            </div>
            
            <div class="detail-row">
                <strong>Occurred:</strong>
                <span>${alertTime}</span>
            </div>
            
            <div class="detail-row">
                <strong>Status:</strong>
                <span class="alert-status-badge ${alert.status}">
                    <i class="fas ${getStatusIcon(alert.status)}"></i>
                    ${alert.status.charAt(0).toUpperCase() + alert.status.slice(1)}
                </span>
            </div>
            
            ${alert.acknowledged ? `
                <div class="detail-row">
                    <strong>Acknowledged by:</strong>
                    <span>${alert.acknowledgedBy}</span>
                </div>
                
                <div class="detail-row">
                    <strong>Acknowledged at:</strong>
                    <span>${acknowledgedTime}</span>
                </div>
            ` : ''}
        </div>
        
        <style>
            .alert-detail {
                display: flex;
                flex-direction: column;
                gap: 1rem;
            }
            
            .detail-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 0.5rem 0;
                border-bottom: 1px solid #eee;
            }
            
            .detail-row:last-child {
                border-bottom: none;
            }
            
            .alert-severity-badge, .alert-status-badge {
                display: flex;
                align-items: center;
                gap: 0.25rem;
                padding: 0.25rem 0.5rem;
                border-radius: 12px;
                font-size: 0.8rem;
                font-weight: 500;
            }
            
            .alert-severity-badge.danger, .alert-status-badge.active {
                background: #ffebee;
                color: #f44336;
            }
            
            .alert-severity-badge.warning, .alert-status-badge.acknowledged {
                background: #fff3e0;
                color: #ff9800;
            }
            
            .alert-severity-badge.info {
                background: #e3f2fd;
                color: #2196f3;
            }
            
            .alert-status-badge.resolved {
                background: #e8f5e8;
                color: #4caf50;
            }
        </style>
    `;
}

// Close alert modal
function closeAlertModal() {
    const modal = document.getElementById('alert-detail-modal');
    modal.classList.remove('active');
    currentAlert = null;
}

// Acknowledge alert from modal
async function acknowledgeAlertFromModal() {
    if (currentAlert && !currentAlert.acknowledged) {
        await acknowledgeAlert(currentAlert.id);
        closeAlertModal();
    }
}

// Refresh alerts data
async function refreshAlerts() {
    try {
        await loadAlertsData();
        populateSiteFilter();
        renderAlerts();
        updateAlertSummary();
        showToast('Alerts refreshed successfully', 'success');
        
    } catch (error) {
        console.error('Error refreshing alerts:', error);
        showToast('Failed to refresh alerts', 'danger');
    }
}

// Export functions
window.initializeAlertsPageModule = initializeAlertsPageModule;
window.filterAlerts = filterAlerts;
window.clearAlertFilters = clearAlertFilters;
window.toggleAlertSelection = toggleAlertSelection;
window.toggleSelectAll = toggleSelectAll;
window.acknowledgeAlert = acknowledgeAlert;
window.bulkAcknowledge = bulkAcknowledge;
window.bulkResolve = bulkResolve;
window.showAlertDetails = showAlertDetails;
window.closeAlertModal = closeAlertModal;
window.acknowledgeAlertFromModal = acknowledgeAlertFromModal;
window.refreshAlerts = refreshAlerts;