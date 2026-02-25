// Smart River Monitoring System - Authentication Module

// Demo user credentials (in production, this would be handled by backend authentication)
const DEMO_USERS = {
    'admin@rivermonitor.com': {
        password: 'admin123',
        name: 'System Administrator',
        role: 'admin',
        permissions: ['all']
    },
    'operator@rivermonitor.com': {
        password: 'operator123',
        name: 'Field Operator',
        role: 'operator',
        permissions: ['dashboard', 'sites', 'alerts', 'devices']
    },
    'viewer@rivermonitor.com': {
        password: 'viewer123',
        name: 'Data Viewer',
        role: 'viewer',
        permissions: ['dashboard', 'sites', 'analytics']
    }
};

// Initialize authentication when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeAuth();
});

// Initialize authentication
function initializeAuth() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
}

// Handle login form submission
async function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    // Validate inputs
    if (!username || !password) {
        showAuthError('Please enter both username and password');
        return;
    }
    
    // Show loading state
    showAuthLoading(true);
    
    try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Authenticate user
        const user = authenticateUser(username, password);
        
        if (user) {
            // Store authentication data
            localStorage.setItem('riverMonitor_isLoggedIn', 'true');
            localStorage.setItem('riverMonitor_user', JSON.stringify(user));
            
            // Set global user data
            RiverMonitor.currentUser = user;
            RiverMonitor.isAuthenticated = true;
            
            // Show success message
            showAuthSuccess('Login successful! Redirecting...');
            
            // Redirect to dashboard
            setTimeout(() => {
                showMainApp();
                initializeDashboard();
                startRealTimeUpdates();
                updateUserProfile(user);
            }, 1000);
            
        } else {
            showAuthError('Invalid username or password');
        }
        
    } catch (error) {
        console.error('Login error:', error);
        showAuthError('Login failed. Please try again.');
    } finally {
        showAuthLoading(false);
    }
}

// Authenticate user credentials
function authenticateUser(username, password) {
    const user = DEMO_USERS[username.toLowerCase()];
    
    if (user && user.password === password) {
        return {
            username: username,
            name: user.name,
            role: user.role,
            permissions: user.permissions,
            loginTime: new Date().toISOString()
        };
    }
    
    return null;
}

// Update user profile in UI
function updateUserProfile(user) {
    // Update user name in profile button
    const profileBtn = document.querySelector('.profile-btn span');
    if (profileBtn) {
        profileBtn.textContent = user.name;
    }
    
    // Update user avatar with role-based color
    const avatar = document.querySelector('.profile-btn img');
    if (avatar) {
        const roleColors = {
            admin: '4CAF50',
            operator: '2196F3',
            viewer: 'FF9800'
        };
        const color = roleColors[user.role] || '607D8B';
        avatar.src = `https://via.placeholder.com/40x40/${color}/white?text=${user.name.charAt(0)}`;
    }
}

// Show authentication loading state
function showAuthLoading(loading) {
    const loginBtn = document.querySelector('.login-btn');
    const btnText = loginBtn.querySelector('span') || loginBtn;
    const btnIcon = loginBtn.querySelector('i');
    
    if (loading) {
        loginBtn.disabled = true;
        btnIcon.className = 'fas fa-spinner fa-spin';
        if (btnText.tagName !== 'I') {
            btnText.textContent = 'Signing In...';
        }
    } else {
        loginBtn.disabled = false;
        btnIcon.className = 'fas fa-sign-in-alt';
        if (btnText.tagName !== 'I') {
            btnText.textContent = 'Sign In';
        }
    }
}

// Show authentication error
function showAuthError(message) {
    removeAuthMessages();
    
    const loginForm = document.getElementById('login-form');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'auth-message auth-error';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    loginForm.appendChild(errorDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        removeAuthMessages();
    }, 5000);
}

// Show authentication success
function showAuthSuccess(message) {
    removeAuthMessages();
    
    const loginForm = document.getElementById('login-form');
    const successDiv = document.createElement('div');
    successDiv.className = 'auth-message auth-success';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    loginForm.appendChild(successDiv);
}

// Remove authentication messages
function removeAuthMessages() {
    const existingMessages = document.querySelectorAll('.auth-message');
    existingMessages.forEach(message => message.remove());
}

// Handle forgot password
function handleForgotPassword() {
    // In a real application, this would open a forgot password form or modal
    alert('Forgot Password feature would be implemented here.\n\nDemo credentials:\n• admin@rivermonitor.com / admin123\n• operator@rivermonitor.com / operator123\n• viewer@rivermonitor.com / viewer123');
}

// Get current user data
function getCurrentUser() {
    const userData = localStorage.getItem('riverMonitor_user');
    return userData ? JSON.parse(userData) : null;
}

// Check if user has specific permission
function hasPermission(permission) {
    const user = getCurrentUser();
    if (!user) return false;
    
    return user.permissions.includes('all') || user.permissions.includes(permission);
}

// Get user role
function getUserRole() {
    const user = getCurrentUser();
    return user ? user.role : null;
}

// Session management
function checkSessionValidity() {
    const user = getCurrentUser();
    if (!user) return false;
    
    // Check if session is older than 24 hours
    const loginTime = new Date(user.loginTime);
    const now = new Date();
    const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
    
    return hoursDiff < 24;
}

// Auto-logout on session expiry
function startSessionMonitoring() {
    setInterval(() => {
        if (RiverMonitor.isAuthenticated && !checkSessionValidity()) {
            logout();
            showAuthError('Your session has expired. Please login again.');
        }
    }, 60000); // Check every minute
}

// Export functions for global use
window.handleForgotPassword = handleForgotPassword;
window.getCurrentUser = getCurrentUser;
window.hasPermission = hasPermission;
window.getUserRole = getUserRole;

// Add CSS styles for auth messages
const authStyles = `
    .auth-message {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1rem;
        border-radius: 8px;
        font-size: 0.9rem;
        margin-top: 1rem;
        animation: slideIn 0.3s ease;
    }
    
    .auth-error {
        background: #ffebee;
        color: #c62828;
        border: 1px solid #ef5350;
    }
    
    .auth-success {
        background: #e8f5e8;
        color: #2e7d2e;
        border: 1px solid #4caf50;
    }
    
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;

// Inject auth styles
const styleSheet = document.createElement('style');
styleSheet.textContent = authStyles;
document.head.appendChild(styleSheet);

// Start session monitoring when authenticated
document.addEventListener('DOMContentLoaded', function() {
    if (localStorage.getItem('riverMonitor_isLoggedIn') === 'true') {
        startSessionMonitoring();
        const user = getCurrentUser();
        if (user) {
            RiverMonitor.currentUser = user;
            updateUserProfile(user);
        }
    }
});

// Add forgot password link event listener
document.addEventListener('DOMContentLoaded', function() {
    const forgotPasswordLink = document.querySelector('.forgot-password');
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', function(e) {
            e.preventDefault();
            handleForgotPassword();
        });
    }
});