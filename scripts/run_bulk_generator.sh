#!/bin/bash
# Quick setup and execution script for bulk job generator

echo "=================================================="
echo "  JobLumin Bulk Job Generator - Setup & Run"
echo "=================================================="
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3."
    exit 1
fi

echo "✅ Python 3 found: $(python3 --version)"

# Check if requests library is installed
python3 -c "import requests" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "📦 Installing required package: requests"
    pip3 install requests
else
    echo "✅ Required packages already installed"
fi

echo ""
echo "=================================================="
echo "  Current Configuration"
echo "=================================================="

cd "$(dirname "$0")"

# Check if token is set
TOKEN_SET=$(grep -c "YOUR_ADMIN_TOKEN_HERE" bulk_job_generator.py)

if [ $TOKEN_SET -gt 0 ]; then
    echo "⚠️  ADMIN_TOKEN not configured!"
    echo ""
    echo "To get your admin token:"
    echo "  1. SSH into backend server"
    echo "  2. Run: php generate_admin_token.php"
    echo "  3. Or login via API to get token"
    echo ""
    echo "Then update line 17 in bulk_job_generator.py"
    echo ""
    exit 1
else
    echo "✅ Admin token configured"
fi

echo ""
echo "=================================================="
echo "  Choose Execution Mode"
echo "=================================================="
echo ""
echo "1) Preview Mode - Generate jobs to JSON file"
echo "2) Production Mode - Post jobs to API"
echo "3) Exit"
echo ""
read -p "Select option (1-3): " choice

case $choice in
    1)
        echo ""
        echo "🔍 Running in preview mode..."
        python3 bulk_job_generator.py --preview
        echo ""
        echo "✅ Preview complete! Check generated_jobs.json"
        echo "   Review the file, then run again in production mode."
        ;;
    2)
        echo ""
        echo "⚠️  WARNING: This will create 909 new jobs!"
        echo ""
        read -p "Are you sure you want to proceed? (yes/no): " confirm
        if [ "$confirm" = "yes" ]; then
            echo ""
            echo "🚀 Starting job creation..."
            python3 bulk_job_generator.py
        else
            echo "❌ Cancelled"
        fi
        ;;
    3)
        echo "👋 Goodbye!"
        exit 0
        ;;
    *)
        echo "❌ Invalid option"
        exit 1
        ;;
esac

echo ""
echo "=================================================="
echo "  Execution Complete"
echo "=================================================="
