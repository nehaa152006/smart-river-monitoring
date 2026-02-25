/**
 * Profile and User Management Module
 * Handles profile information, notifications, security, preferences, and permissions
 */

let profileData = {};
let originalProfileData = {};

// Initialize profile page
function initializeProfilePage() {
    loadProfileData();
    populateProfileForm();
    setupPasswordStrengthValidator();
    showProfileTab('personal');
}

// Load profile data
function loadProfileData() {
    profileData = {
        personal: {
            firstName: 'Rajesh',
            lastName: 'Kumar',
            email: 'rajesh.kumar@waterboard.gov.in',
            phone: '+91 98765 43210',
            title: 'Senior Hydrologist',
            employeeId: 'WB2024001',
            bio: 'Experienced hydrologist with 15+ years in water resource management and flood prediction systems.'
        },
        notifications: {
            critical: { email: true, sms: true, push: true },
            warning: { email: true, sms: false, push: true },
            device: { email: true, push: false },
            reports: { email: true }
        },
        preferences: {
            theme: 'light',
            language: 'en',
            refreshInterval: 60,
            showTooltips: true,
            enableSounds: true
        },
        security: {
            lastPasswordChange: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
            twoFactorEnabled: false,
            sessions: [
                {
                    id: 'current',
                    device: 'Windows PC - Chrome',
                    location: 'Hyderabad, IN',
                    time: 'Current Session',
                    current: true
                },
                {
                    id: 'mobile-001',
                    device: 'Android Mobile - App',
                    location: 'Hyderabad, IN',
                    time: '2 hours ago',
                    current: false
                },
                {
                    id: 'ipad-001',
                    device: 'iPad - Safari',
                    location: 'Mumbai, IN',
                    time: '1 day ago',
                    current: false
                }
            ]
        }
    };
    
    originalProfileData = JSON.parse(JSON.stringify(profileData));
}

// Populate profile form with data
function populateProfileForm() {
    document.getElementById('first-name').value = profileData.personal.firstName;
    document.getElementById('last-name').value = profileData.personal.lastName;
    document.getElementById('email').value = profileData.personal.email;
    document.getElementById('phone').value = profileData.personal.phone;
    document.getElementById('title').value = profileData.personal.title;
    document.getElementById('employee-id').value = profileData.personal.employeeId;
    document.getElementById('bio').value = profileData.personal.bio;
    
    // Update profile header
    document.getElementById('profile-name').textContent = `Dr. ${profileData.personal.firstName} ${profileData.personal.lastName}`;
    document.getElementById('profile-role').textContent = profileData.personal.title;
    
    // Set notification preferences
    setNotificationPreferences();
    
    // Set application preferences
    setApplicationPreferences();
}

// Set notification preferences
function setNotificationPreferences() {
    document.getElementById('critical-email').checked = profileData.notifications.critical.email;
    document.getElementById('critical-sms').checked = profileData.notifications.critical.sms;
    document.getElementById('critical-push').checked = profileData.notifications.critical.push;
    
    document.getElementById('warning-email').checked = profileData.notifications.warning.email;
    document.getElementById('warning-sms').checked = profileData.notifications.warning.sms;
    document.getElementById('warning-push').checked = profileData.notifications.warning.push;
    
    document.getElementById('device-email').checked = profileData.notifications.device.email;
    document.getElementById('device-push').checked = profileData.notifications.device.push;
    
    document.getElementById('report-email').checked = profileData.notifications.reports.email;
}

// Set application preferences
function setApplicationPreferences() {
    document.getElementById('theme-select').value = profileData.preferences.theme;
    document.getElementById('language-select').value = profileData.preferences.language;
    document.getElementById('refresh-interval').value = profileData.preferences.refreshInterval;
    document.getElementById('show-tooltips').checked = profileData.preferences.showTooltips;
    document.getElementById('enable-sounds').checked = profileData.preferences.enableSounds;
}

// Show profile tab
function showProfileTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[onclick="showProfileTab('${tabName}')"]`).classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.settings-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
}

// Personal information functions
function editPersonalInfo() {
    // Enable form inputs
    const inputs = document.querySelectorAll('#personal-info-form input, #personal-info-form textarea');
    inputs.forEach(input => {
        if (input.id !== 'employee-id' && input.id !== 'email') { // Keep these readonly
            input.removeAttribute('readonly');
        }
    });
    
    // Show form actions
    document.getElementById('personal-actions').style.display = 'flex';
    
    // Hide edit button
    document.querySelector('[onclick="editPersonalInfo()"]').style.display = 'none';
}

function cancelEditPersonalInfo() {
    // Restore original values
    populateProfileForm();
    
    // Disable form inputs
    const inputs = document.querySelectorAll('#personal-info-form input, #personal-info-form textarea');
    inputs.forEach(input => {
        input.setAttribute('readonly', true);
    });
    
    // Hide form actions
    document.getElementById('personal-actions').style.display = 'none';
    
    // Show edit button
    document.querySelector('[onclick="editPersonalInfo()"]').style.display = 'flex';
}

function savePersonalInfo() {
    // Update profile data
    profileData.personal.firstName = document.getElementById('first-name').value;
    profileData.personal.lastName = document.getElementById('last-name').value;
    profileData.personal.phone = document.getElementById('phone').value;
    profileData.personal.title = document.getElementById('title').value;
    profileData.personal.bio = document.getElementById('bio').value;
    
    // Update profile header
    document.getElementById('profile-name').textContent = `Dr. ${profileData.personal.firstName} ${profileData.personal.lastName}`;
    document.getElementById('profile-role').textContent = profileData.personal.title;
    
    // Disable form inputs
    const inputs = document.querySelectorAll('#personal-info-form input, #personal-info-form textarea');
    inputs.forEach(input => {
        input.setAttribute('readonly', true);
    });
    
    // Hide form actions
    document.getElementById('personal-actions').style.display = 'none';
    
    // Show edit button
    document.querySelector('[onclick="editPersonalInfo()"]').style.display = 'flex';
    
    showToast('Personal information updated successfully', 'success');
}

// Notification settings
function saveNotificationSettings() {
    profileData.notifications.critical.email = document.getElementById('critical-email').checked;
    profileData.notifications.critical.sms = document.getElementById('critical-sms').checked;
    profileData.notifications.critical.push = document.getElementById('critical-push').checked;
    
    profileData.notifications.warning.email = document.getElementById('warning-email').checked;
    profileData.notifications.warning.sms = document.getElementById('warning-sms').checked;
    profileData.notifications.warning.push = document.getElementById('warning-push').checked;
    
    profileData.notifications.device.email = document.getElementById('device-email').checked;
    profileData.notifications.device.push = document.getElementById('device-push').checked;
    
    profileData.notifications.reports.email = document.getElementById('report-email').checked;
    
    showToast('Notification preferences saved', 'success');
}

// Security functions
function showChangePasswordModal() {
    document.getElementById('change-password-modal').style.display = 'flex';
    document.getElementById('change-password-form').reset();
    document.getElementById('password-strength').className = 'password-strength';
}

function closeChangePasswordModal() {
    document.getElementById('change-password-modal').style.display = 'none';
}

function setup2FA() {
    showToast('Two-factor authentication setup initiated. Check your email for instructions.', 'info');
    
    // Simulate enabling 2FA
    setTimeout(() => {
        profileData.security.twoFactorEnabled = true;
        document.querySelector('[onclick="setup2FA()"]').innerHTML = '<i class="fas fa-shield-alt"></i> Manage 2FA';
        showToast('Two-factor authentication enabled successfully', 'success');
    }, 3000);
}

function revokeSession(sessionId) {
    if (confirm('Are you sure you want to revoke this session?')) {
        profileData.security.sessions = profileData.security.sessions.filter(s => s.id !== sessionId);
        
        // Remove the session from UI
        document.querySelector(`[onclick="revokeSession('${sessionId}')"]`).closest('.login-entry').remove();
        
        showToast('Session revoked successfully', 'success');
    }
}

function changePassword() {
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('Please fill in all password fields', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }
    
    if (newPassword.length < 8) {
        showToast('Password must be at least 8 characters long', 'error');
        return;
    }
    
    // Simulate password change
    showToast('Changing password...', 'info');
    
    setTimeout(() => {
        profileData.security.lastPasswordChange = new Date();
        closeChangePasswordModal();
        showToast('Password changed successfully', 'success');
    }, 2000);
}

// Password strength validator
function setupPasswordStrengthValidator() {
    const newPasswordInput = document.getElementById('new-password');
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function() {
            const password = this.value;
            const strengthDiv = document.getElementById('password-strength');
            
            if (password.length === 0) {
                strengthDiv.className = 'password-strength';
                strengthDiv.textContent = '';
                return;
            }
            
            const strength = calculatePasswordStrength(password);
            
            if (strength < 3) {
                strengthDiv.className = 'password-strength weak';
                strengthDiv.textContent = 'Weak: Password needs improvement';
            } else if (strength < 5) {
                strengthDiv.className = 'password-strength medium';
                strengthDiv.textContent = 'Medium: Password is acceptable';
            } else {
                strengthDiv.className = 'password-strength strong';
                strengthDiv.textContent = 'Strong: Password is secure';
            }
        });
    }
}

function calculatePasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    return strength;
}

// Preferences functions
function changeTheme() {
    const theme = document.getElementById('theme-select').value;
    profileData.preferences.theme = theme;
    
    // Apply theme (basic implementation)
    document.documentElement.setAttribute('data-theme', theme);
    
    showToast(`Theme changed to ${theme}`, 'info');
}

function changeLanguage() {
    const language = document.getElementById('language-select').value;
    profileData.preferences.language = language;
    
    showToast('Language preference updated', 'info');
}

function updateRefreshInterval() {
    const interval = document.getElementById('refresh-interval').value;
    profileData.preferences.refreshInterval = parseInt(interval);
    
    if (interval === '0') {
        showToast('Auto-refresh disabled', 'info');
    } else {
        showToast(`Auto-refresh set to ${interval} seconds`, 'info');
    }
}

function savePreferences() {
    profileData.preferences.theme = document.getElementById('theme-select').value;
    profileData.preferences.language = document.getElementById('language-select').value;
    profileData.preferences.refreshInterval = parseInt(document.getElementById('refresh-interval').value);
    profileData.preferences.showTooltips = document.getElementById('show-tooltips').checked;
    profileData.preferences.enableSounds = document.getElementById('enable-sounds').checked;
    
    showToast('Preferences saved successfully', 'success');
}

// Permissions functions
function requestPermissions() {
    showToast('Permission request sent to system administrator', 'info');
    
    // Simulate request processing
    setTimeout(() => {
        showToast('You will be notified when your request is reviewed', 'info');
    }, 2000);
}

// Avatar functions
function showChangeAvatarModal() {
    showToast('Avatar upload feature coming soon', 'info');
}

// Utility functions
function formatDate(date) {
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.currentPage === 'profile') {
            initializeProfilePage();
        }
    });
} else if (window.currentPage === 'profile') {
    initializeProfilePage();
}