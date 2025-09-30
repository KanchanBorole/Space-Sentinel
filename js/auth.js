// Authentication system using Flask backend API

class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.isLoginMode = true;
        this.apiBaseUrl = 'https://127.0.0.1:5500/api';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuthStatus();
    }

    setupEventListeners() {
        const loginBtn = document.getElementById('loginBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const authForm = document.getElementById('authForm');
        const switchMode = document.getElementById('switchMode');
        const modal = document.getElementById('loginModal');

        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.showLoginModal());
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }

        if (authForm) {
            authForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        if (switchMode) {
            switchMode.addEventListener('click', () => this.toggleMode());
        }

        // Close modal when clicking outside
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal();
                }
            });
        }

        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    async checkAuthStatus() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/user`, {
                method: 'GET',
                credentials: 'same-origin'
            });
            
            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                this.updateUI();
                this.initializeUserFeatures();
            }
        } catch (error) {
            console.log('No active session found');
        }
    }

    showLoginModal() {
        const modal = document.getElementById('loginModal');
        if (modal) {
            modal.classList.add('show');
            modal.style.display = 'flex';
            this.resetForm();
        }
    }

    closeModal() {
        const modal = document.getElementById('loginModal');
        if (modal) {
            modal.classList.remove('show');
            modal.style.display = 'none';
        }
    }

    toggleMode() {
        this.isLoginMode = !this.isLoginMode;
        this.updateModalUI();
    }

    updateModalUI() {
        const modalTitle = document.getElementById('modalTitle');
        const emailGroup = document.getElementById('emailGroup');
        const switchMode = document.getElementById('switchMode');
        const submitBtn = document.querySelector('#authForm button[type="submit"]');

        if (this.isLoginMode) {
            modalTitle.textContent = 'Login';
            emailGroup.style.display = 'none';
            switchMode.textContent = 'Sign Up Instead';
            submitBtn.textContent = 'Login';
        } else {
            modalTitle.textContent = 'Sign Up';
            emailGroup.style.display = 'block';
            switchMode.textContent = 'Login Instead';
            submitBtn.textContent = 'Sign Up';
        }
    }

    resetForm() {
        const form = document.getElementById('authForm');
        if (form) {
            form.reset();
        }
        this.updateModalUI();
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const username = formData.get('username');
        const password = formData.get('password');
        const email = formData.get('email');

        if (this.isLoginMode) {
            await this.login(username, password);
        } else {
            await this.signup(username, email, password);
        }
    }

    async login(username, password) {
        try {
            if (!username || !password) {
                throw new Error('Please fill in all fields');
            }

            const response = await fetch(`${this.apiBaseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'same-origin',
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            this.currentUser = data.user;
            this.updateUI();
            this.closeModal();
            
            Utils.showNotification(`Welcome back, ${username}!`, 'success');
            
            // Initialize user-specific features
            this.initializeUserFeatures();

        } catch (error) {
            Utils.showNotification(error.message, 'error');
        }
    }

    async signup(username, email, password) {
        try {
            if (!username || !email || !password) {
                throw new Error('Please fill in all fields');
            }

            if (!Utils.isValidEmail(email)) {
                throw new Error('Please enter a valid email address');
            }

            if (password.length < 6) {
                throw new Error('Password must be at least 6 characters long');
            }

            const response = await fetch(`${this.apiBaseUrl}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'same-origin',
                body: JSON.stringify({ username, email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed');
            }

            this.currentUser = data.user;
            this.updateUI();
            this.closeModal();
            
            Utils.showNotification(`Welcome to SatTracker, ${username}!`, 'success');
            
            // Initialize user-specific features
            this.initializeUserFeatures();

        } catch (error) {
            Utils.showNotification(error.message, 'error');
        }
    }

    async logout() {
        try {
            if (this.currentUser) {
                Utils.showNotification(`Goodbye, ${this.currentUser.username}!`, 'info');
            }

            await fetch(`${this.apiBaseUrl}/auth/logout`, {
                method: 'POST',
                credentials: 'same-origin'
            });

            this.currentUser = null;
            this.updateUI();
            
            // Clean up user-specific features
            this.cleanupUserFeatures();

        } catch (error) {
            console.error('Logout error:', error);
            // Still clear local state even if server request fails
            this.currentUser = null;
            this.updateUI();
            this.cleanupUserFeatures();
        }
    }

    updateUI() {
        const loginBtn = document.getElementById('loginBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const userWelcome = document.getElementById('userWelcome');

        if (this.currentUser) {
            // User is logged in
            Utils.hide(loginBtn);
            Utils.show(logoutBtn);
            Utils.show(userWelcome);
            
            if (userWelcome) {
                userWelcome.textContent = `Hello, ${this.currentUser.username}`;
            }
        } else {
            // User is not logged in
            Utils.show(loginBtn);
            Utils.hide(logoutBtn);
            Utils.hide(userWelcome);
        }
    }

    async initializeUserFeatures() {
        if (!this.currentUser) return;

        // Load user preferences
        const preferences = this.currentUser.preferences || {};
        
        // Apply saved location if available
        if (preferences.location) {
            // Notify other modules about user location
            window.dispatchEvent(new CustomEvent('userLocationLoaded', {
                detail: preferences.location
            }));
        }

        // Load watchlist from backend
        if (window.WatchlistManager) {
            await window.WatchlistManager.loadWatchlistFromBackend();
        }

        // Apply alert preferences
        if (preferences.alerts_enabled && window.AlertSystem) {
            window.AlertSystem.enableAlerts();
        }

        // Apply other preferences
        if (preferences.auto_center && window.MapManager) {
            window.MapManager.setAutoCenter(true);
        }
    }

    cleanupUserFeatures() {
        // Clean up user-specific data and features
        if (window.WatchlistManager) {
            window.WatchlistManager.clearWatchlist();
        }

        if (window.AlertSystem) {
            window.AlertSystem.disableAlerts();
        }
    }

    // API helper methods
    async makeApiCall(endpoint, options = {}) {
        const response = await fetch(`${this.apiBaseUrl}${endpoint}`, {
            credentials: 'same-origin',
            ...options
        });
        
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || 'API request failed');
        }
        
        return response.json();
    }

    // Public methods for other modules
    isAuthenticated() {
        return !!this.currentUser;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    async updateUserPreferences(preferences) {
        if (!this.currentUser) return false;

        try {
            // Update current user preferences locally
            this.currentUser.preferences = {
                ...this.currentUser.preferences,
                ...preferences
            };

            // TODO: Add API endpoint for updating user preferences
            // For now, just update locally
            return true;

        } catch (error) {
            console.error('Failed to update user preferences:', error);
            return false;
        }
    }

    getUserPreference(key, defaultValue = null) {
        if (!this.currentUser || !this.currentUser.preferences) {
            return defaultValue;
        }
        return this.currentUser.preferences[key] !== undefined 
            ? this.currentUser.preferences[key] 
            : defaultValue;
    }
}

// Global modal functions
function closeModal() {
    if (window.Auth) {
        window.Auth.closeModal();
    }
}

// Initialize authentication system
document.addEventListener('DOMContentLoaded', () => {
    window.Auth = new AuthSystem();
});
