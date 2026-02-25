// Smart River Monitoring System - Main Application JavaScript

// Global application state
window.RiverMonitor = {
    currentUser: null,
    currentPage: 'dashboard',
    isAuthenticated: false,
    isLoading: false,
    notifications: [],
    intervalIds: []
};

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Application initialization
function initializeApp() {
    console.log('Initializing Smart River Monitoring System...');
    
    // Show loading screen
    showLoadingScreen();
    
    // Simulate loading time
    setTimeout(() => {
        hideLoadingScreen();
        
        // Check authentication status
        if (isUserLoggedIn()) {
            showMainApp();
            initializeDashboard();
            startRealTimeUpdates();
        } else {
            showLoginPage();
        }
    }, 2000);
    
    // Initialize event listeners
    initializeEventListeners();
}

// Show/Hide loading screen
function showLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        loadingScreen.style.display = 'flex';
    }
}

function hideLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 300);
    }
}

// Check if user is logged in (for demo purposes, we'll use localStorage)
function isUserLoggedIn() {
    return localStorage.getItem('riverMonitor_isLoggedIn') === 'true';
}

// Show login page
function showLoginPage() {
    document.getElementById('login-page').style.display = 'block';
    document.getElementById('main-app').style.display = 'none';
    RiverMonitor.isAuthenticated = false;
}

// Show main application
function showMainApp() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('main-app').style.display = 'grid';
    RiverMonitor.isAuthenticated = true;
}

// Page navigation
function showPage(pageName) {
    // Hide all pages
    const pages = document.querySelectorAll('.content-page');
    pages.forEach(page => {
        page.classList.remove('active');
    });
    
    // Show selected page
    const targetPage = document.getElementById(pageName + '-page');
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Update navigation active state
    updateNavigation(pageName);
    
    // Update current page
    RiverMonitor.currentPage = pageName;
    
    // Initialize page-specific functionality
    initializePage(pageName);
}

// Update navigation active states
function updateNavigation(activePage) {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
    });
    
    // Find and activate the correct nav item
    const activeNavItem = document.querySelector(`[onclick="showPage('${activePage}')"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }
}

// Initialize page-specific functionality
function initializePage(pageName) {
    switch(pageName) {
        case 'dashboard':
            initializeDashboard();
            break;
        case 'sites':
            initializeSitesPage();
            break;
        case 'alerts':
            initializeAlertsPage();
            break;
        case 'heatmap':
            initializeHeatmapPage();
            break;
        case 'devices':
            if (typeof initializeDevicesPage === 'function') {
                initializeDevicesPage();
            }
            break;
        case 'analytics':
            if (typeof initializeAnalyticsPage === 'function') {
                initializeAnalyticsPage();
            }
            break;
        case 'profile':
            if (typeof initializeProfilePage === 'function') {
                initializeProfilePage();
            }
            break;
        case 'devices':
            initializeDevicesPage();
            break;
        case 'analytics':
            initializeAnalyticsPage();
            break;
        case 'profile':
            initializeProfilePage();
            break;
    }
}

// Mobile menu toggle
function toggleMobileMenu() {
    const sideNav = document.getElementById('side-nav');
    sideNav.classList.toggle('mobile-open');
}

// Profile menu toggle
function toggleProfileMenu() {
    const profileMenu = document.getElementById('profile-menu');
    profileMenu.classList.toggle('active');
}

// Show notifications panel
function showNotifications() {
    const panel = document.getElementById('notification-panel');
    panel.classList.add('active');
    
    // Add click outside listener
    setTimeout(() => {
        document.addEventListener('click', closeNotificationsOnClickOutside);
    }, 100);
}

// Hide notifications panel
function hideNotifications() {
    const panel = document.getElementById('notification-panel');
    panel.classList.remove('active');
    document.removeEventListener('click', closeNotificationsOnClickOutside);
}

// Close notifications when clicking outside
function closeNotificationsOnClickOutside(event) {
    const panel = document.getElementById('notification-panel');
    const notificationBtn = document.querySelector('.notification-btn');
    
    if (!panel.contains(event.target) && !notificationBtn.contains(event.target)) {
        hideNotifications();
    }
}

// Toggle password visibility
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.querySelector('.toggle-password i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.classList.remove('fa-eye');
        toggleBtn.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleBtn.classList.remove('fa-eye-slash');
        toggleBtn.classList.add('fa-eye');
    }
}

// Refresh data
function refreshData() {
    showLoadingIndicator();
    
    // Simulate API call
    setTimeout(() => {
        updateLastUpdatedTime();
        
        // Refresh current page data
        initializePage(RiverMonitor.currentPage);
        
        hideLoadingIndicator();
        showToast('Data refreshed successfully', 'success');
    }, 1500);
}

// Show loading indicator
function showLoadingIndicator() {
    const refreshBtn = document.querySelector('.refresh-btn');
    const icon = refreshBtn.querySelector('i');
    
    icon.classList.add('fa-spin');
    refreshBtn.disabled = true;
}

// Hide loading indicator
function hideLoadingIndicator() {
    const refreshBtn = document.querySelector('.refresh-btn');
    const icon = refreshBtn.querySelector('i');
    
    icon.classList.remove('fa-spin');
    refreshBtn.disabled = false;
}

// Update last updated time
function updateLastUpdatedTime() {
    const timeElement = document.getElementById('last-updated-time');
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    
    if (timeElement) {
        timeElement.textContent = `${timeString}`;
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas ${getToastIcon(type)}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add to page
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Remove toast
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// Get icon for toast type
function getToastIcon(type) {
    switch(type) {
        case 'success': return 'fa-check-circle';
        case 'warning': return 'fa-exclamation-triangle';
        case 'danger': return 'fa-times-circle';
        case 'info':
        default: return 'fa-info-circle';
    }
}

// Logout function
function logout() {
    localStorage.removeItem('riverMonitor_isLoggedIn');
    localStorage.removeItem('riverMonitor_user');
    
    // Clear intervals
    RiverMonitor.intervalIds.forEach(id => clearInterval(id));
    RiverMonitor.intervalIds = [];
    
    // Reset state
    RiverMonitor.currentUser = null;
    RiverMonitor.isAuthenticated = false;
    
    // Show login page
    showLoginPage();
    
    showToast('Logged out successfully', 'info');
}

// Start real-time updates
function startRealTimeUpdates() {
    // Update dashboard every 30 seconds
    const dashboardInterval = setInterval(() => {
        if (RiverMonitor.currentPage === 'dashboard' && RiverMonitor.isAuthenticated) {
            updateDashboardData();
        }
    }, 30000);
    
    // Update last seen time every minute
    const timeInterval = setInterval(updateLastUpdatedTime, 60000);
    
    // Store interval IDs
    RiverMonitor.intervalIds.push(dashboardInterval, timeInterval);
}

// Initialize event listeners
function initializeEventListeners() {
    // Close mobile menu when clicking outside
    document.addEventListener('click', function(event) {
        const sideNav = document.getElementById('side-nav');
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        
        if (sideNav && sideNav.classList.contains('mobile-open')) {
            if (!sideNav.contains(event.target) && !mobileMenuBtn.contains(event.target)) {
                sideNav.classList.remove('mobile-open');
            }
        }
    });
    
    // Close profile menu when clicking outside
    document.addEventListener('click', function(event) {
        const profileMenu = document.getElementById('profile-menu');
        const profileBtn = document.querySelector('.profile-btn');
        
        if (profileMenu && profileMenu.classList.contains('active')) {
            if (!profileMenu.contains(event.target) && !profileBtn.contains(event.target)) {
                profileMenu.classList.remove('active');
            }
        }
    });
    
    // Handle window resize for responsive behavior
    window.addEventListener('resize', handleWindowResize);
}

// Handle window resize
function handleWindowResize() {
    const sideNav = document.getElementById('side-nav');
    
    // Close mobile menu on larger screens
    if (window.innerWidth > 768 && sideNav) {
        sideNav.classList.remove('mobile-open');
    }
}

// Placeholder functions for page initializations
function initializeSitesPage() {
    console.log('Initializing Sites page...');
    // This will be implemented when we create the sites page
}

function initializeAlertsPage() {
    console.log('Initializing Alerts page...');
    // Initialize the alerts page with the alerts.js module
    if (typeof window.initializeAlertsPageModule === 'function') {
        window.initializeAlertsPageModule();
    }
}

function initializeHeatMapPage() {
    console.log('Initializing Heat Map page...');
    // Initialize the heatmap page with the heatmap.js module
    if (typeof window.initializeHeatMapPageModule === 'function') {
        window.initializeHeatMapPageModule();
    }
}

function initializeDevicesPage() {
    console.log('Initializing Devices page...');
    // This will be implemented when we create the devices page
}

function initializeAnalyticsPage() {
    console.log('Initializing Analytics page...');
    // This will be implemented when we create the analytics page
}

function initializeProfilePage() {
    console.log('Initializing Profile page...');
    // This will be implemented when we create the profile page
}

// Utility functions
function formatDate(date) {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

function formatNumber(number, decimals = 1) {
    return Number(number).toFixed(decimals);
}

function getStatusColor(value, thresholds) {
    if (value >= thresholds.danger) return 'var(--color-danger)';
    if (value >= thresholds.warning) return 'var(--color-warning)';
    return 'var(--color-safe)';
}

function getStatusClass(value, thresholds) {
    if (value >= thresholds.danger) return 'danger';
    if (value >= thresholds.warning) return 'warning';
    return 'safe';
}

// Export functions for global use
window.showPage = showPage;
window.toggleMobileMenu = toggleMobileMenu;
window.toggleProfileMenu = toggleProfileMenu;
window.showNotifications = showNotifications;
window.hideNotifications = hideNotifications;
window.togglePassword = togglePassword;
window.refreshData = refreshData;
window.logout = logout;