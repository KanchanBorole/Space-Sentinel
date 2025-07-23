#!/usr/bin/env python3
"""
Main Flask application for the SatTracker project.
This serves as the entry point for the satellite tracking dashboard.
"""

import os
from flask import Flask, render_template, send_from_directory, request, jsonify, session
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import json

class Base(DeclarativeBase):
    pass

# Create Flask app
app = Flask(__name__, 
           template_folder='.',
           static_folder='.',
           static_url_path='')

# Configure app
app.secret_key = os.environ.get("SESSION_SECRET", "dev-secret-key-change-in-production")

# Database configuration
database_url = os.environ.get("DATABASE_URL")
if database_url:
    app.config["SQLALCHEMY_DATABASE_URI"] = database_url
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
        "pool_recycle": 300,
        "pool_pre_ping": True,
    }
else:
    # Fallback for development without database
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///sattracker.db"

app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Initialize SQLAlchemy
db = SQLAlchemy(model_class=Base)
db.init_app(app)

# Database Models
class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    # User preferences as JSON
    preferences = db.Column(db.JSON, default=lambda: {
        'alerts_enabled': False,
        'location': None,
        'sound_enabled': True,
        'auto_center': True,
        'debris_alerts_enabled': True
    })
    
    # Relationships
    watchlist_items = db.relationship('WatchlistItem', backref='user', lazy=True, cascade='all, delete-orphan')
    satellite_positions = db.relationship('SatellitePosition', backref='user', lazy=True, cascade='all, delete-orphan')
    alerts = db.relationship('Alert', backref='user', lazy=True, cascade='all, delete-orphan')

class WatchlistItem(db.Model):
    __tablename__ = 'watchlist_items'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    satellite_id = db.Column(db.String(50), nullable=False)
    satellite_name = db.Column(db.String(100), nullable=False)
    added_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)
    
    # Settings for this watchlist item
    settings = db.Column(db.JSON, default=lambda: {
        'alerts': True,
        'tracking': True,
        'show_orbit': True
    })
    
    # Unique constraint for user-satellite combination
    __table_args__ = (db.UniqueConstraint('user_id', 'satellite_id', name='unique_user_satellite'),)

class SatellitePosition(db.Model):
    __tablename__ = 'satellite_positions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # Can be null for global data
    satellite_id = db.Column(db.String(50), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    altitude = db.Column(db.Float, nullable=False)
    velocity = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Index for efficient querying
    __table_args__ = (
        db.Index('idx_satellite_timestamp', 'satellite_id', 'timestamp'),
        db.Index('idx_user_satellite', 'user_id', 'satellite_id'),
    )

class Alert(db.Model):
    __tablename__ = 'alerts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    satellite_id = db.Column(db.String(50), nullable=False)
    alert_type = db.Column(db.String(20), nullable=False)  # 'proximity', 'overhead', 'debris'
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_read = db.Column(db.Boolean, default=False)
    
    # Alert data as JSON
    data = db.Column(db.JSON)

class DebrisZone(db.Model):
    __tablename__ = 'debris_zones'
    
    id = db.Column(db.Integer, primary_key=True)
    zone_id = db.Column(db.String(50), unique=True, nullable=False)
    name = db.Column(db.String(200), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    radius = db.Column(db.Float, nullable=False)  # in kilometers
    risk_level = db.Column(db.String(10), nullable=False)  # 'low', 'medium', 'high'
    object_count = db.Column(db.Integer, default=0)
    description = db.Column(db.Text)
    last_updated = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)

# API Routes
@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user."""
    data = request.get_json()
    
    if not data or not all(k in data for k in ['username', 'email', 'password']):
        return jsonify({'error': 'Missing required fields'}), 400
    
    # Check if user already exists
    if User.query.filter((User.username == data['username']) | (User.email == data['email'])).first():
        return jsonify({'error': 'User already exists'}), 409
    
    # Create new user
    user = User(
        username=data['username'],
        email=data['email'],
        password_hash=generate_password_hash(data['password'])
    )
    
    try:
        db.session.add(user)
        db.session.commit()
        session['user_id'] = user.id
        session['username'] = user.username
        
        return jsonify({
            'success': True,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email
            }
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Registration failed'}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Authenticate user login."""
    data = request.get_json()
    
    if not data or not all(k in data for k in ['username', 'password']):
        return jsonify({'error': 'Missing username or password'}), 400
    
    user = User.query.filter_by(username=data['username']).first()
    
    if user and check_password_hash(user.password_hash, data['password']):
        user.last_login = datetime.utcnow()
        db.session.commit()
        
        session['user_id'] = user.id
        session['username'] = user.username
        
        return jsonify({
            'success': True,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'preferences': user.preferences
            }
        })
    else:
        return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """Log out current user."""
    session.clear()
    return jsonify({'success': True})

@app.route('/api/auth/user', methods=['GET'])
def get_current_user():
    """Get current authenticated user."""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    user = User.query.get(session['user_id'])
    if not user:
        session.clear()
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify({
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'preferences': user.preferences
        }
    })

@app.route('/api/watchlist', methods=['GET'])
def get_watchlist():
    """Get user's watchlist."""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    watchlist = WatchlistItem.query.filter_by(
        user_id=session['user_id'], 
        is_active=True
    ).all()
    
    return jsonify({
        'watchlist': [{
            'id': item.id,
            'satellite_id': item.satellite_id,
            'satellite_name': item.satellite_name,
            'added_at': item.added_at.isoformat(),
            'settings': item.settings
        } for item in watchlist]
    })

@app.route('/api/watchlist', methods=['POST'])
def add_to_watchlist():
    """Add satellite to user's watchlist."""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    data = request.get_json()
    if not data or not all(k in data for k in ['satellite_id', 'satellite_name']):
        return jsonify({'error': 'Missing required fields'}), 400
    
    # Check if already in watchlist
    existing = WatchlistItem.query.filter_by(
        user_id=session['user_id'],
        satellite_id=data['satellite_id']
    ).first()
    
    if existing:
        if not existing.is_active:
            existing.is_active = True
            db.session.commit()
        return jsonify({'success': True, 'message': 'Already in watchlist'})
    
    # Add to watchlist
    item = WatchlistItem(
        user_id=session['user_id'],
        satellite_id=data['satellite_id'],
        satellite_name=data['satellite_name']
    )
    
    try:
        db.session.add(item)
        db.session.commit()
        return jsonify({'success': True, 'id': item.id})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to add to watchlist'}), 500

@app.route('/api/watchlist/<int:item_id>', methods=['DELETE'])
def remove_from_watchlist(item_id):
    """Remove satellite from user's watchlist."""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    item = WatchlistItem.query.filter_by(
        id=item_id,
        user_id=session['user_id']
    ).first()
    
    if not item:
        return jsonify({'error': 'Item not found'}), 404
    
    item.is_active = False
    db.session.commit()
    
    return jsonify({'success': True})

@app.route('/api/satellite/position', methods=['POST'])
def save_satellite_position():
    """Save satellite position data."""
    data = request.get_json()
    
    if not data or not all(k in data for k in ['satellite_id', 'latitude', 'longitude', 'altitude', 'velocity']):
        return jsonify({'error': 'Missing required fields'}), 400
    
    position = SatellitePosition(
        user_id=session.get('user_id'),
        satellite_id=data['satellite_id'],
        latitude=data['latitude'],
        longitude=data['longitude'],
        altitude=data['altitude'],
        velocity=data['velocity']
    )
    
    try:
        db.session.add(position)
        db.session.commit()
        return jsonify({'success': True, 'id': position.id})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to save position'}), 500

@app.route('/api/satellite/history/<satellite_id>')
def get_satellite_history(satellite_id):
    """Get historical position data for a satellite."""
    limit = request.args.get('limit', 100, type=int)
    
    positions = SatellitePosition.query.filter_by(
        satellite_id=satellite_id
    ).order_by(SatellitePosition.timestamp.desc()).limit(limit).all()
    
    return jsonify({
        'positions': [{
            'latitude': pos.latitude,
            'longitude': pos.longitude,
            'altitude': pos.altitude,
            'velocity': pos.velocity,
            'timestamp': pos.timestamp.isoformat()
        } for pos in positions]
    })

@app.route('/api/debris/zones')
def get_debris_zones():
    """Get all active debris zones."""
    zones = DebrisZone.query.filter_by(is_active=True).all()
    
    return jsonify({
        'zones': [{
            'id': zone.zone_id,
            'name': zone.name,
            'latitude': zone.latitude,
            'longitude': zone.longitude,
            'radius': zone.radius,
            'risk_level': zone.risk_level,
            'object_count': zone.object_count,
            'description': zone.description,
            'last_updated': zone.last_updated.isoformat()
        } for zone in zones]
    })

@app.route('/api/alerts')
def get_alerts():
    """Get user's alerts."""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    alerts = Alert.query.filter_by(
        user_id=session['user_id']
    ).order_by(Alert.created_at.desc()).limit(50).all()
    
    return jsonify({
        'alerts': [{
            'id': alert.id,
            'satellite_id': alert.satellite_id,
            'type': alert.alert_type,
            'title': alert.title,
            'message': alert.message,
            'created_at': alert.created_at.isoformat(),
            'is_read': alert.is_read,
            'data': alert.data
        } for alert in alerts]
    })

@app.route('/api/alerts/<int:alert_id>/read', methods=['POST'])
def mark_alert_read(alert_id):
    """Mark an alert as read."""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    alert = Alert.query.filter_by(
        id=alert_id,
        user_id=session['user_id']
    ).first()
    
    if not alert:
        return jsonify({'error': 'Alert not found'}), 404
    
    alert.is_read = True
    db.session.commit()
    
    return jsonify({'success': True})

@app.route('/')
def index():
    """Serve the main application page."""
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files (CSS, JS, etc.)."""
    return send_from_directory('.', filename)

# Initialize sample debris zones
def init_sample_data():
    """Initialize sample debris zones and data."""
    if DebrisZone.query.count() == 0:
        sample_zones = [
            {
                'zone_id': 'debris_001',
                'name': 'LEO Debris Field Alpha',
                'latitude': 45.0,
                'longitude': -93.0,
                'radius': 500.0,
                'risk_level': 'high',
                'object_count': 1250,
                'description': 'High-density debris field from satellite collision'
            },
            {
                'zone_id': 'debris_002', 
                'name': 'Polar Debris Cluster',
                'latitude': 78.5,
                'longitude': 15.0,
                'radius': 750.0,
                'risk_level': 'medium',
                'object_count': 890,
                'description': 'Debris cluster in polar orbit region'
            },
            {
                'zone_id': 'debris_003',
                'name': 'Equatorial Risk Zone',
                'latitude': 0.0,
                'longitude': 120.0,
                'radius': 300.0,
                'risk_level': 'low',
                'object_count': 345,
                'description': 'Low-risk debris scattered in equatorial zone'
            }
        ]
        
        for zone_data in sample_zones:
            zone = DebrisZone(**zone_data)
            db.session.add(zone)
        
        db.session.commit()
        print("Sample debris zones initialized")

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return send_from_directory('.', 'index.html')

@app.errorhandler(500)
def internal_error(error):
    return send_from_directory('.', 'index.html')

# Initialize database and sample data
with app.app_context():
    db.create_all()
    init_sample_data()

if __name__ == '__main__':
    # Development server configuration
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True
    )