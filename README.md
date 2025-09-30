<<<<<<< HEAD
# SatTracker - Real-time Satellite Tracking Dashboard

A web-based real-time satellite tracking application that visualizes the International Space Station (ISS) and other satellites on an interactive map. Features include user authentication, watchlist management, space debris monitoring, and satellite comparison tools.

## 🚀 Features

- **Real-time ISS Tracking**: Live position updates every 5 seconds
- **Interactive Map**: Light-themed map with satellite markers and orbit paths
- **User Authentication**: Secure registration and login system
- **Personal Watchlists**: Save and track your favorite satellites
- **Space Debris Monitoring**: View debris zones with risk assessment
- **Proximity Alerts**: Get notified when satellites are nearby
- **Time-lapse Playback**: Replay satellite movement history
- **Responsive Design**: Works on desktop and mobile devices

## 🛠 Technology Stack

### Frontend
- **Vanilla JavaScript** - Pure JavaScript without frameworks
- **HTML5 & CSS3** - Modern semantic markup and styling
- **Leaflet.js** - Interactive mapping library
- **Font Awesome** - Icon library

### Backend
- **Flask** - Python web framework
- **SQLAlchemy** - Database ORM
- **Gunicorn** - WSGI HTTP server

### Database
- **PostgreSQL** - Production-grade relational database

### External APIs
- **Open Notify API** - Real-time ISS position data
- **Browser Geolocation API** - User location detection

## 📋 Prerequisites

Before running the application, ensure you have:

- Python 3.11 or higher
- PostgreSQL database
- Modern web browser with JavaScript enabled

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd sattracker
```

### 2. Set Up Environment Variables

Create a `.env` file in the root directory:

```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/sattracker

# Session Security
SESSION_SECRET=your-super-secret-key-here

# Optional: PostgreSQL Connection Details
PGHOST=localhost
PGPORT=5432
PGUSER=username
PGPASSWORD=password
PGDATABASE=sattracker
```

### 3. Install Dependencies

The project uses UV for Python package management:

```bash
# Install Python dependencies
uv sync
```

### 4. Set Up Database

#### Option A: Using Replit (Automatic)
If running on Replit, the PostgreSQL database is automatically provisioned.

#### Option B: Local PostgreSQL Setup
```bash
# Install PostgreSQL (Ubuntu/Debian)
sudo apt update
sudo apt install postgresql postgresql-contrib

# Create database and user
sudo -u postgres psql
CREATE DATABASE sattracker;
CREATE USER sattracker_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE sattracker TO sattracker_user;
\q
```

### 5. Initialize Database Tables

The application automatically creates database tables on first run. Sample debris zones are also initialized.

### 6. Start the Application

#### Development Mode
```bash
# Start the Flask development server
python main.py
```

#### Production Mode
```bash
# Start with Gunicorn (recommended for production)
gunicorn --bind 0.0.0.0:5000 --reuse-port --reload main:app
```

### 7. Access the Application

Open your web browser and navigate to:
- **Local development**: `http://localhost:5000`
- **Replit deployment**: Your Replit app URL

## 🔧 Configuration

### Database Models

The application uses 5 main database models:

1. **Users** - Authentication and user preferences
2. **WatchlistItems** - User satellite tracking lists
3. **SatellitePositions** - Historical satellite position data
4. **Alerts** - User notifications and alerts
5. **DebrisZones** - Space debris monitoring zones

### API Endpoints

The Flask backend provides RESTful API endpoints:

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User authentication
- `POST /api/auth/logout` - User logout
- `GET /api/auth/user` - Get current user
- `GET /api/watchlist` - Get user watchlist
- `POST /api/watchlist` - Add satellite to watchlist
- `DELETE /api/watchlist/<id>` - Remove from watchlist
- `GET /api/debris/zones` - Get debris zones
- `GET /api/alerts` - Get user alerts
- `POST /api/satellite/position` - Save satellite position

## 📱 Usage

### Getting Started
1. **Open the application** in your web browser
2. **Create an account** or browse as a guest
3. **View the dashboard** with real-time ISS tracking
4. **Add satellites** to your personal watchlist
5. **Enable alerts** to get notified of nearby satellites

### Navigation
- **Dashboard**: Main view with live satellite tracking
- **Watchlist**: Manage your tracked satellites
- **Debris**: Monitor space debris zones
- **Compare**: Compare satellite parameters

### Features
- **Real-time Updates**: ISS position updates every 5 seconds
- **Interactive Map**: Click satellites for detailed information
- **Orbit Visualization**: Toggle orbit paths on/off
- **Location Services**: Allow location access for proximity alerts
- **Time-lapse Mode**: Replay satellite movement history

## 🐛 Troubleshooting

### Common Issues

**Database Connection Error**
```
RuntimeError: Either 'SQLALCHEMY_DATABASE_URI' or 'SQLALCHEMY_BINDS' must be set.
```
- Ensure `DATABASE_URL` environment variable is set
- Check PostgreSQL service is running
- Verify database credentials

**Map Not Loading**
- Check internet connection (map tiles require online access)
- Ensure JavaScript is enabled in browser
- Check browser console for errors

**Satellite Data Not Updating**
- Verify internet connection for API access
- Check if Open Notify API is accessible
- Look for API rate limiting

### Development Tips

**Running in Debug Mode**
```python
# In main.py, enable debug mode
if __name__ == '__main__':
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True  # Enable for development
    )
```

**Database Debugging**
```python
# Add to main.py for SQL query logging
import logging
logging.basicConfig(level=logging.DEBUG)
```

## 🔒 Security

- Passwords are hashed using Werkzeug's secure password hashing
- Session-based authentication with secure cookies
- CSRF protection for form submissions
- Environment variables for sensitive configuration

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

If you encounter any issues or have questions:
1. Check the troubleshooting section above
2. Review the browser console for error messages
3. Ensure all dependencies are properly installed
4. Verify database connectivity

---

**Note**: This application requires an active internet connection for satellite data and map tiles. The ISS position data is fetched from the Open Notify API, which provides real-time satellite tracking information.
=======
# Space-Sentinel
>>>>>>> 07234da2d52a983797a7ad07aa3dfda2ef5c1ada
