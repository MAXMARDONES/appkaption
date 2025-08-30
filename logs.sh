#!/bin/bash

echo "🎯 KAPTION.LIVE LOGS DASHBOARD"
echo "=============================="

case "$1" in
    "all"|"")
        echo "📊 VIEWING ALL LOGS (LIVE):"
        echo ""
        docker-compose -f docker-compose.dev.yml logs -f
        ;;
    "frontend"|"f")
        echo "🎨 FRONTEND LOGS:"
        echo ""
        docker-compose -f docker-compose.dev.yml logs -f frontend-dev
        ;;
    "backend"|"b")
        echo "⚙️  BACKEND LOGS:"
        echo ""
        docker-compose -f docker-compose.dev.yml logs -f backend-dev
        ;;
    "status"|"s")
        echo "📊 SERVICE STATUS:"
        echo ""
        docker-compose -f docker-compose.dev.yml ps
        echo ""
        echo "🔍 QUICK HEALTH CHECK:"
        if curl -s http://localhost:5173 >/dev/null 2>&1; then
            echo "✅ Frontend: http://localhost:5173"
        else
            echo "❌ Frontend: DOWN"
        fi
        
        if curl -s http://localhost:3001/api/health >/dev/null 2>&1; then
            echo "✅ Backend: http://localhost:3001"
        else
            echo "❌ Backend: DOWN"
        fi
        ;;
    "help"|"h")
        echo "📚 AVAILABLE COMMANDS:"
        echo ""
        echo "./logs.sh all      - View all logs (default)"
        echo "./logs.sh frontend - View only frontend logs"
        echo "./logs.sh backend  - View only backend logs"
        echo "./logs.sh status   - Check service status"
        echo "./logs.sh help     - Show this help"
        echo ""
        echo "SHORTCUTS:"
        echo "./logs.sh f        - Frontend logs"
        echo "./logs.sh b        - Backend logs"
        echo "./logs.sh s        - Status check"
        ;;
    *)
        echo "❌ Unknown command: $1"
        echo "Use './logs.sh help' for available commands"
        ;;
esac
