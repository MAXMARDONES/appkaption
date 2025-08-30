#!/bin/bash

echo "🎯 KAPTION.LIVE - LIVE LOGS MONITOR"
echo "==================================="
echo "✅ Frontend: http://localhost:5173"
echo "✅ Backend: http://localhost:3001"
echo "==================================="
echo ""

# Start watching all logs with colors and timestamps
docker-compose -f docker-compose.dev.yml logs -f --tail=50
