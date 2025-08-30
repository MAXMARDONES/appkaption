# 🚀 KAPTION.LIVE - AZURE DEPLOYMENT GUIDE

## 📋 Prerequisites

1. **Azure Account** with active subscription
2. **Azure CLI** installed locally
3. **Docker** installed locally
4. **GitHub Repository:** https://github.com/MAXMARDONES/appkaption.git

## 🏗️ Azure Resources Required

### 1. **Azure Container Registry (ACR)**
```bash
# Create resource group
az group create --name kaption-rg --location eastus

# Create container registry
az acr create --resource-group kaption-rg --name kaptionregistry --sku Basic --admin-enabled true
```

### 2. **Azure Container Instances (ACI)**
```bash
# Get ACR credentials
az acr credential show --name kaptionregistry

# Create container instance
az container create \
  --resource-group kaption-rg \
  --name kaption-app \
  --image kaptionregistry.azurecr.io/kaption:latest \
  --registry-login-server kaptionregistry.azurecr.io \
  --registry-username [ACR_USERNAME] \
  --registry-password [ACR_PASSWORD] \
  --dns-name-label kaption-live \
  --ports 80 443 \
  --environment-variables \
    AZURE_SPEECH_KEY="[YOUR_AZURE_SPEECH_KEY]" \
    AZURE_SPEECH_KEY_2="[YOUR_AZURE_SPEECH_KEY_2]" \
    AZURE_SPEECH_REGION="eastus" \
    AZURE_SPEECH_ENDPOINT="https://eastus.api.cognitive.microsoft.com/" \
    VITE_SUPABASE_URL="[YOUR_SUPABASE_URL]" \
    VITE_SUPABASE_ANON_KEY="[YOUR_SUPABASE_ANON_KEY]" \
    SUPABASE_SERVICE_ROLE_KEY="[YOUR_SUPABASE_SERVICE_KEY]" \
    STRIPE_SECRET_KEY="[YOUR_STRIPE_SECRET_KEY]" \
    VITE_STRIPE_PUBLISHABLE_KEY="[YOUR_STRIPE_PUBLISHABLE_KEY]" \
    STRIPE_WEBHOOK_SECRET="[YOUR_STRIPE_WEBHOOK_SECRET]" \
    JWT_SECRET="[GENERATE_RANDOM_JWT_SECRET]" \
    NODE_ENV="production" \
    PORT="80"
```

## 🐳 Docker Production Setup

### 1. **Create Production Dockerfile**
```dockerfile
# Dockerfile.production
FROM node:20-alpine AS frontend-builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM node:20-alpine AS backend-builder

WORKDIR /app
COPY server/package*.json ./
RUN npm ci --only=production
COPY server/ .

FROM node:20-alpine AS production

WORKDIR /app

# Install nginx for serving frontend
RUN apk add --no-cache nginx

# Copy backend
COPY --from=backend-builder /app ./backend

# Copy frontend build
COPY --from=frontend-builder /app/dist ./frontend

# Create nginx config
RUN echo 'server { \
    listen 80; \
    location / { \
        root /app/frontend; \
        try_files $uri $uri/ /index.html; \
    } \
    location /api/ { \
        proxy_pass http://localhost:3001; \
        proxy_http_version 1.1; \
        proxy_set_header Upgrade $http_upgrade; \
        proxy_set_header Connection "upgrade"; \
        proxy_set_header Host $host; \
        proxy_cache_bypass $http_upgrade; \
    } \
    location /socket.io/ { \
        proxy_pass http://localhost:3001; \
        proxy_http_version 1.1; \
        proxy_set_header Upgrade $http_upgrade; \
        proxy_set_header Connection "upgrade"; \
        proxy_set_header Host $host; \
        proxy_cache_bypass $http_upgrade; \
    } \
}' > /etc/nginx/http.d/default.conf

# Start script
RUN echo '#!/bin/sh \
cd /app/backend && node index.js & \
nginx -g "daemon off;"' > /start.sh && chmod +x /start.sh

EXPOSE 80
CMD ["/start.sh"]
```

### 2. **Build and Push Docker Image**
```bash
# Login to ACR
az acr login --name kaptionregistry

# Build production image
docker build -f Dockerfile.production -t kaptionregistry.azurecr.io/kaption:latest .

# Push to ACR
docker push kaptionregistry.azurecr.io/kaption:latest
```

## 🌐 Alternative: Azure App Service (Recommended)

### 1. **Create App Service Plan**
```bash
az appservice plan create \
  --name kaption-plan \
  --resource-group kaption-rg \
  --sku B1 \
  --is-linux
```

### 2. **Create Web App**
```bash
az webapp create \
  --resource-group kaption-rg \
  --plan kaption-plan \
  --name kaption-live-app \
  --deployment-container-image-name kaptionregistry.azurecr.io/kaption:latest
```

### 3. **Configure App Settings**
```bash
az webapp config appsettings set \
  --resource-group kaption-rg \
  --name kaption-live-app \
  --settings \
    AZURE_SPEECH_KEY="[YOUR_AZURE_SPEECH_KEY]" \
    AZURE_SPEECH_KEY_2="[YOUR_AZURE_SPEECH_KEY_2]" \
    AZURE_SPEECH_REGION="eastus" \
    AZURE_SPEECH_ENDPOINT="https://eastus.api.cognitive.microsoft.com/" \
    VITE_SUPABASE_URL="[YOUR_SUPABASE_URL]" \
    VITE_SUPABASE_ANON_KEY="[YOUR_SUPABASE_ANON_KEY]" \
    SUPABASE_SERVICE_ROLE_KEY="[YOUR_SUPABASE_SERVICE_KEY]" \
    STRIPE_SECRET_KEY="[YOUR_STRIPE_SECRET_KEY]" \
    VITE_STRIPE_PUBLISHABLE_KEY="[YOUR_STRIPE_PUBLISHABLE_KEY]" \
    STRIPE_WEBHOOK_SECRET="[YOUR_STRIPE_WEBHOOK_SECRET]" \
    JWT_SECRET="$(openssl rand -base64 32)" \
    NODE_ENV="production" \
    PORT="80" \
    WEBSITES_PORT="80"
```

## 🔧 Environment Variables Guide

### **Required Azure Speech Service:**
- `AZURE_SPEECH_KEY`: Primary key from Azure Speech Service
- `AZURE_SPEECH_KEY_2`: Secondary key (backup)
- `AZURE_SPEECH_REGION`: Region where service is deployed (e.g., "eastus")
- `AZURE_SPEECH_ENDPOINT`: Full endpoint URL

### **Required Supabase:**
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anonymous public key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (server-side)

### **Required Stripe:**
- `STRIPE_SECRET_KEY`: Stripe secret key (sk_...)
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key (pk_...)
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook endpoint secret

### **System:**
- `JWT_SECRET`: Random 32+ character secret for JWT tokens
- `NODE_ENV`: Set to "production"
- `PORT`: Set to "80" for Azure
- `VITE_APP_URL`: Your Azure app URL (e.g., https://kaption-live-app.azurewebsites.net)

## 🚀 Quick Deploy Commands

### **Option 1: Container Instances (Simple)**
```bash
# 1. Create resources
az group create --name kaption-rg --location eastus
az acr create --resource-group kaption-rg --name kaptionregistry --sku Basic --admin-enabled true

# 2. Build and push
az acr login --name kaptionregistry
docker build -f Dockerfile.production -t kaptionregistry.azurecr.io/kaption:latest .
docker push kaptionregistry.azurecr.io/kaption:latest

# 3. Deploy
az container create \
  --resource-group kaption-rg \
  --name kaption-app \
  --image kaptionregistry.azurecr.io/kaption:latest \
  --registry-login-server kaptionregistry.azurecr.io \
  --registry-username $(az acr credential show --name kaptionregistry --query username -o tsv) \
  --registry-password $(az acr credential show --name kaptionregistry --query passwords[0].value -o tsv) \
  --dns-name-label kaption-live \
  --ports 80 \
  --environment-variables [ADD_YOUR_ENV_VARS_HERE]
```

### **Option 2: App Service (Recommended)**
```bash
# 1. Create resources
az group create --name kaption-rg --location eastus
az acr create --resource-group kaption-rg --name kaptionregistry --sku Basic --admin-enabled true
az appservice plan create --name kaption-plan --resource-group kaption-rg --sku B1 --is-linux

# 2. Build and push
az acr login --name kaptionregistry
docker build -f Dockerfile.production -t kaptionregistry.azurecr.io/kaption:latest .
docker push kaptionregistry.azurecr.io/kaption:latest

# 3. Deploy
az webapp create \
  --resource-group kaption-rg \
  --plan kaption-plan \
  --name kaption-live-app \
  --deployment-container-image-name kaptionregistry.azurecr.io/kaption:latest

# 4. Configure
az webapp config appsettings set \
  --resource-group kaption-rg \
  --name kaption-live-app \
  --settings [ADD_YOUR_ENV_VARS_HERE]
```

## 🔍 Post-Deployment Verification

### **Health Checks:**
- **Frontend:** https://[your-app-name].azurewebsites.net
- **Backend API:** https://[your-app-name].azurewebsites.net/api/health
- **WebSocket:** Check browser console for socket connections

### **Test Flow:**
1. **Admin Panel:** `/admin` - Create a session
2. **Master Session:** `/master/[session-code]` - Start recording
3. **Mobile Session:** `/mobile/[session-code]` - Join and select language
4. **QR Code:** Scan and test mobile flow

## 💰 Cost Optimization

### **Azure Resources:**
- **App Service B1:** ~$13/month
- **Container Registry Basic:** ~$5/month
- **Azure Speech Service:** Pay-per-use
- **Total estimated:** $20-50/month depending on usage

### **Scaling:**
- **App Service:** Can scale up/down based on traffic
- **Container Instances:** Pay only when running
- **Speech Service:** Optimized with 1 instance per language pair

## 🔧 Troubleshooting

### **Common Issues:**
1. **WebSocket not working:** Ensure WEBSITES_PORT is set to 80
2. **Environment variables:** Check all required vars are set
3. **CORS issues:** Update VITE_APP_URL to match your Azure domain
4. **Database connection:** Verify Supabase URLs and keys

### **Logs:**
```bash
# View App Service logs
az webapp log tail --name kaption-live-app --resource-group kaption-rg

# View Container Instance logs
az container logs --resource-group kaption-rg --name kaption-app
```

## ✅ Final Checklist

- [ ] Azure resources created
- [ ] Docker image built and pushed to ACR
- [ ] All environment variables configured
- [ ] App deployed and accessible
- [ ] Health checks passing
- [ ] WebSocket connections working
- [ ] Audio streaming functional
- [ ] Database operations working
- [ ] Payment integration tested

## 🎯 Your App Will Be Available At:

**App Service:** `https://kaption-live-app.azurewebsites.net`  
**Container Instance:** `https://kaption-live.eastus.azurecontainer.io`

**Ready for production with real-time speech translation!** 🎊
