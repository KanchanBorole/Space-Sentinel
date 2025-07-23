# SatTracker - Real-time Satellite Tracking Dashboard

## Overview

SatTracker is a web-based real-time satellite tracking application that visualizes the International Space Station (ISS) and other satellites on an interactive map. The application features a space-themed interface with animated backgrounds, real-time position tracking, user authentication, watchlist management, space debris monitoring, and satellite comparison tools.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Backend Architecture
- **Flask Web Framework**: Python-based REST API backend serving the application
- **PostgreSQL Database**: Persistent data storage for users, watchlists, satellite positions, and debris zones
- **Session-Based Authentication**: Secure user authentication with password hashing
- **RESTful API**: JSON-based API endpoints for all data operations

### Frontend Architecture
- **Single Page Application (SPA)**: Built with vanilla JavaScript using a modular architecture
- **No Framework Dependencies**: Pure JavaScript implementation with HTML5 and CSS3
- **Component-Based Structure**: Each major feature is organized into separate JavaScript modules
- **Real-time Updates**: Uses polling-based approach with 5-second intervals for satellite position updates
- **Backend Integration**: Frontend modules communicate with Flask API for persistent data storage

### UI/UX Design
- **Space Theme**: Dark color scheme with animated space backgrounds including stars, nebulae, and shooting stars
- **Glass Morphism**: Modern UI design using backdrop-filter and transparent overlays
- **Responsive Design**: Mobile-friendly interface with CSS Grid and Flexbox
- **Interactive Map**: Leaflet.js integration for satellite visualization and tracking

## Key Components

### Core Modules

1. **App Controller** (`js/app.js`)
   - Main application initialization and coordination
   - Module management and global event handling
   - Navigation system coordination

2. **Satellite Tracker** (`js/satellite.js`)
   - Real-time ISS position tracking using Open Notify API
   - Satellite data management and storage
   - Position update broadcasting to other modules

3. **Map Manager** (`js/map.js`)
   - Leaflet.js map initialization and management
   - Satellite marker visualization and orbit path rendering
   - Dark theme map styling for space aesthetics
   - User location tracking and debris zone visualization

4. **Authentication System** (`js/auth.js`)
   - Local storage-based user authentication
   - User registration and login functionality
   - Session management and user preferences storage

5. **Watchlist Manager** (`js/watchlist.js`)
   - Personal satellite tracking lists
   - Timelapse functionality for satellite movement visualization
   - Historical data tracking and playback controls

6. **Debris Monitor** (`js/debris.js`)
   - Space debris zone tracking and visualization
   - Risk level assessment (low, medium, high)
   - Collision monitoring and alerts

7. **Alert System** (`js/alerts.js`)
   - Proximity-based satellite notifications
   - User location-aware alert system
   - Sound notifications and alert history

8. **Utilities** (`js/utils.js`)
   - Common utility functions for UI interactions
   - Loading states, notifications, and error handling
   - Helper functions for data formatting and validation

### UI Components

- **Navigation Header**: Tab-based navigation between Dashboard, Watchlist, Debris, and Compare sections
- **Interactive Map**: Real-time satellite visualization with orbit tracking
- **Modal System**: Login/registration and configuration dialogs
- **Notification System**: Toast-style notifications for user feedback
- **Control Panels**: Settings and configuration interfaces for each module

## Data Flow

### Real-time Data Pipeline
1. **Data Sources**: Open Notify API for ISS position and astronaut information
2. **Update Cycle**: 5-second polling interval for position updates
3. **Event Broadcasting**: Custom events distribute updates across modules
4. **UI Synchronization**: Map markers, statistics, and alerts update automatically

### User Data Management
1. **Local Storage**: User accounts, preferences, and watchlists stored locally
2. **Session Persistence**: Authentication state maintained across browser sessions
3. **Data Synchronization**: User preferences sync with module configurations

### Map Integration
1. **Leaflet.js**: Primary mapping library for satellite visualization
2. **Custom Markers**: Satellite-specific icons and orbit path rendering
3. **Real-time Updates**: Dynamic marker positioning based on satellite coordinates
4. **Layer Management**: Separate layers for satellites, debris zones, and user location

## External Dependencies

### CDN-Based Libraries
- **Leaflet.js 1.9.4**: Interactive map functionality and satellite visualization
- **Font Awesome 6.4.0**: Icon library for UI elements and navigation
- **Open Notify API**: Real-time ISS position and astronaut data

### Browser APIs
- **Geolocation API**: User location detection for proximity alerts
- **Local Storage API**: User data persistence and session management
- **Fetch API**: HTTP requests for satellite data retrieval

### Database Models
- **User Model**: Authentication, preferences, and user-specific settings
- **WatchlistItem Model**: User satellite tracking lists with custom settings
- **SatellitePosition Model**: Historical satellite position data for timelapse functionality
- **Alert Model**: User notification system for proximity and debris alerts
- **DebrisZone Model**: Space debris monitoring zones with risk assessment data

## Deployment Strategy

### Static Web Hosting
- **Deployment Type**: Client-side only application suitable for static hosting
- **No Server Requirements**: Can be deployed on GitHub Pages, Netlify, Vercel, or any static hosting service
- **Asset Management**: All CSS and JavaScript files are self-contained
- **CORS Considerations**: May require CORS proxy for some API endpoints in production

### Development Setup
- **No Build Process**: Direct file serving without compilation steps
- **Live Reload**: Simple HTTP server for development (Python's `http.server` or similar)
- **Browser Compatibility**: Modern browsers with ES6+ support required

### Performance Considerations
- **Asset Loading**: External CDN dependencies for faster loading
- **Update Frequency**: Configurable polling intervals to balance real-time updates with API rate limits
- **Local Caching**: User preferences and satellite data cached in localStorage
- **Efficient Rendering**: Canvas-based map rendering for smooth animations