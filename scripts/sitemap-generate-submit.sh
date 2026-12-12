#!/bin/bash

# Sitemap Generation and Submission Script
# This script generates sitemaps and submits them to search engines
# Author: Auto-generated
# Date: 2025-12-24

# Configuration
SITE_URL="${SITE_URL:-https://joblumin.com}"
LOG_DIR="/home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard/logs"
LOG_FILE="$LOG_DIR/sitemap-submission-$(date +%Y%m%d).log"
SITEMAP_INDEX="$SITE_URL/sitemap_index.xml"

# Create log directory if it doesn't exist
mkdir -p "$LOG_DIR"

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# Function to ping sitemap to regenerate
ping_sitemap() {
    local url=$1
    log "Pinging sitemap: $url"
    
    response=$(curl -s -o /dev/null -w "%{http_code}" "$url")
    
    if [ "$response" = "200" ]; then
        log "✅ Successfully pinged: $url (HTTP $response)"
        return 0
    else
        log "❌ Failed to ping: $url (HTTP $response)"
        return 1
    fi
}

# Function to submit sitemap to Google
submit_to_google() {
    local sitemap_url=$1
    log "Submitting to Google Search Console: $sitemap_url"
    
    google_ping_url="https://www.google.com/ping?sitemap=$(echo "$sitemap_url" | sed 's/:/%3A/g; s/\//%2F/g')"
    response=$(curl -s -o /dev/null -w "%{http_code}" "$google_ping_url")
    
    if [ "$response" = "200" ]; then
        log "✅ Successfully submitted to Google"
        return 0
    else
        log "❌ Failed to submit to Google (HTTP $response)"
        return 1
    fi
}

# Function to submit sitemap to Bing
submit_to_bing() {
    local sitemap_url=$1
    log "Submitting to Bing Webmaster Tools: $sitemap_url"
    
    bing_ping_url="https://www.bing.com/ping?sitemap=$(echo "$sitemap_url" | sed 's/:/%3A/g; s/\//%2F/g')"
    response=$(curl -s -o /dev/null -w "%{http_code}" "$bing_ping_url")
    
    if [ "$response" = "200" ]; then
        log "✅ Successfully submitted to Bing"
        return 0
    else
        log "❌ Failed to submit to Bing (HTTP $response)"
        return 1
    fi
}

# Function to submit sitemap to Yandex
submit_to_yandex() {
    local sitemap_url=$1
    log "Submitting to Yandex: $sitemap_url"
    
    yandex_ping_url="https://webmaster.yandex.com/ping?sitemap=$(echo "$sitemap_url" | sed 's/:/%3A/g; s/\//%2F/g')"
    response=$(curl -s -o /dev/null -w "%{http_code}" "$yandex_ping_url")
    
    if [ "$response" = "200" ]; then
        log "✅ Successfully submitted to Yandex"
        return 0
    else
        log "❌ Failed to submit to Yandex (HTTP $response)"
        return 1
    fi
}

# Main execution
log "========================================="
log "Starting Sitemap Generation & Submission"
log "========================================="

# Step 1: Ping sitemaps to trigger regeneration
log "Step 1: Triggering sitemap regeneration..."

sitemaps=(
    "$SITE_URL/sitemap_index.xml"
    "$SITE_URL/sitemap.xml"
    "$SITE_URL/blog-sitemap.xml"
)

regeneration_success=0
for sitemap in "${sitemaps[@]}"; do
    if ping_sitemap "$sitemap"; then
        ((regeneration_success++))
    fi
    sleep 1
done

log "Regeneration completed: $regeneration_success/${#sitemaps[@]} sitemaps successfully pinged"

# Step 2: Wait for sitemap generation to complete
log "Step 2: Waiting 5 seconds for sitemap generation..."
sleep 5

# Step 3: Submit sitemap index to search engines
log "Step 3: Submitting sitemap to search engines..."

submission_success=0
total_engines=3

# Submit to Google
if submit_to_google "$SITEMAP_INDEX"; then
    ((submission_success++))
fi
sleep 2

# Submit to Bing
if submit_to_bing "$SITEMAP_INDEX"; then
    ((submission_success++))
fi
sleep 2

# Submit to Yandex
if submit_to_yandex "$SITEMAP_INDEX"; then
    ((submission_success++))
fi

# Step 4: Verify sitemap content
log "Step 4: Verifying sitemap content..."
url_count=$(curl -s "$SITE_URL/sitemap.xml" 2>/dev/null | grep -c '<url>' || echo "0")
log "Main sitemap contains: $url_count URLs"

blog_url_count=$(curl -s "$SITE_URL/blog-sitemap.xml" 2>/dev/null | grep -c '<url>' || echo "0")
log "Blog sitemap contains: $blog_url_count URLs"

total_urls=$((url_count + blog_url_count))
log "Total URLs across all sitemaps: $total_urls"

# Summary
log "========================================="
log "Submission Summary"
log "========================================="
log "Sitemaps regenerated: $regeneration_success/${#sitemaps[@]}"
log "Search engines notified: $submission_success/$total_engines"
log "Total URLs in sitemaps: $total_urls"

if [ $submission_success -eq $total_engines ]; then
    log "✅ All submissions successful!"
    exit 0
elif [ $submission_success -gt 0 ]; then
    log "⚠️  Partial success: $submission_success/$total_engines search engines notified"
    exit 1
else
    log "❌ All submissions failed!"
    exit 2
fi
