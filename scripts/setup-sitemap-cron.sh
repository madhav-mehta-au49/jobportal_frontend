#!/bin/bash

# Setup Cron Job for Sitemap Generation & Submission
# This script sets up a daily cron job to run sitemap generation and submission

SCRIPT_DIR="/home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard/scripts"
SITEMAP_SCRIPT="$SCRIPT_DIR/sitemap-generate-submit.sh"
CRON_TIME="${CRON_TIME:-0 2 * * *}"  # Default: 2:00 AM daily

echo "Setting up cron job for sitemap generation and submission..."
echo "Script: $SITEMAP_SCRIPT"
echo "Schedule: $CRON_TIME (2:00 AM daily)"

# Check if script exists
if [ ! -f "$SITEMAP_SCRIPT" ]; then
    echo "❌ Error: Sitemap script not found at $SITEMAP_SCRIPT"
    exit 1
fi

# Make sure script is executable
chmod +x "$SITEMAP_SCRIPT"

# Create temporary cron file
temp_cron=$(mktemp)

# Get current crontab
crontab -l > "$temp_cron" 2>/dev/null || true

# Remove any existing sitemap cron jobs
sed -i '/sitemap-generate-submit\.sh/d' "$temp_cron"

# Add new cron job
echo "$CRON_TIME $SITEMAP_SCRIPT >> $SCRIPT_DIR/../logs/sitemap-cron-\$(date +\%Y\%m\%d).log 2>&1" >> "$temp_cron"

# Install new crontab
crontab "$temp_cron"
rm "$temp_cron"

echo "✅ Cron job installed successfully!"
echo ""
echo "Current crontab:"
crontab -l | grep sitemap

echo ""
echo "To view logs:"
echo "  tail -f /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard/logs/sitemap-submission-*.log"
echo ""
echo "To manually run the script:"
echo "  $SITEMAP_SCRIPT"
echo ""
echo "To remove the cron job:"
echo "  crontab -e  # Then delete the line with 'sitemap-generate-submit.sh'"
