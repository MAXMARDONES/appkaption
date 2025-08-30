# 🐳 KAPTION.LIVE - DOCKER SETUP

## 🚀 Quick Start (Un Solo Comando)

```bash
./start-docker.sh
```

## 🛠️ Manual Docker Commands

### **Development Mode:**
```bash
# Start everything
docker-compose -f docker-compose.dev.yml up --build

# Start in background
docker-compose -f docker-compose.dev.yml up --build -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop everything
docker-compose -f docker-compose.dev.yml down
```

### **Production Mode:**
```bash
# Start everything
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop everything
docker-compose down
```

## 📊 Health Checks

### **Automatic Health Checks:**
- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:3001/api/health

### **Manual Health Check:**
```bash
# Check frontend
curl http://localhost:5173

# Check backend
curl http://localhost:3001/api/health
```

## 🔧 Troubleshooting

### **Port Conflicts:**
```bash
# Kill existing processes
pkill -f "node" && pkill -f "vite"

# Or force kill specific ports
lsof -ti:5173 | xargs kill -9
lsof -ti:3001 | xargs kill -9
```

### **Docker Issues:**
```bash
# Clean Docker cache
docker system prune -a

# Rebuild from scratch
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml up --build --force-recreate
```

### **View Container Status:**
```bash
# List running containers
docker ps

# View specific service logs
docker-compose -f docker-compose.dev.yml logs frontend-dev
docker-compose -f docker-compose.dev.yml logs backend-dev
```

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐
│  Frontend       │    │  Backend        │
│  (Port 5173)    │◄──►│  (Port 3001)    │
│                 │    │                 │
│  • Master UI    │    │  • Azure SDK    │
│  • Mobile UI    │    │  • WebSocket    │
│  • Admin Panel  │    │  • Translation  │
│  • QR Codes     │    │    Optimizer    │
└─────────────────┘    └─────────────────┘
         │                       │
         └───────────────────────┘
              WebSocket Connection
```

## ✅ What Docker Provides

1. **🔄 Process Management:** No more port conflicts
2. **🔧 Environment Isolation:** Clean dependencies
3. **📦 Easy Deployment:** One command to rule them all
4. **🔍 Health Checks:** Automatic service monitoring
5. **📊 Logging:** Centralized log management
6. **🚀 Scalability:** Easy to scale services

## 🎯 Ready to Use

After running `./start-docker.sh`:

- **Admin Panel:** http://localhost:5173/admin
- **Test User:** `testuser@kaption.live` / `testuserpass`
- **Backend API:** http://localhost:3001/api/health
- **Real-time Translation:** Master → Mobile sessions
- **Cost Optimization:** 1 Azure instance = 1 language pair

## 🎉 Benefits

- **No more port conflicts** 🔄
- **Clean environment** 🧹  
- **Easy startup/shutdown** ⚡
- **Automatic restarts** 🔄
- **Health monitoring** 📊
- **Production ready** 🚀
