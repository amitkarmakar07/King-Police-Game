#!/bin/bash
# ============================================================
# deploy.sh — King Police Thief Game
# Run this from /var/www/game to pull latest and restart
# ============================================================

set -e

DEPLOY_DIR="/var/www/game"
BACKEND_DIR="$DEPLOY_DIR/backend"
FRONTEND_DIR="$DEPLOY_DIR/frontend"

echo "🚀 Deploying King Police Thief..."

cd "$DEPLOY_DIR"

# Pull latest code
echo "📦 Pulling latest code..."
git pull origin main

# Backend: install dependencies & restart PM2
echo "⚙️  Updating backend..."
cd "$BACKEND_DIR"
npm install --production

# Restart using PM2 (or start if not running)
pm2 describe king-police-game > /dev/null 2>&1 && pm2 restart king-police-game || pm2 start server.js --name king-police-game
pm2 save

# Frontend: install & build
echo "🎨 Building frontend..."
cd "$FRONTEND_DIR"
npm install
npm run build

echo "✅ Deployment complete! Site is live at https://game.sovajewellers.in"
