// Map management and satellite visualization

class MapManager {
    constructor() {
        this.map = null;
        this.satelliteMarkers = new Map();
        this.orbitPaths = new Map();
        this.userLocationMarker = null;
        this.debrisLayers = new Map();
        this.autoCenter = false;
        this.showOrbits = true;
        this.showDebris = false;
        this.init();
    }

    init() {
        this.initializeMap();
        this.setupEventListeners();
        this.setupControlHandlers();
    }

    initializeMap() {
        try {
            // Initialize Leaflet map
            this.map = L.map('map', {
                center: [20, 0],
                zoom: 2,
                preferCanvas: true,
                worldCopyJump: true
            });

            // Add dark theme tile layer
            L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
                subdomains: 'abcd',
                maxZoom: 19
            }).addTo(this.map);

            // Custom map styling for space theme
            this.applySpaceTheme();
            
            Utils.showNotification('Map initialized successfully', 'success', 2000);

        } catch (error) {
            console.error('Map initialization failed:', error);
            Utils.showNotification('Failed to initialize map', 'error');
        }
    }

    applySpaceTheme() {
        // Add custom CSS for space-themed map
        const mapElement = document.getElementById('map');
        if (mapElement) {
            mapElement.style.filter = 'hue-rotate(200deg) brightness(0.8) contrast(1.2)';
            mapElement.style.borderRadius = 'var(--radius-md)';
        }
    }

    setupEventListeners() {
        // Listen for satellite position updates
        window.addEventListener('satellitePositionUpdate', (event) => {
            this.updateSatelliteMarker(event.detail.satellite, event.detail.data);
        });

        // Listen for user location updates
        window.addEventListener('userLocationUpdate', (event) => {
            this.updateUserLocation(event.detail);
        });

        // Listen for user location loaded from preferences
        window.addEventListener('userLocationLoaded', (event) => {
            this.updateUserLocation(event.detail);
        });

        // Listen for debris zone updates
        window.addEventListener('debrisZoneUpdate', (event) => {
            this.updateDebrisZones(event.detail);
        });

        // Window resize handler
        window.addEventListener('resize', Utils.debounce(() => {
            if (this.map) {
                this.map.invalidateSize();
            }
        }, 250));
    }

    setupControlHandlers() {
        const toggleOrbitsBtn = document.getElementById('toggleOrbits');
        const toggleDebrisBtn = document.getElementById('toggleDebris');
        const autoCenterBtn = document.getElementById('autoCenter');

        if (toggleOrbitsBtn) {
            toggleOrbitsBtn.addEventListener('click', () => this.toggleOrbits());
        }

        if (toggleDebrisBtn) {
            toggleDebrisBtn.addEventListener('click', () => this.toggleDebris());
        }

        if (autoCenterBtn) {
            autoCenterBtn.addEventListener('click', () => this.toggleAutoCenter());
        }
    }

    updateSatelliteMarker(satelliteId, data) {
        if (!this.map || !data || !Utils.isValidCoordinate(data.latitude, data.longitude)) {
            return;
        }

        const position = [data.latitude, data.longitude];

        // Create or update satellite marker
        if (this.satelliteMarkers.has(satelliteId)) {
            // Update existing marker
            const marker = this.satelliteMarkers.get(satelliteId);
            const oldPosition = marker.getLatLng();
            
            // Animate marker movement
            this.animateMarkerMovement(marker, oldPosition, position);
            
            // Update orbit path
            if (this.showOrbits) {
                this.updateOrbitPath(satelliteId, oldPosition, position);
            }
        } else {
            // Create new marker
            const marker = this.createSatelliteMarker(satelliteId, position, data);
            this.satelliteMarkers.set(satelliteId, marker);
            marker.addTo(this.map);
        }

        // Auto-center on ISS if enabled
        if (this.autoCenter && satelliteId === 'ISS') {
            this.map.setView(position, this.map.getZoom(), {
                animate: true,
                duration: 1
            });
        }

        // Update marker popup content
        this.updateMarkerPopup(satelliteId, data);
    }

    createSatelliteMarker(satelliteId, position, data) {
        // Create custom satellite icon
        const satelliteIcon = L.divIcon({
            className: 'satellite-marker',
            html: `
                <div class="satellite-icon ${satelliteId.toLowerCase()}">
                    <i class="fas fa-satellite"></i>
                    <div class="satellite-name">${satelliteId}</div>
                </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });

        // Create marker with popup
        const marker = L.marker(position, { 
            icon: satelliteIcon,
            zIndexOffset: 1000 
        });

        // Add custom styling
        const markerElement = marker.getElement();
        if (markerElement) {
            markerElement.style.cssText = `
                filter: drop-shadow(0 0 10px var(--cosmic-cyan));
                animation: pulse 2s ease-in-out infinite;
            `;
        }

        return marker;
    }

    updateMarkerPopup(satelliteId, data) {
        const marker = this.satelliteMarkers.get(satelliteId);
        if (!marker) return;

        const popupContent = `
            <div class="satellite-popup">
                <h3><i class="fas fa-satellite"></i> ${satelliteId}</h3>
                <div class="popup-content">
                    <div class="info-row">
                        <span class="label">Position:</span>
                        <span class="value">
                            ${Utils.formatCoordinate(data.latitude, 'lat')}, 
                            ${Utils.formatCoordinate(data.longitude, 'lon')}
                        </span>
                    </div>
                    <div class="info-row">
                        <span class="label">Altitude:</span>
                        <span class="value">${data.altitude} km</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Speed:</span>
                        <span class="value">${Utils.formatSpeed(data.velocity)}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Last Update:</span>
                        <span class="value">${Utils.getRelativeTime(data.timestamp)}</span>
                    </div>
                </div>
                <div class="popup-actions">
                    <button onclick="window.MapManager.focusOnSatellite('${satelliteId}')" class="popup-btn">
                        <i class="fas fa-crosshairs"></i> Focus
                    </button>
                    <button onclick="window.MapManager.addToWatchlist('${satelliteId}')" class="popup-btn">
                        <i class="fas fa-eye"></i> Watch
                    </button>
                </div>
            </div>
        `;

        marker.bindPopup(popupContent, {
            className: 'satellite-popup-container',
            maxWidth: 300
        });
    }

    animateMarkerMovement(marker, oldPosition, newPosition) {
        if (!oldPosition || !newPosition) return;

        // Create animation trail effect
        this.createTrailEffect(oldPosition, newPosition);

        // Smooth marker transition
        marker.setLatLng(newPosition);
    }

    createTrailEffect(startPos, endPos) {
        if (!this.map) return;

        // Create a fading trail line
        const trail = L.polyline([startPos, endPos], {
            color: '#00d4ff',
            weight: 2,
            opacity: 0.8,
            className: 'satellite-trail'
        }).addTo(this.map);

        // Remove trail after animation
        setTimeout(() => {
            this.map.removeLayer(trail);
        }, 2000);
    }

    updateOrbitPath(satelliteId, oldPosition, newPosition) {
        if (!this.orbitPaths.has(satelliteId)) {
            // Create new orbit path
            const orbitPath = L.polyline([], {
                color: satelliteId === 'ISS' ? '#00d4ff' : '#00ff88',
                weight: 2,
                opacity: 0.6,
                dashArray: '5, 10',
                className: 'orbit-path'
            }).addTo(this.map);
            
            this.orbitPaths.set(satelliteId, orbitPath);
        }

        const orbitPath = this.orbitPaths.get(satelliteId);
        const currentPath = orbitPath.getLatLngs();

        // Add new position to path
        currentPath.push(newPosition);

        // Limit path length to prevent performance issues
        const maxPathLength = 50;
        if (currentPath.length > maxPathLength) {
            currentPath.shift();
        }

        orbitPath.setLatLngs(currentPath);
    }

    updateUserLocation(location) {
        if (!this.map || !Utils.isValidCoordinate(location.latitude, location.longitude)) {
            return;
        }

        const position = [location.latitude, location.longitude];

        if (this.userLocationMarker) {
            this.userLocationMarker.setLatLng(position);
        } else {
            // Create user location marker
            const userIcon = L.divIcon({
                className: 'user-location-marker',
                html: `
                    <div class="user-location-icon">
                        <i class="fas fa-user"></i>
                        <div class="location-pulse"></div>
                    </div>
                `,
                iconSize: [30, 30],
                iconAnchor: [15, 15]
            });

            this.userLocationMarker = L.marker(position, { 
                icon: userIcon,
                zIndexOffset: 500 
            }).addTo(this.map);

            this.userLocationMarker.bindPopup(`
                <div class="user-popup">
                    <h3><i class="fas fa-map-marker-alt"></i> Your Location</h3>
                    <p>${Utils.formatCoordinate(location.latitude, 'lat')}, ${Utils.formatCoordinate(location.longitude, 'lon')}</p>
                    ${location.accuracy ? `<p class="accuracy">Accuracy: ${Math.round(location.accuracy)}m</p>` : ''}
                </div>
            `);
        }

        // Add accuracy circle if available
        if (location.accuracy && location.accuracy < 10000) {
            if (this.accuracyCircle) {
                this.map.removeLayer(this.accuracyCircle);
            }
            
            this.accuracyCircle = L.circle(position, {
                radius: location.accuracy,
                color: '#00ff88',
                fillColor: '#00ff88',
                fillOpacity: 0.1,
                weight: 1
            }).addTo(this.map);
        }
    }

    updateDebrisZones(debrisData) {
        if (!this.map || !debrisData) return;

        // Clear existing debris layers
        this.debrisLayers.forEach(layer => this.map.removeLayer(layer));
        this.debrisLayers.clear();

        if (!this.showDebris) return;

        // Add new debris zones
        debrisData.forEach(zone => {
            const debrisLayer = this.createDebrisZone(zone);
            this.debrisLayers.set(zone.id, debrisLayer);
            debrisLayer.addTo(this.map);
        });
    }

    createDebrisZone(zone) {
        const riskColors = {
            low: '#00ff88',
            medium: '#ff6b35',
            high: '#ff3838'
        };

        const color = riskColors[zone.risk] || '#ff6b35';

        // Create debris zone circle
        const debrisCircle = L.circle([zone.latitude, zone.longitude], {
            radius: zone.radius * 1000, // Convert km to meters
            color: color,
            fillColor: color,
            fillOpacity: 0.2,
            weight: 2,
            opacity: 0.8,
            className: `debris-zone-${zone.risk}`
        });

        // Add popup with debris information
        debrisCircle.bindPopup(`
            <div class="debris-popup">
                <h3><i class="fas fa-exclamation-triangle"></i> ${zone.name}</h3>
                <div class="debris-info">
                    <div class="info-row">
                        <span class="label">Risk Level:</span>
                        <span class="value risk-${zone.risk}">${zone.risk.toUpperCase()}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Object Count:</span>
                        <span class="value">${zone.objectCount}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Radius:</span>
                        <span class="value">${zone.radius} km</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Last Updated:</span>
                        <span class="value">${Utils.getRelativeTime(zone.lastUpdate)}</span>
                    </div>
                </div>
            </div>
        `);

        return debrisCircle;
    }

    // Control methods
    toggleOrbits() {
        this.showOrbits = !this.showOrbits;
        const btn = document.getElementById('toggleOrbits');

        if (this.showOrbits) {
            btn.classList.add('active');
            // Show existing orbit paths
            this.orbitPaths.forEach(path => path.addTo(this.map));
        } else {
            btn.classList.remove('active');
            // Hide orbit paths
            this.orbitPaths.forEach(path => this.map.removeLayer(path));
        }

        Utils.showNotification(
            `Orbit paths ${this.showOrbits ? 'enabled' : 'disabled'}`,
            'info',
            2000
        );
    }

    toggleDebris() {
        this.showDebris = !this.showDebris;
        const btn = document.getElementById('toggleDebris');

        if (this.showDebris) {
            btn.classList.add('active');
            // Request debris data update
            window.dispatchEvent(new CustomEvent('requestDebrisUpdate'));
        } else {
            btn.classList.remove('active');
            // Hide debris zones
            this.debrisLayers.forEach(layer => this.map.removeLayer(layer));
        }

        Utils.showNotification(
            `Debris zones ${this.showDebris ? 'enabled' : 'disabled'}`,
            'info',
            2000
        );
    }

    toggleAutoCenter() {
        this.autoCenter = !this.autoCenter;
        const btn = document.getElementById('autoCenter');

        if (this.autoCenter) {
            btn.classList.add('active');
            // Center on ISS if available
            if (window.SatelliteTracker) {
                const issData = window.SatelliteTracker.getISSData();
                if (issData) {
                    this.map.setView([issData.latitude, issData.longitude], 4);
                }
            }
        } else {
            btn.classList.remove('active');
        }

        Utils.showNotification(
            `Auto-center ${this.autoCenter ? 'enabled' : 'disabled'}`,
            'info',
            2000
        );
    }

    // Public methods for external use
    focusOnSatellite(satelliteId) {
        const marker = this.satelliteMarkers.get(satelliteId);
        if (marker && this.map) {
            const position = marker.getLatLng();
            this.map.setView(position, 6, { animate: true });
            marker.openPopup();
        }
    }

    addToWatchlist(satelliteId) {
        if (window.WatchlistManager) {
            window.WatchlistManager.addSatellite(satelliteId);
        } else {
            Utils.showNotification('Watchlist feature unavailable', 'warning');
        }
    }

    setAutoCenter(enabled) {
        this.autoCenter = enabled;
        const btn = document.getElementById('autoCenter');
        if (btn) {
            if (enabled) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        }
    }

    getMap() {
        return this.map;
    }

    // Cleanup method
    destroy() {
        if (this.map) {
            this.map.remove();
            this.map = null;
        }
        this.satelliteMarkers.clear();
        this.orbitPaths.clear();
        this.debrisLayers.clear();
    }
}

// Initialize map manager
document.addEventListener('DOMContentLoaded', () => {
    window.MapManager = new MapManager();
});
