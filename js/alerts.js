// Alert system for satellite tracking notifications

class AlertSystem {
    constructor() {
        this.isEnabled = false;
        this.userLocation = null;
        this.alertThresholds = {
            proximity: 1000, // km - alert when satellite is within this distance
            elevation: 10,   // degrees - minimum elevation for visibility
            duration: 300    // seconds - minimum pass duration
        };
        this.activeAlerts = new Map();
        this.alertHistory = [];
        this.soundEnabled = true;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadUserPreferences();
    }

    setupEventListeners() {
        // Listen for satellite position updates
        window.addEventListener('satellitePositionUpdate', (event) => {
            this.checkSatelliteProximity(event.detail.satellite, event.detail.data);
        });

        // Listen for user location updates
        window.addEventListener('userLocationUpdate', (event) => {
            this.updateUserLocation(event.detail);
        });

        // Listen for alerts toggle
        window.addEventListener('alertsToggled', (event) => {
            this.setEnabled(event.detail.enabled);
        });

        // Listen for authentication changes
        window.addEventListener('userAuthenticated', () => {
            this.loadUserPreferences();
        });

        // Listen for user logout
        window.addEventListener('userLoggedOut', () => {
            this.disableAlerts();
        });
    }

    loadUserPreferences() {
        if (window.Auth && window.Auth.isAuthenticated()) {
            const user = window.Auth.getCurrentUser();
            if (user && user.preferences) {
                this.isEnabled = user.preferences.alertsEnabled || false;
                this.soundEnabled = user.preferences.soundEnabled !== false;
                this.userLocation = user.preferences.location || null;
                
                // Update alert thresholds if user has custom settings
                if (user.preferences.alertThresholds) {
                    this.alertThresholds = {
                        ...this.alertThresholds,
                        ...user.preferences.alertThresholds
                    };
                }
            }
        }
    }

    setEnabled(enabled) {
        this.isEnabled = enabled;
        
        if (enabled && !this.userLocation) {
            // Request user location if alerts are enabled but no location is set
            this.requestUserLocation();
        }

        // Update UI
        this.updateAlertButtonUI();
        
        // Save preference
        if (window.Auth && window.Auth.isAuthenticated()) {
            window.Auth.updateUserPreferences({ alertsEnabled: enabled });
        }
    }

    enableAlerts() {
        this.setEnabled(true);
    }

    disableAlerts() {
        this.setEnabled(false);
        this.clearActiveAlerts();
    }

    updateUserLocation(location) {
        this.userLocation = location;
        
        // Save location preference
        if (window.Auth && window.Auth.isAuthenticated()) {
            window.Auth.updateUserPreferences({ location: location });
        }
    }

    async requestUserLocation() {
        try {
            Utils.showNotification('Getting your location for alerts...', 'info', 2000);

            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000 // 5 minutes
                });
            });

            const location = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy,
                timestamp: Date.now()
            };

            this.updateUserLocation(location);
            Utils.showNotification('Location updated for alerts', 'success');

        } catch (error) {
            console.error('Failed to get user location for alerts:', error);
            Utils.showNotification('Unable to get location for alerts', 'error');
            this.setEnabled(false);
        }
    }

    checkSatelliteProximity(satelliteId, satelliteData) {
        if (!this.isEnabled || !this.userLocation || !satelliteData) {
            return;
        }

        const distance = Utils.calculateDistance(
            this.userLocation.latitude,
            this.userLocation.longitude,
            satelliteData.latitude,
            satelliteData.longitude
        );

        // Check if satellite is within alert threshold
        if (distance <= this.alertThresholds.proximity) {
            this.triggerProximityAlert(satelliteId, satelliteData, distance);
        }

        // Check for overhead passes
        this.checkOverheadPass(satelliteId, satelliteData, distance);
    }

    triggerProximityAlert(satelliteId, satelliteData, distance) {
        const alertId = `proximity_${satelliteId}_${Date.now()}`;
        
        // Check if we already have a recent alert for this satellite
        const recentAlert = this.alertHistory.find(alert => 
            alert.satelliteId === satelliteId && 
            alert.type === 'proximity' &&
            (Date.now() - alert.timestamp) < 300000 // 5 minutes
        );

        if (recentAlert) {
            return; // Don't spam alerts
        }

        const alert = {
            id: alertId,
            type: 'proximity',
            satelliteId: satelliteId,
            title: `${satelliteId} Nearby`,
            message: `${satelliteId} is ${Utils.formatDistance(distance)} away from your location`,
            timestamp: Date.now(),
            data: {
                distance: distance,
                satelliteData: satelliteData,
                userLocation: this.userLocation
            }
        };

        this.showAlert(alert);
        this.addToHistory(alert);
    }

    checkOverheadPass(satelliteId, satelliteData, distance) {
        // Simple overhead pass detection
        // In a real implementation, this would use orbital mechanics calculations
        
        const isOverhead = distance < 500; // Within 500km radius
        const elevation = this.calculateApproximateElevation(distance, satelliteData.altitude);
        
        if (isOverhead && elevation > this.alertThresholds.elevation) {
            this.triggerOverheadAlert(satelliteId, satelliteData, elevation);
        }
    }

    calculateApproximateElevation(distance, altitude) {
        // Simplified elevation calculation
        // Real implementation would use proper orbital mechanics
        const earthRadius = 6371;
        const satelliteDistance = Math.sqrt(distance * distance + altitude * altitude);
        const angle = Math.asin(altitude / satelliteDistance);
        return angle * 180 / Math.PI;
    }

    triggerOverheadAlert(satelliteId, satelliteData, elevation) {
        const alertId = `overhead_${satelliteId}_${Date.now()}`;
        
        // Check for recent overhead alerts
        const recentAlert = this.alertHistory.find(alert => 
            alert.satelliteId === satelliteId && 
            alert.type === 'overhead' &&
            (Date.now() - alert.timestamp) < 600000 // 10 minutes
        );

        if (recentAlert) {
            return;
        }

        const alert = {
            id: alertId,
            type: 'overhead',
            satelliteId: satelliteId,
            title: `${satelliteId} Overhead Pass`,
            message: `${satelliteId} is passing overhead at ${elevation.toFixed(1)}° elevation`,
            timestamp: Date.now(),
            data: {
                elevation: elevation,
                satelliteData: satelliteData,
                userLocation: this.userLocation
            }
        };

        this.showAlert(alert);
        this.addToHistory(alert);
    }

    showAlert(alert) {
        // Add to active alerts
        this.activeAlerts.set(alert.id, alert);

        // Show modal alert
        this.showAlertModal(alert);

        // Show notification
        Utils.showNotification(alert.message, 'info', 5000);

        // Play sound if enabled
        if (this.soundEnabled) {
            this.playAlertSound();
        }

        // Auto-remove after 30 seconds
        setTimeout(() => {
            this.activeAlerts.delete(alert.id);
        }, 30000);
    }

    showAlertModal(alert) {
        const modal = document.getElementById('alertModal');
        const alertContent = document.getElementById('alertContent');
        
        if (!modal || !alertContent) {
            console.warn('Alert modal elements not found');
            return;
        }

        // Populate alert content
        alertContent.innerHTML = this.generateAlertContent(alert);

        // Show modal
        modal.classList.add('show');
        modal.style.display = 'flex';

        // Auto-close after 15 seconds
        setTimeout(() => {
            this.closeAlertModal();
        }, 15000);
    }

    generateAlertContent(alert) {
        const { satelliteId, data } = alert;
        const { satelliteData, userLocation, distance, elevation } = data;

        return `
            <div class="alert-icon">
                <i class="fas fa-satellite"></i>
            </div>
            <div class="alert-message">
                ${alert.message}
            </div>
            <div class="alert-details">
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Satellite:</span>
                    <span class="alert-detail-value">${satelliteId}</span>
                </div>
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Position:</span>
                    <span class="alert-detail-value">
                        ${Utils.formatCoordinate(satelliteData.latitude, 'lat')}, 
                        ${Utils.formatCoordinate(satelliteData.longitude, 'lon')}
                    </span>
                </div>
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Altitude:</span>
                    <span class="alert-detail-value">${satelliteData.altitude} km</span>
                </div>
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Speed:</span>
                    <span class="alert-detail-value">${Utils.formatSpeed(satelliteData.velocity)}</span>
                </div>
                ${distance ? `
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Distance:</span>
                    <span class="alert-detail-value">${Utils.formatDistance(distance)}</span>
                </div>
                ` : ''}
                ${elevation ? `
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Elevation:</span>
                    <span class="alert-detail-value">${elevation.toFixed(1)}°</span>
                </div>
                ` : ''}
                <div class="alert-detail-item">
                    <span class="alert-detail-label">Time:</span>
                    <span class="alert-detail-value">${new Date().toLocaleTimeString()}</span>
                </div>
            </div>
            <div class="alert-actions">
                <button onclick="window.AlertSystem.focusOnSatellite('${satelliteId}')" class="primary-btn">
                    <i class="fas fa-crosshairs"></i> View on Map
                </button>
                <button onclick="window.AlertSystem.addToWatchlist('${satelliteId}')" class="secondary-btn">
                    <i class="fas fa-eye"></i> Add to Watchlist
                </button>
            </div>
        `;
    }

    closeAlertModal() {
        const modal = document.getElementById('alertModal');
        if (modal) {
            modal.classList.remove('show');
            modal.style.display = 'none';
        }
    }

    playAlertSound() {
        try {
            // Create a pleasant notification tone
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            oscillator.frequency.setValueAtTime(700, audioContext.currentTime + 0.2);

            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.05);
            gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.3);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);

        } catch (error) {
            console.warn('Could not play alert sound:', error);
            // Fallback to simple audio
            Utils.playNotificationSound();
        }
    }

    addToHistory(alert) {
        this.alertHistory.unshift(alert);
        
        // Limit history size
        if (this.alertHistory.length > 100) {
            this.alertHistory = this.alertHistory.slice(0, 100);
        }

        // Save to localStorage
        Utils.saveToStorage('alertHistory', this.alertHistory.slice(0, 20));
    }

    clearActiveAlerts() {
        this.activeAlerts.clear();
        this.closeAlertModal();
    }

    updateAlertButtonUI() {
        const btn = document.getElementById('enableAlerts');
        if (btn) {
            const icon = this.isEnabled ? 'bell-slash' : 'bell';
            const text = this.isEnabled ? 'Disable Alerts' : 'Enable Alerts';
            btn.innerHTML = `<i class="fas fa-${icon}"></i> ${text}`;
            
            if (this.isEnabled) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        }
    }

    // Public methods for external use
    focusOnSatellite(satelliteId) {
        if (window.MapManager) {
            window.MapManager.focusOnSatellite(satelliteId);
        }
        this.closeAlertModal();
    }

    addToWatchlist(satelliteId) {
        if (window.WatchlistManager) {
            window.WatchlistManager.addSatellite(satelliteId);
            Utils.showNotification(`${satelliteId} added to watchlist`, 'success');
        }
        this.closeAlertModal();
    }

    getAlertHistory() {
        return [...this.alertHistory];
    }

    getActiveAlerts() {
        return Array.from(this.activeAlerts.values());
    }

    setAlertThresholds(thresholds) {
        this.alertThresholds = {
            ...this.alertThresholds,
            ...thresholds
        };

        // Save to user preferences
        if (window.Auth && window.Auth.isAuthenticated()) {
            window.Auth.updateUserPreferences({ alertThresholds: this.alertThresholds });
        }
    }

    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
        
        // Save to user preferences
        if (window.Auth && window.Auth.isAuthenticated()) {
            window.Auth.updateUserPreferences({ soundEnabled: enabled });
        }
    }

    // Test method for development
    testAlert() {
        if (!this.userLocation) {
            Utils.showNotification('Set your location first to test alerts', 'warning');
            return;
        }

        const testAlert = {
            id: 'test_alert',
            type: 'test',
            satelliteId: 'ISS',
            title: 'Test Alert',
            message: 'This is a test satellite alert',
            timestamp: Date.now(),
            data: {
                distance: 500,
                elevation: 45,
                satelliteData: {
                    latitude: this.userLocation.latitude + 0.1,
                    longitude: this.userLocation.longitude + 0.1,
                    altitude: 408,
                    velocity: 27600
                },
                userLocation: this.userLocation
            }
        };

        this.showAlert(testAlert);
    }
}

// Global function for closing alert modal (called from HTML)
function closeAlertModal() {
    if (window.AlertSystem) {
        window.AlertSystem.closeAlertModal();
    }
}

// Initialize alert system
document.addEventListener('DOMContentLoaded', () => {
    window.AlertSystem = new AlertSystem();
});
