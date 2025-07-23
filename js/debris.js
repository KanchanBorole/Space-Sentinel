// Space debris monitoring and visualization system

class DebrisManager {
    constructor() {
        this.debrisZones = new Map();
        this.debrisStats = {
            totalObjects: 0,
            highRiskZones: 0,
            recentCollisions: 0
        };
        this.isMonitoring = false;
        this.updateInterval = null;
        this.riskLevels = {
            LOW: 'low',
            MEDIUM: 'medium',
            HIGH: 'high'
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadDebrisZones();
        this.startMonitoring();
    }

    setupEventListeners() {
        // Listen for section changes
        window.addEventListener('sectionChanged', (event) => {
            if (event.detail.section === 'debris') {
                this.refreshDebrisData();
            }
        });

        // Listen for debris toggle from map
        window.addEventListener('requestDebrisUpdate', () => {
            this.updateMapDebrisZones();
        });

        // Listen for authentication changes
        window.addEventListener('userAuthenticated', () => {
            this.loadUserPreferences();
        });
    }

    async loadDebrisZones() {
        try {
            const response = await fetch('/api/debris/zones', {
                method: 'GET',
                credentials: 'same-origin'
            });

            if (response.ok) {
                const data = await response.json();
                this.debrisZones.clear();
                
                data.zones.forEach(zone => {
                    this.debrisZones.set(zone.id, {
                        id: zone.id,
                        name: zone.name,
                        latitude: zone.latitude,
                        longitude: zone.longitude,
                        radius: zone.radius,
                        risk: zone.risk_level,
                        objectCount: zone.object_count,
                        lastUpdate: Math.floor(new Date(zone.last_updated).getTime() / 1000),
                        description: zone.description
                    });
                });

                this.updateDebrisStats();
                this.renderDebrisZones();
                this.updateMapDebrisZones();
                
            } else {
                console.warn('Failed to load debris zones from API, using fallback data');
                this.generateDebrisData();
            }
            
        } catch (error) {
            console.error('Error loading debris zones:', error);
            this.generateDebrisData();
        }
    }

    loadUserPreferences() {
        if (window.Auth && window.Auth.isAuthenticated()) {
            const user = window.Auth.getCurrentUser();
            if (user && user.preferences) {
                this.isMonitoring = user.preferences.debris_alerts_enabled !== false;
            }
        }
    }

    startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        
        // Update debris data every 2 minutes
        this.updateInterval = setInterval(() => {
            this.updateDebrisData();
        }, 120000);
    }

    stopMonitoring() {
        this.isMonitoring = false;
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    generateDebrisData() {
        // Generate realistic debris zones based on known problem areas
        const knownDebrisZones = [
            {
                id: 'leo_debris_1',
                name: 'LEO High Density Zone',
                latitude: 45.0,
                longitude: -75.0,
                radius: 150,
                risk: this.riskLevels.HIGH,
                objectCount: 1200,
                lastUpdate: Math.floor(Date.now() / 1000) - 3600,
                description: 'High concentration of satellite fragments from collision events'
            },
            {
                id: 'geo_debris_1',
                name: 'GEO Graveyard Orbit',
                latitude: 0.0,
                longitude: 0.0,
                radius: 300,
                risk: this.riskLevels.MEDIUM,
                objectCount: 800,
                lastUpdate: Math.floor(Date.now() / 1000) - 1800,
                description: 'Decommissioned satellites in graveyard orbit'
            },
            {
                id: 'polar_debris_1',
                name: 'Polar Orbit Debris',
                latitude: 85.0,
                longitude: 120.0,
                radius: 100,
                risk: this.riskLevels.MEDIUM,
                objectCount: 450,
                lastUpdate: Math.floor(Date.now() / 1000) - 7200,
                description: 'Debris from polar-orbiting satellites'
            },
            {
                id: 'iss_proximity_1',
                name: 'ISS Vicinity Watch Zone',
                latitude: 25.0,
                longitude: -80.0,
                radius: 50,
                risk: this.riskLevels.LOW,
                objectCount: 120,
                lastUpdate: Math.floor(Date.now() / 1000) - 900,
                description: 'Monitored zone around ISS orbital path'
            },
            {
                id: 'chinese_debris_1',
                name: 'Fengyun-1C Debris Field',
                latitude: 55.0,
                longitude: 100.0,
                radius: 200,
                risk: this.riskLevels.HIGH,
                objectCount: 2500,
                lastUpdate: Math.floor(Date.now() / 1000) - 5400,
                description: 'Debris from 2007 anti-satellite test'
            },
            {
                id: 'collision_debris_1',
                name: 'Cosmos-Iridium Collision Site',
                latitude: 72.0,
                longitude: -99.0,
                radius: 180,
                risk: this.riskLevels.HIGH,
                objectCount: 1800,
                lastUpdate: Math.floor(Date.now() / 1000) - 2700,
                description: 'Debris from 2009 satellite collision'
            }
        ];

        // Clear existing zones
        this.debrisZones.clear();

        // Add known zones
        knownDebrisZones.forEach(zone => {
            this.debrisZones.set(zone.id, zone);
        });

        // Generate some random zones for demonstration
        for (let i = 0; i < 5; i++) {
            const randomZone = this.generateRandomDebrisZone();
            this.debrisZones.set(randomZone.id, randomZone);
        }

        this.updateDebrisStats();
        this.renderDebrisZones();
    }

    generateRandomDebrisZone() {
        const risks = [this.riskLevels.LOW, this.riskLevels.MEDIUM, this.riskLevels.HIGH];
        const risk = risks[Math.floor(Math.random() * risks.length)];
        
        return {
            id: `random_debris_${Utils.generateId()}`,
            name: `Debris Zone ${Math.floor(Math.random() * 1000)}`,
            latitude: (Math.random() - 0.5) * 180,
            longitude: (Math.random() - 0.5) * 360,
            radius: 50 + Math.random() * 200,
            risk: risk,
            objectCount: Math.floor(Math.random() * 500) + 50,
            lastUpdate: Math.floor(Date.now() / 1000) - Math.floor(Math.random() * 7200),
            description: 'Automatically detected debris concentration'
        };
    }

    updateDebrisData() {
        // Simulate real-time updates to debris zones
        this.debrisZones.forEach(zone => {
            // Small random changes to simulate real monitoring
            zone.objectCount += Math.floor((Math.random() - 0.5) * 20);
            if (zone.objectCount < 0) zone.objectCount = 0;
            
            // Update timestamps randomly
            if (Math.random() < 0.3) {
                zone.lastUpdate = Math.floor(Date.now() / 1000);
            }
            
            // Occasionally change risk levels
            if (Math.random() < 0.1) {
                const risks = [this.riskLevels.LOW, this.riskLevels.MEDIUM, this.riskLevels.HIGH];
                zone.risk = risks[Math.floor(Math.random() * risks.length)];
            }
        });

        this.updateDebrisStats();
        this.renderDebrisZones();
        this.updateMapDebrisZones();
    }

    updateDebrisStats() {
        let totalObjects = 0;
        let highRiskZones = 0;
        let recentCollisions = 0;
        const oneHourAgo = Math.floor(Date.now() / 1000) - 3600;

        this.debrisZones.forEach(zone => {
            totalObjects += zone.objectCount;
            
            if (zone.risk === this.riskLevels.HIGH) {
                highRiskZones++;
            }
            
            // Consider zones with recent updates as potential collision sites
            if (zone.lastUpdate > oneHourAgo && zone.objectCount > 1000) {
                recentCollisions++;
            }
        });

        this.debrisStats = {
            totalObjects,
            highRiskZones,
            recentCollisions
        };

        this.updateDebrisStatsUI();
    }

    updateDebrisStatsUI() {
        const elements = {
            totalDebris: document.getElementById('totalDebris'),
            highRiskZones: document.getElementById('highRiskZones'),
            recentCollisions: document.getElementById('recentCollisions')
        };

        Object.entries(elements).forEach(([key, element]) => {
            if (element) {
                const value = this.debrisStats[key === 'totalDebris' ? 'totalObjects' : key];
                Utils.animateValue(element, 0, value, 1000, (val) => Math.round(val).toLocaleString());
            }
        });
    }

    renderDebrisZones() {
        const container = document.getElementById('debrisZonesList');
        if (!container) return;

        // Sort zones by risk level and object count
        const sortedZones = Array.from(this.debrisZones.values()).sort((a, b) => {
            const riskOrder = { high: 3, medium: 2, low: 1 };
            const riskDiff = riskOrder[b.risk] - riskOrder[a.risk];
            if (riskDiff !== 0) return riskDiff;
            return b.objectCount - a.objectCount;
        });

        container.innerHTML = '';
        
        sortedZones.forEach(zone => {
            const zoneElement = this.createDebrisZoneElement(zone);
            container.appendChild(zoneElement);
        });
    }

    createDebrisZoneElement(zone) {
        const element = document.createElement('div');
        element.className = `debris-zone-item ${zone.risk}-risk`;
        element.id = `debris-zone-${zone.id}`;
        
        element.innerHTML = `
            <div class="debris-zone-header">
                <span class="zone-name">${zone.name}</span>
                <span class="risk-level ${zone.risk}">${zone.risk.toUpperCase()}</span>
            </div>
            <div class="zone-details">
                <div class="detail-row">
                    <span class="detail-label">Objects:</span>
                    <span class="detail-value">${zone.objectCount.toLocaleString()}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Position:</span>
                    <span class="detail-value">
                        ${Utils.formatCoordinate(zone.latitude, 'lat')}, 
                        ${Utils.formatCoordinate(zone.longitude, 'lon')}
                    </span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Radius:</span>
                    <span class="detail-value">${Math.round(zone.radius)} km</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Last Update:</span>
                    <span class="detail-value" data-timestamp="${zone.lastUpdate}">
                        ${Utils.getRelativeTime(zone.lastUpdate)}
                    </span>
                </div>
            </div>
            <div class="zone-description">
                <p>${zone.description}</p>
            </div>
            <div class="zone-actions">
                <button class="action-btn" onclick="window.DebrisManager.focusOnZone('${zone.id}')" title="View on Map">
                    <i class="fas fa-map-marker-alt"></i>
                </button>
                <button class="action-btn" onclick="window.DebrisManager.showZoneDetails('${zone.id}')" title="Details">
                    <i class="fas fa-info-circle"></i>
                </button>
                ${zone.risk === this.riskLevels.HIGH ? `
                <button class="action-btn warning" onclick="window.DebrisManager.reportZone('${zone.id}')" title="Report Issue">
                    <i class="fas fa-exclamation-triangle"></i>
                </button>
                ` : ''}
            </div>
        `;

        // Add click handler for zone selection
        element.addEventListener('click', (e) => {
            if (!e.target.closest('.zone-actions')) {
                this.selectDebrisZone(zone.id);
            }
        });

        return element;
    }

    selectDebrisZone(zoneId) {
        // Remove previous selections
        document.querySelectorAll('.debris-zone-item.selected').forEach(el => {
            el.classList.remove('selected');
        });

        // Select current zone
        const element = document.getElementById(`debris-zone-${zoneId}`);
        if (element) {
            element.classList.add('selected');
        }

        // Focus on map if available
        this.focusOnZone(zoneId);
    }

    focusOnZone(zoneId) {
        const zone = this.debrisZones.get(zoneId);
        if (!zone || !window.MapManager || !window.MapManager.getMap()) {
            return;
        }

        const map = window.MapManager.getMap();
        map.setView([zone.latitude, zone.longitude], 6, { animate: true });

        // Switch to dashboard to show map
        if (window.App && window.App.getCurrentSection() !== 'dashboard') {
            window.App.navigateToSection('dashboard');
        }

        Utils.showNotification(`Focusing on ${zone.name}`, 'info', 2000);
    }

    showZoneDetails(zoneId) {
        const zone = this.debrisZones.get(zoneId);
        if (!zone) return;

        const details = `
            <div class="zone-details-modal">
                <h3>${zone.name}</h3>
                <div class="details-grid">
                    <div class="detail-item">
                        <label>Risk Level:</label>
                        <span class="risk-${zone.risk}">${zone.risk.toUpperCase()}</span>
                    </div>
                    <div class="detail-item">
                        <label>Object Count:</label>
                        <span>${zone.objectCount.toLocaleString()}</span>
                    </div>
                    <div class="detail-item">
                        <label>Coverage Radius:</label>
                        <span>${Math.round(zone.radius)} km</span>
                    </div>
                    <div class="detail-item">
                        <label>Position:</label>
                        <span>${Utils.formatCoordinate(zone.latitude, 'lat')}, ${Utils.formatCoordinate(zone.longitude, 'lon')}</span>
                    </div>
                    <div class="detail-item">
                        <label>Last Update:</label>
                        <span>${Utils.formatTimestamp(zone.lastUpdate)}</span>
                    </div>
                </div>
                <div class="zone-description">
                    <h4>Description</h4>
                    <p>${zone.description}</p>
                </div>
                ${this.generateRiskAnalysis(zone)}
            </div>
        `;

        // For now, show as notification. In full implementation, would use a modal
        Utils.showNotification(`Details for ${zone.name}`, 'info', 8000);
        console.log('Zone Details:', zone);
    }

    generateRiskAnalysis(zone) {
        let analysis = '';
        
        if (zone.risk === this.riskLevels.HIGH) {
            analysis = `
                <div class="risk-analysis high-risk">
                    <h4><i class="fas fa-exclamation-triangle"></i> High Risk Analysis</h4>
                    <ul>
                        <li>High probability of collision events</li>
                        <li>Active avoidance maneuvers recommended</li>
                        <li>Continuous monitoring required</li>
                        <li>Mission planning should consider alternative routes</li>
                    </ul>
                </div>
            `;
        } else if (zone.risk === this.riskLevels.MEDIUM) {
            analysis = `
                <div class="risk-analysis medium-risk">
                    <h4><i class="fas fa-exclamation"></i> Medium Risk Analysis</h4>
                    <ul>
                        <li>Moderate collision probability</li>
                        <li>Regular monitoring recommended</li>
                        <li>Consider debris mitigation strategies</li>
                    </ul>
                </div>
            `;
        } else {
            analysis = `
                <div class="risk-analysis low-risk">
                    <h4><i class="fas fa-info"></i> Low Risk Analysis</h4>
                    <ul>
                        <li>Low collision probability</li>
                        <li>Standard monitoring protocols sufficient</li>
                        <li>Safe for routine operations</li>
                    </ul>
                </div>
            `;
        }
        
        return analysis;
    }

    reportZone(zoneId) {
        const zone = this.debrisZones.get(zoneId);
        if (!zone) return;

        // In a real implementation, this would send a report to authorities
        Utils.showNotification(`Report submitted for ${zone.name}. Thank you for helping monitor space safety.`, 'success', 5000);
        
        // Log the report
        console.log('Debris zone report:', {
            zoneId,
            zone,
            reportTime: new Date().toISOString(),
            reporter: window.Auth?.getCurrentUser()?.username || 'Anonymous'
        });
    }

    updateMapDebrisZones() {
        // Send debris data to map for visualization
        const debrisArray = Array.from(this.debrisZones.values());
        window.dispatchEvent(new CustomEvent('debrisZoneUpdate', {
            detail: debrisArray
        }));
    }

    // Public methods
    refreshDebrisData() {
        this.generateDebrisData();
        this.updateMapDebrisZones();
    }

    getDebrisZones() {
        return Array.from(this.debrisZones.values());
    }

    getDebrisStats() {
        return { ...this.debrisStats };
    }

    getZoneById(zoneId) {
        return this.debrisZones.get(zoneId);
    }

    // Toggle monitoring
    toggleMonitoring() {
        if (this.isMonitoring) {
            this.stopMonitoring();
            Utils.showNotification('Debris monitoring disabled', 'info');
        } else {
            this.startMonitoring();
            Utils.showNotification('Debris monitoring enabled', 'success');
        }
        
        // Save preference
        if (window.Auth && window.Auth.isAuthenticated()) {
            window.Auth.updateUserPreferences({ debrisAlertsEnabled: this.isMonitoring });
        }
    }

    // Export debris data
    exportDebrisData() {
        const data = {
            zones: Array.from(this.debrisZones.values()),
            stats: this.debrisStats,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `debris-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        Utils.showNotification('Debris data exported successfully', 'success');
    }

    // Cleanup
    destroy() {
        this.stopMonitoring();
        this.debrisZones.clear();
    }
}

// Initialize debris manager
document.addEventListener('DOMContentLoaded', () => {
    window.DebrisManager = new DebrisManager();
});
