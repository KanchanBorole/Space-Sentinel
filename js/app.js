// Main application controller and initialization

class SatelliteTrackerApp {
    constructor() {
        this.currentSection = 'dashboard';
        this.isInitialized = false;
        this.modules = {};
        this.init();
    }

    async init() {
        try {
            Utils.showLoading();
            
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                await new Promise(resolve => {
                    document.addEventListener('DOMContentLoaded', resolve);
                });
            }

            // Initialize core modules
            await this.initializeModules();
            
            // Setup navigation
            this.setupNavigation();
            
            // Setup global event listeners
            this.setupGlobalEventListeners();
            
            // Initialize UI state
            this.initializeUI();
            
            // Start periodic tasks
            this.startPeriodicTasks();
            
            this.isInitialized = true;
            Utils.hideLoading();
            
            Utils.showNotification('SatTracker initialized successfully', 'success', 3000);
            
        } catch (error) {
            Utils.hideLoading();
            Utils.handleError(error, 'Application initialization');
        }
    }

    async initializeModules() {
        // Modules are initialized by their respective files
        // We just need to wait for them to be available
        const moduleChecks = [
            () => window.Auth,
            () => window.SatelliteTracker,
            () => window.MapManager,
            () => window.AlertSystem,
            () => window.WatchlistManager,
            () => window.DebrisManager
        ];

        // Wait for all modules to be available
        for (const check of moduleChecks) {
            let attempts = 0;
            while (!check() && attempts < 50) {
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }
        }

        // Store module references
        this.modules = {
            auth: window.Auth,
            satellite: window.SatelliteTracker,
            map: window.MapManager,
            alerts: window.AlertSystem,
            watchlist: window.WatchlistManager,
            debris: window.DebrisManager
        };
    }

    setupNavigation() {
        const navButtons = document.querySelectorAll('.nav-btn');
        
        navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = btn.getAttribute('data-section');
                if (section) {
                    this.navigateToSection(section);
                }
            });
        });

        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            if (e.state && e.state.section) {
                this.navigateToSection(e.state.section, false);
            }
        });

        // Set initial URL state
        history.replaceState({ section: this.currentSection }, '', `#${this.currentSection}`);
    }

    navigateToSection(sectionId, pushState = true) {
        if (sectionId === this.currentSection) return;

        // Hide current section
        const currentSectionEl = document.getElementById(this.currentSection);
        if (currentSectionEl) {
            currentSectionEl.classList.remove('active');
        }

        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        const activeBtn = document.querySelector(`[data-section="${sectionId}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }

        // Show new section
        const newSectionEl = document.getElementById(sectionId);
        if (newSectionEl) {
            newSectionEl.classList.add('active');
        }

        // Update browser history
        if (pushState) {
            history.pushState({ section: sectionId }, '', `#${sectionId}`);
        }

        this.currentSection = sectionId;

        // Trigger section-specific initialization
        this.onSectionChange(sectionId);

        // Notify modules about section change
        window.dispatchEvent(new CustomEvent('sectionChanged', {
            detail: { section: sectionId }
        }));
    }

    onSectionChange(sectionId) {
        switch (sectionId) {
            case 'dashboard':
                this.initializeDashboard();
                break;
            case 'watchlist':
                this.initializeWatchlist();
                break;
            case 'debris':
                this.initializeDebris();
                break;
            case 'comparison':
                this.initializeComparison();
                break;
        }
    }

    initializeDashboard() {
        // Refresh map size after section change
        if (this.modules.map && this.modules.map.getMap()) {
            setTimeout(() => {
                this.modules.map.getMap().invalidateSize();
            }, 300);
        }

        // Update status panels
        this.updateDashboardStatus();
    }

    initializeWatchlist() {
        if (this.modules.watchlist) {
            this.modules.watchlist.refreshWatchlist();
        }
    }

    initializeDebris() {
        if (this.modules.debris) {
            this.modules.debris.refreshDebrisData();
        }
    }

    initializeComparison() {
        this.initializeComparisonChart();
    }

    setupGlobalEventListeners() {
        // Handle window visibility changes
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.onAppHidden();
            } else {
                this.onAppVisible();
            }
        });

        // Handle online/offline events
        window.addEventListener('online', () => {
            Utils.showNotification('Connection restored', 'success');
            this.onConnectionRestored();
        });

        window.addEventListener('offline', () => {
            Utils.showNotification('Connection lost - using cached data', 'warning');
        });

        // Handle app errors
        window.addEventListener('error', (error) => {
            console.error('Global error:', error);
            Utils.handleError(error.error || error, 'Application error');
        });

        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            Utils.handleError(event.reason, 'Promise rejection');
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });
    }

    handleKeyboardShortcuts(e) {
        // Alt + number keys for navigation
        if (e.altKey && !e.ctrlKey && !e.shiftKey) {
            switch (e.key) {
                case '1':
                    e.preventDefault();
                    this.navigateToSection('dashboard');
                    break;
                case '2':
                    e.preventDefault();
                    this.navigateToSection('watchlist');
                    break;
                case '3':
                    e.preventDefault();
                    this.navigateToSection('debris');
                    break;
                case '4':
                    e.preventDefault();
                    this.navigateToSection('comparison');
                    break;
            }
        }

        // Escape key to close modals
        if (e.key === 'Escape') {
            this.closeAllModals();
        }

        // Ctrl+L for location
        if (e.ctrlKey && e.key === 'l' && !e.altKey && !e.shiftKey) {
            e.preventDefault();
            if (this.modules.satellite) {
                this.modules.satellite.getCurrentLocation();
            }
        }
    }

    closeAllModals() {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.classList.remove('show');
            modal.style.display = 'none';
        });
    }

    initializeUI() {
        // Initialize tooltips for buttons
        this.initializeTooltips();
        
        // Set up responsive handlers
        this.setupResponsiveHandlers();
        
        // Initialize theme preferences
        this.initializeTheme();
        
        // Set up accessibility features
        this.setupAccessibility();
    }

    initializeTooltips() {
        const buttons = document.querySelectorAll('button[title], .nav-btn, .control-btn');
        
        buttons.forEach(btn => {
            if (!btn.getAttribute('title')) {
                // Add default tooltips based on content
                const text = btn.textContent.trim() || btn.querySelector('i')?.className;
                if (text) {
                    btn.setAttribute('title', text);
                }
            }
        });
    }

    setupResponsiveHandlers() {
        const mediaQuery = window.matchMedia('(max-width: 768px)');
        
        const handleResponsiveChange = (e) => {
            if (e.matches) {
                // Mobile layout
                document.body.classList.add('mobile-layout');
            } else {
                // Desktop layout
                document.body.classList.remove('mobile-layout');
            }
        };

        mediaQuery.addListener(handleResponsiveChange);
        handleResponsiveChange(mediaQuery);
    }

    initializeTheme() {
        // Check for user theme preference
        const savedTheme = Utils.loadFromStorage('theme', 'dark');
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    setupAccessibility() {
        // Add focus indicators for keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                document.body.classList.add('keyboard-navigation');
            }
        });

        document.addEventListener('mousedown', () => {
            document.body.classList.remove('keyboard-navigation');
        });

        // Announce section changes to screen readers
        const announcer = document.createElement('div');
        announcer.setAttribute('aria-live', 'polite');
        announcer.setAttribute('aria-atomic', 'true');
        announcer.className = 'sr-only';
        announcer.style.position = 'absolute';
        announcer.style.left = '-10000px';
        announcer.style.width = '1px';
        announcer.style.height = '1px';
        announcer.style.overflow = 'hidden';
        document.body.appendChild(announcer);

        window.addEventListener('sectionChanged', (e) => {
            announcer.textContent = `Navigated to ${e.detail.section} section`;
        });
    }

    startPeriodicTasks() {
        // Periodic UI updates
        setInterval(() => {
            this.updatePeriodicElements();
        }, 30000); // Every 30 seconds

        // Periodic cleanup
        setInterval(() => {
            this.performCleanup();
        }, 300000); // Every 5 minutes
    }

    updatePeriodicElements() {
        // Update relative timestamps
        const timeElements = document.querySelectorAll('[data-timestamp]');
        timeElements.forEach(el => {
            const timestamp = parseInt(el.getAttribute('data-timestamp'));
            if (timestamp) {
                el.textContent = Utils.getRelativeTime(timestamp);
            }
        });

        // Update connection status if needed
        if (this.modules.satellite) {
            const isOnline = this.modules.satellite.isOnline();
            this.updateConnectionIndicator(isOnline);
        }
    }

    updateConnectionIndicator(isOnline) {
        const indicators = document.querySelectorAll('.connection-indicator');
        indicators.forEach(indicator => {
            indicator.className = `connection-indicator ${isOnline ? 'connected' : 'disconnected'}`;
        });
    }

    performCleanup() {
        // Clean up old notifications
        const notifications = document.querySelectorAll('.notification');
        notifications.forEach(notification => {
            const age = Date.now() - (parseInt(notification.getAttribute('data-created')) || 0);
            if (age > 300000) { // 5 minutes
                notification.remove();
            }
        });

        // Clean up temporary elements
        const tempElements = document.querySelectorAll('.temp-element');
        tempElements.forEach(el => el.remove());
    }

    updateDashboardStatus() {
        if (!this.modules.satellite) return;

        const issData = this.modules.satellite.getISSData();
        if (issData) {
            // Animate status value updates
            const altitudeEl = document.getElementById('issAltitude');
            const speedEl = document.getElementById('issSpeed');
            
            if (altitudeEl && !altitudeEl.textContent.includes(issData.altitude)) {
                Utils.animateValue(altitudeEl, 0, issData.altitude, 1000, (val) => `${Math.round(val)} km`);
            }
            
            if (speedEl && !speedEl.textContent.includes(issData.velocity)) {
                Utils.animateValue(speedEl, 0, issData.velocity, 1000, (val) => `${Math.round(val)} km/h`);
            }
        }
    }

    initializeComparisonChart() {
        const canvas = document.getElementById('orbitChart');
        if (!canvas || !window.Chart) return;

        try {
            // Clear existing chart
            if (this.comparisonChart) {
                this.comparisonChart.destroy();
            }

            const ctx = canvas.getContext('2d');
            
            this.comparisonChart = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: ['Altitude', 'Speed', 'Inclination', 'Period', 'Eccentricity'],
                    datasets: [{
                        label: 'ISS',
                        data: [408, 27600, 51.6, 93, 0.0003],
                        borderColor: '#00d4ff',
                        backgroundColor: 'rgba(0, 212, 255, 0.2)',
                        pointBackgroundColor: '#00d4ff',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: '#00d4ff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: {
                                color: '#f5f5f5'
                            }
                        }
                    },
                    scales: {
                        r: {
                            angleLines: {
                                color: 'rgba(255, 255, 255, 0.1)'
                            },
                            grid: {
                                color: 'rgba(255, 255, 255, 0.1)'
                            },
                            pointLabels: {
                                color: '#f5f5f5'
                            },
                            ticks: {
                                color: 'rgba(255, 255, 255, 0.7)',
                                backdropColor: 'transparent'
                            }
                        }
                    }
                }
            });

        } catch (error) {
            console.error('Error initializing comparison chart:', error);
        }
    }

    onAppHidden() {
        // Reduce update frequency when app is hidden
        if (this.modules.satellite && this.modules.satellite.updateInterval) {
            // Increase interval to 30 seconds
            clearInterval(this.modules.satellite.updateInterval);
            this.modules.satellite.updateInterval = setInterval(() => {
                this.modules.satellite.updateSatelliteData();
            }, 30000);
        }
    }

    onAppVisible() {
        // Restore normal update frequency
        if (this.modules.satellite) {
            clearInterval(this.modules.satellite.updateInterval);
            this.modules.satellite.updateInterval = setInterval(() => {
                this.modules.satellite.updateSatelliteData();
            }, 5000);
            
            // Immediately update data
            this.modules.satellite.updateSatelliteData();
        }
    }

    onConnectionRestored() {
        // Refresh all data when connection is restored
        Object.values(this.modules).forEach(module => {
            if (module && typeof module.refresh === 'function') {
                module.refresh();
            }
        });
    }

    // Public methods
    getCurrentSection() {
        return this.currentSection;
    }

    getModule(name) {
        return this.modules[name];
    }

    isReady() {
        return this.isInitialized;
    }

    // Cleanup method
    destroy() {
        // Stop all intervals
        if (this.modules.satellite && this.modules.satellite.updateInterval) {
            clearInterval(this.modules.satellite.updateInterval);
        }

        // Destroy chart
        if (this.comparisonChart) {
            this.comparisonChart.destroy();
        }

        // Clean up modules
        Object.values(this.modules).forEach(module => {
            if (module && typeof module.destroy === 'function') {
                module.destroy();
            }
        });

        this.isInitialized = false;
    }
}

// Initialize the application
window.addEventListener('load', () => {
    window.SatelliteTrackerApp = new SatelliteTrackerApp();
});

// Export for global access
window.App = window.SatelliteTrackerApp;
