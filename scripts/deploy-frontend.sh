#!/bin/bash
# JobLumin frontend deploy (run on the production server at /home/hyluminix/frontend)
set -e

cd /home/hyluminix/frontend

echo "🚀 Next.js Frontend Deploy"
echo "=========================="

# .env.production is tracked in git but holds real secrets; preserve it across pulls.
ENV_BACKUP=/tmp/fe-env-real
if [ -f .env.production ]; then
  cp .env.production "$ENV_BACKUP"
fi

echo "📥 Pulling latest code..."
git fetch origin
BRANCH=$(git rev-parse --abbrev-ref HEAD)
git checkout -- .env.production 2>/dev/null || true
git pull origin "$BRANCH"
if [ -f "$ENV_BACKUP" ]; then
  cp "$ENV_BACKUP" .env.production
  echo "✅ .env.production restored"
fi

echo "📦 Installing dependencies..."
npm install --no-audit --no-fund 2>&1 | tail -2 || true

echo "🔨 Building (this takes several minutes)..."
pm2 stop nextdashboard >/dev/null 2>&1 || true
sleep 2
rm -rf .next
npm run build

echo "🚀 Restarting server..."
pm2 start nextdashboard >/dev/null 2>&1 || true

echo "✅ Frontend deployed"

# Health check
sleep 10
if curl -sf -o /dev/null --connect-timeout 20 https://joblumin.com; then
  echo "✅ joblumin.com is up"
else
  echo "⚠️  joblumin.com did not respond immediately (may still be warming up)"
fi