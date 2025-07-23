#!/usr/bin/env python3
"""
Main Flask application for the SatTracker project.
This serves as the entry point for the satellite tracking dashboard.
"""

import os
from flask import Flask, render_template, send_from_directory

# Create Flask app
app = Flask(__name__, 
           template_folder='.',
           static_folder='.',
           static_url_path='')

# Configure app
app.secret_key = os.environ.get("SESSION_SECRET", "dev-secret-key-change-in-production")

@app.route('/')
def index():
    """Serve the main application page."""
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files (CSS, JS, etc.)."""
    return send_from_directory('.', filename)

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return send_from_directory('.', 'index.html')

@app.errorhandler(500)
def internal_error(error):
    return send_from_directory('.', 'index.html')

if __name__ == '__main__':
    # Development server configuration
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True
    )