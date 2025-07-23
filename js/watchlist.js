// Satellite watchlist management system

class WatchlistManager {
    constructor() {
        this.watchlist = new Map();
        this.timelapseData = new Map();
        this.isPlayingTimelapse = false;
        this.timelapseSpeed = 1;
        this.timelapseInterval = null;
        this.currentTimelapseIndex = 0;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadWatchlist();
        this.setupTimelapseControls();
    }

    setupEventListeners() {
        // Listen for satellite position updates
        window.addEventListener('satellitePositionUpdate', (event) => {
            this.updateWatchlistItem(event.detail.satellite, event.detail.data);
        });

        // Listen for authentication changes
        window.addEventListener('userAuthenticated', () => {
            this.loadWatchlist();
        });

        window.addEventListener('userLoggedOut', () => {
            this.clearWatchlist();
        });

        // Add satellite button
        const addBtn = document.getElementById('addToWatchlist');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showAddSatelliteModal());
        }
    }

    setupTimelapseControls() {
        const playBtn = document.getElementById('playTimelapse');
        const pauseBtn = document.getElementById('pauseTimelapse');
        const resetBtn = document.getElementById('resetTimelapse');
        const speedSlider = document.getElementById('playbackSpeed');
        const speedDisplay = document.getElementById('speedDisplay');

        if (playBtn) {
            playBtn.addEventListener('click', () => this.playTimelapse());
        }

        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => this.pauseTimelapse());
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetTimelapse());
        }

        if (speedSlider) {
            speedSlider.addEventListener('input', (e) => {
                this.timelapseSpeed = parseFloat(e.target.value);
                if (speedDisplay) {
                    speedDisplay.textContent = `${this.timelapseSpeed}x`;
                }
                
                // Restart timelapse with new speed if playing
                if (this.isPlayingTimelapse) {
                    this.pauseTimelapse();
                    this.playTimelapse();
                }
            });
        }
    }

    async loadWatchlistFromBackend() {
        try {
            if (!window.Auth || !window.Auth.isAuthenticated()) {
                return this.loadWatchlistLocal();
            }

            const response = await fetch('/api/watchlist', {
                method: 'GET',
                credentials: 'same-origin'
            });

            if (response.ok) {
                const data = await response.json();
                this.watchlist.clear();
                
                data.watchlist.forEach(item => {
                    this.watchlist.set(item.satellite_id, {
                        id: item.satellite_id,
                        name: item.satellite_name,
                        addedAt: new Date(item.added_at),
                        settings: item.settings,
                        backendId: item.id
                    });
                });

                this.renderWatchlist();
            } else {
                throw new Error('Failed to load watchlist from server');
            }
            
        } catch (error) {
            console.error('Error loading watchlist from backend:', error);
            // Fallback to local storage
            this.loadWatchlistLocal();
        }
    }

    loadWatchlistLocal() {
        try {
            const savedWatchlist = Utils.loadFromStorage('watchlist', []);
            this.watchlist.clear();
            savedWatchlist.forEach(item => {
                this.watchlist.set(item.id, item);
            });

            this.renderWatchlist();
            
        } catch (error) {
            console.error('Error loading local watchlist:', error);
            Utils.showNotification('Failed to load watchlist', 'error');
        }
    }

    // Legacy method for compatibility
    loadWatchlist() {
        if (window.Auth && window.Auth.isAuthenticated()) {
            this.loadWatchlistFromBackend();
        } else {
            this.loadWatchlistLocal();
        }
    }

    saveWatchlistLocal() {
        try {
            const watchlistArray = Array.from(this.watchlist.values());
            Utils.saveToStorage('watchlist', watchlistArray);
        } catch (error) {
            console.error('Error saving local watchlist:', error);
        }
    }

    async addSatellite(satelliteId, customData = null) {
        if (this.watchlist.has(satelliteId)) {
            Utils.showNotification(`${satelliteId} is already in your watchlist`, 'warning');
            return false;
        }

        try {
            // If user is authenticated, save to backend
            if (window.Auth && window.Auth.isAuthenticated()) {
                const response = await fetch('/api/watchlist', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                        satellite_id: satelliteId,
                        satellite_name: satelliteId
                    })
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || 'Failed to add to watchlist');
                }

                const result = await response.json();
                
                // Add to local watchlist
                const watchlistItem = {
                    id: satelliteId,
                    name: satelliteId,
                    addedAt: Date.now(),
                    lastUpdate: Date.now(),
                    isVisible: false,
                    data: customData || this.getDefaultSatelliteData(satelliteId),
                    settings: {
                        alerts: true,
                        tracking: true,
                        showOrbit: true
                    },
                    backendId: result.id
                };

                this.watchlist.set(satelliteId, watchlistItem);
                
            } else {
                // Save locally for non-authenticated users
                const watchlistItem = {
                    id: satelliteId,
                    name: satelliteId,
                    addedAt: Date.now(),
                    lastUpdate: Date.now(),
                    isVisible: false,
                    data: customData || this.getDefaultSatelliteData(satelliteId),
                    settings: {
                        alerts: true,
                        tracking: true,
                        showOrbit: true
                    }
                };

                this.watchlist.set(satelliteId, watchlistItem);
                this.saveWatchlistLocal();
            }

            this.renderWatchlist();
            Utils.showNotification(`${satelliteId} added to watchlist`, 'success');
            return true;

        } catch (error) {
            console.error('Error adding satellite to watchlist:', error);
            Utils.showNotification(error.message, 'error');
            return false;
        }
    }

    async removeSatellite(satelliteId) {
        const item = this.watchlist.get(satelliteId);
        if (!item) {
            return false;
        }

        try {
            // If user is authenticated and item has backend ID, remove from backend
            if (window.Auth && window.Auth.isAuthenticated() && item.backendId) {
                const response = await fetch(`/api/watchlist/${item.backendId}`, {
                    method: 'DELETE',
                    credentials: 'same-origin'
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || 'Failed to remove from watchlist');
                }
            } else if (!window.Auth || !window.Auth.isAuthenticated()) {
                // Update local storage for non-authenticated users
                this.saveWatchlistLocal();
            }

            this.watchlist.delete(satelliteId);
            this.timelapseData.delete(satelliteId);
            this.renderWatchlist();

            Utils.showNotification(`${satelliteId} removed from watchlist`, 'info');
            return true;

        } catch (error) {
            console.error('Error removing satellite from watchlist:', error);
            Utils.showNotification(error.message, 'error');
            return false;
        }
    }

    updateWatchlistItem(satelliteId, newData) {
        const item = this.watchlist.get(satelliteId);
        if (!item) return;

        // Update data
        item.data = newData;
        item.lastUpdate = newData.timestamp || Date.now();
        item.isVisible = this.calculateVisibility(newData);

        // Store timelapse data
        this.storeTimelapseData(satelliteId, newData);

        // Update UI
        this.updateWatchlistItemUI(satelliteId, item);
    }

    storeTimelapseData(satelliteId, data) {
        if (!this.timelapseData.has(satelliteId)) {
            this.timelapseData.set(satelliteId, []);
        }

        const timelapseArray = this.timelapseData.get(satelliteId);
        timelapseArray.push({
            ...data,
            timestamp: data.timestamp || Math.floor(Date.now() / 1000)
        });

        // Limit timelapse data to last 100 points
        if (timelapseArray.length > 100) {
            timelapseArray.shift();
        }
    }

    calculateVisibility(satelliteData) {
        if (!satelliteData) return false;

        // Simple visibility calculation
        // In reality, this would consider sun angle, satellite illumination, etc.
        const now = new Date();
        const hour = now.getHours();
        
        // Satellites are typically visible during twilight hours
        return (hour >= 5 && hour <= 7) || (hour >= 18 && hour <= 22);
    }

    getDefaultSatelliteData(satelliteId) {
        // Return default/placeholder data for unknown satellites
        return {
            latitude: 0,
            longitude: 0,
            altitude: 400,
            velocity: 27000,
            timestamp: Math.floor(Date.now() / 1000)
        };
    }

    renderWatchlist() {
        const container = document.getElementById('watchlistGrid');
        if (!container) return;

        if (this.watchlist.size === 0) {
            container.innerHTML = `
                <div class="empty-watchlist">
                    <i class="fas fa-eye-slash"></i>
                    <h3>No Satellites in Watchlist</h3>
                    <p>Add satellites to track their movements and receive alerts</p>
                    <button class="primary-btn" onclick="window.WatchlistManager.showAddSatelliteModal()">
                        <i class="fas fa-plus"></i> Add Satellite
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        this.watchlist.forEach((item, id) => {
            const itemElement = this.createWatchlistItemElement(item);
            container.appendChild(itemElement);
        });
    }

    createWatchlistItemElement(item) {
        const element = document.createElement('div');
        element.className = 'watchlist-item';
        element.id = `watchlist-${item.id}`;
        
        element.innerHTML = `
            <div class="watchlist-header">
                <span class="satellite-name">${item.name}</span>
                <span class="satellite-status ${item.isVisible ? 'visible' : 'not-visible'}">
                    ${item.isVisible ? 'VISIBLE' : 'NOT VISIBLE'}
                </span>
            </div>
            <div class="satellite-info">
                <div class="info-item">
                    <span class="info-label">Position</span>
                    <span class="info-value">
                        ${Utils.formatCoordinate(item.data.latitude, 'lat')}<br>
                        ${Utils.formatCoordinate(item.data.longitude, 'lon')}
                    </span>
                </div>
                <div class="info-item">
                    <span class="info-label">Altitude</span>
                    <span class="info-value">${item.data.altitude} km</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Speed</span>
                    <span class="info-value">${Utils.formatSpeed(item.data.velocity)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Last Update</span>
                    <span class="info-value" data-timestamp="${item.lastUpdate}">
                        ${Utils.getRelativeTime(item.lastUpdate)}
                    </span>
                </div>
            </div>
            <div class="watchlist-actions">
                <button class="action-btn" onclick="window.WatchlistManager.focusOnSatellite('${item.id}')" title="Focus on Map">
                    <i class="fas fa-crosshairs"></i>
                </button>
                <button class="action-btn" onclick="window.WatchlistManager.showTimelapseForSatellite('${item.id}')" title="View Timelapse">
                    <i class="fas fa-history"></i>
                </button>
                <button class="action-btn" onclick="window.WatchlistManager.toggleSatelliteSettings('${item.id}')" title="Settings">
                    <i class="fas fa-cog"></i>
                </button>
                <button class="action-btn danger" onclick="window.WatchlistManager.removeSatellite('${item.id}')" title="Remove">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        return element;
    }

    updateWatchlistItemUI(satelliteId, item) {
        const element = document.getElementById(`watchlist-${satelliteId}`);
        if (!element) return;

        // Update status
        const statusElement = element.querySelector('.satellite-status');
        if (statusElement) {
            statusElement.className = `satellite-status ${item.isVisible ? 'visible' : 'not-visible'}`;
            statusElement.textContent = item.isVisible ? 'VISIBLE' : 'NOT VISIBLE';
        }

        // Update position
        const infoValues = element.querySelectorAll('.info-value');
        if (infoValues.length >= 4) {
            infoValues[0].innerHTML = `
                ${Utils.formatCoordinate(item.data.latitude, 'lat')}<br>
                ${Utils.formatCoordinate(item.data.longitude, 'lon')}
            `;
            infoValues[1].textContent = `${item.data.altitude} km`;
            infoValues[2].textContent = Utils.formatSpeed(item.data.velocity);
            infoValues[3].textContent = Utils.getRelativeTime(item.lastUpdate);
            infoValues[3].setAttribute('data-timestamp', item.lastUpdate);
        }

        // Add update animation
        element.classList.add('updated');
        setTimeout(() => {
            element.classList.remove('updated');
        }, 1000);
    }

    showAddSatelliteModal() {
        // For now, just add ISS if not already in watchlist
        if (!this.watchlist.has('ISS')) {
            this.addSatellite('ISS');
        } else {
            Utils.showNotification('ISS is already in your watchlist', 'info');
        }

        // In a full implementation, this would show a modal with satellite selection
        Utils.showNotification('More satellites will be available in future updates', 'info');
    }

    focusOnSatellite(satelliteId) {
        if (window.MapManager) {
            window.MapManager.focusOnSatellite(satelliteId);
        }
    }

    showTimelapseForSatellite(satelliteId) {
        const timelapseData = this.timelapseData.get(satelliteId);
        if (!timelapseData || timelapseData.length < 2) {
            Utils.showNotification('Not enough data for timelapse. Wait for more position updates.', 'warning');
            return;
        }

        // Switch to dashboard to show map
        if (window.App) {
            window.App.navigateToSection('dashboard');
        }

        // Start timelapse for this satellite
        this.currentTimelapseData = timelapseData;
        this.currentTimelapseIndex = 0;
        this.playTimelapse();

        Utils.showNotification(`Starting timelapse for ${satelliteId}`, 'success');
    }

    toggleSatelliteSettings(satelliteId) {
        // Placeholder for satellite-specific settings
        Utils.showNotification('Satellite settings coming soon', 'info');
    }

    // Timelapse functionality
    playTimelapse() {
        if (!this.currentTimelapseData || this.currentTimelapseData.length < 2) {
            Utils.showNotification('No timelapse data available', 'warning');
            return;
        }

        this.isPlayingTimelapse = true;
        this.updateTimelapseUI();

        // Add timelapse class to map for visual indication
        if (window.MapManager && window.MapManager.getMap()) {
            const mapContainer = document.getElementById('map');
            if (mapContainer) {
                mapContainer.classList.add('timelapse-active');
            }
        }

        const intervalTime = 1000 / this.timelapseSpeed;
        this.timelapseInterval = setInterval(() => {
            this.playNextTimelapseFrame();
        }, intervalTime);
    }

    pauseTimelapse() {
        this.isPlayingTimelapse = false;
        if (this.timelapseInterval) {
            clearInterval(this.timelapseInterval);
            this.timelapseInterval = null;
        }
        this.updateTimelapseUI();

        // Remove timelapse class
        const mapContainer = document.getElementById('map');
        if (mapContainer) {
            mapContainer.classList.remove('timelapse-active');
        }
    }

    resetTimelapse() {
        this.pauseTimelapse();
        this.currentTimelapseIndex = 0;
        
        // Reset map view if needed
        if (this.currentTimelapseData && this.currentTimelapseData.length > 0) {
            const firstFrame = this.currentTimelapseData[0];
            this.displayTimelapseFrame(firstFrame);
        }
    }

    playNextTimelapseFrame() {
        if (!this.currentTimelapseData || this.currentTimelapseIndex >= this.currentTimelapseData.length) {
            // End of timelapse
            this.pauseTimelapse();
            Utils.showNotification('Timelapse completed', 'info');
            return;
        }

        const frame = this.currentTimelapseData[this.currentTimelapseIndex];
        this.displayTimelapseFrame(frame);
        this.currentTimelapseIndex++;
    }

    displayTimelapseFrame(frameData) {
        // Update map with timelapse frame
        window.dispatchEvent(new CustomEvent('satellitePositionUpdate', {
            detail: {
                satellite: 'ISS', // Assuming ISS for now
                data: frameData
            }
        }));
    }

    updateTimelapseUI() {
        const playBtn = document.getElementById('playTimelapse');
        const pauseBtn = document.getElementById('pauseTimelapse');

        if (playBtn && pauseBtn) {
            if (this.isPlayingTimelapse) {
                playBtn.style.display = 'none';
                pauseBtn.style.display = 'inline-flex';
            } else {
                playBtn.style.display = 'inline-flex';
                pauseBtn.style.display = 'none';
            }
        }
    }

    // Public methods
    refreshWatchlist() {
        this.renderWatchlist();
    }

    clearWatchlist() {
        this.watchlist.clear();
        this.timelapseData.clear();
        this.renderWatchlist();
    }

    getWatchlist() {
        return Array.from(this.watchlist.values());
    }

    isInWatchlist(satelliteId) {
        return this.watchlist.has(satelliteId);
    }

    getWatchlistItem(satelliteId) {
        return this.watchlist.get(satelliteId);
    }

    // Export watchlist data
    exportWatchlist() {
        const data = {
            watchlist: Array.from(this.watchlist.values()),
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `satellite-watchlist-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        Utils.showNotification('Watchlist exported successfully', 'success');
    }

    // Cleanup
    destroy() {
        this.pauseTimelapse();
        this.watchlist.clear();
        this.timelapseData.clear();
    }
}

// Initialize watchlist manager
document.addEventListener('DOMContentLoaded', () => {
    window.WatchlistManager = new WatchlistManager();
});
