#!/bin/bash

echo "🐳 Starting Kaption.live with Docker..."

# Kill any existing processes
echo "🔄 Cleaning up existing processes..."
pkill -f "node" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true
docker-compose -f docker-compose.dev.yml down 2>/dev/null || true

# Wait a moment
sleep 2

# Start with Docker Compose
echo "🚀 Starting services with Docker Compose..."
docker-compose -f docker-compose.dev.yml up --build -d

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 10

# Health check
echo "🔍 Health Check:"

# Check frontend
if curl -s http://localhost:5173 >/dev/null 2>&1; then
    echo "✅ Frontend: http://localhost:5173"
else
    echo "❌ Frontend: FAILED"
fi

# Check backend
if curl -s http://localhost:3001/api/health >/dev/null 2>&1; then
    echo "✅ Backend: http://localhost:3001"
else
    echo "❌ Backend: FAILED"
fi

echo ""
echo "🎯 Kaption.live is ready!"
echo "📱 Master Session: http://localhost:5173/admin"
echo "🔍 Backend Status: http://localhost:3001/api/health"
echo ""
echo "To stop: docker-compose -f docker-compose.dev.yml down"
echo "To view logs: docker-compose -f docker-compose.dev.yml logs -f"
