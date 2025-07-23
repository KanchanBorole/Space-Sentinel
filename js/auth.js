// Authentication system using localStorage

class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.users = this.loadUsers();
        this.isLoginMode = true;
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

    checkAuthStatus() {
        const savedUser = Utils.loadFromStorage('currentUser');
        if (savedUser) {
            this.currentUser = savedUser;
            this.updateUI();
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

            const user = this.users.find(u => u.username === username);
            
            if (!user) {
                throw new Error('User not found');
            }

            // Simulate password checking (in real app, use proper hashing)
            if (user.password !== this.hashPassword(password)) {
                throw new Error('Invalid password');
            }

            // Update last login
            user.lastLogin = Date.now();
            this.saveUsers();

            this.currentUser = { ...user };
            delete this.currentUser.password; // Don't store password in current session

            Utils.saveToStorage('currentUser', this.currentUser);
            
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

            // Check if user already exists
            if (this.users.find(u => u.username === username)) {
                throw new Error('Username already exists');
            }

            if (this.users.find(u => u.email === email)) {
                throw new Error('Email already registered');
            }

            // Create new user
            const newUser = {
                id: Utils.generateId(),
                username,
                email,
                password: this.hashPassword(password),
                createdAt: Date.now(),
                lastLogin: Date.now(),
                preferences: {
                    alertsEnabled: false,
                    location: null,
                    watchlist: [],
                    debrisAlertsEnabled: true,
                    soundEnabled: true,
                    autoCenter: true
                }
            };

            this.users.push(newUser);
            this.saveUsers();

            // Auto login after signup
            this.currentUser = { ...newUser };
            delete this.currentUser.password;

            Utils.saveToStorage('currentUser', this.currentUser);
            
            this.updateUI();
            this.closeModal();
            
            Utils.showNotification(`Welcome to SatTracker, ${username}!`, 'success');
            
            // Initialize user-specific features
            this.initializeUserFeatures();

        } catch (error) {
            Utils.showNotification(error.message, 'error');
        }
    }

    logout() {
        if (this.currentUser) {
            Utils.showNotification(`Goodbye, ${this.currentUser.username}!`, 'info');
        }

        this.currentUser = null;
        Utils.removeFromStorage('currentUser');
        this.updateUI();
        
        // Clean up user-specific features
        this.cleanupUserFeatures();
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

    initializeUserFeatures() {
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

        // Load watchlist
        if (preferences.watchlist && window.WatchlistManager) {
            window.WatchlistManager.loadWatchlist(preferences.watchlist);
        }

        // Apply alert preferences
        if (preferences.alertsEnabled && window.AlertSystem) {
            window.AlertSystem.enableAlerts();
        }

        // Apply other preferences
        if (preferences.autoCenter && window.MapManager) {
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

    // Simple password hashing (use proper hashing in production)
    hashPassword(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return hash.toString();
    }

    loadUsers() {
        return Utils.loadFromStorage('users', []);
    }

    saveUsers() {
        Utils.saveToStorage('users', this.users);
    }

    // Public methods for other modules
    isAuthenticated() {
        return !!this.currentUser;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    updateUserPreferences(preferences) {
        if (!this.currentUser) return false;

        // Update current user preferences
        this.currentUser.preferences = {
            ...this.currentUser.preferences,
            ...preferences
        };

        // Update in users array
        const userIndex = this.users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex !== -1) {
            this.users[userIndex].preferences = this.currentUser.preferences;
            this.saveUsers();
        }

        // Update current session
        Utils.saveToStorage('currentUser', this.currentUser);
        
        return true;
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
