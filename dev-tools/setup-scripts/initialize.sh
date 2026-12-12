#!/bin/bash

# Next Dashboard Project Initialization Script
# Author: GitHub Copilot as Manager with 15+ years of experience
# Date: July 8, 2025

# Set script to exit on error
set -e

# Utility functions
log_info() {
    echo -e "\033[0;34m[INFO]\033[0m $1"
}

log_success() {
    echo -e "\033[0;32m[SUCCESS]\033[0m $1"
}

log_warning() {
    echo -e "\033[0;33m[WARNING]\033[0m $1"
}

log_error() {
    echo -e "\033[0;31m[ERROR]\033[0m $1"
}

# Check if Python 3 is installed
if ! command -v python3 &> /dev/null; then
    log_error "Python 3 is not installed. Please install Python 3 and try again."
    exit 1
fi

# Check for required Python packages
log_info "Checking required Python packages..."
python3 -c "import mysql.connector" &> /dev/null || {
    log_info "Installing mysql-connector-python package..."
    pip install mysql-connector-python
}

# Make workspace manager executable
chmod +x workspace_manager.py

# Run the workspace manager
log_info "Initializing workspace..."
./workspace_manager.py --action initialize

# Check if initialization was successful
if [ $? -eq 0 ]; then
    log_success "Project initialization completed successfully!"
    
    log_info "Starting Laravel development server..."
    cd backend && php artisan serve &
    
    log_info "You can now access:"
    echo "  - Backend API: http://localhost:8000"
    echo "  - Frontend (after starting): http://localhost:3000"
else
    log_error "Project initialization failed. Please check the errors above."
fi
