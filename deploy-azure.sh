#!/bin/bash

echo "🚀 KAPTION.LIVE - AZURE DEPLOYMENT SCRIPT"
echo "=========================================="

# Configuration
RESOURCE_GROUP="kaption-rg"
LOCATION="eastus"
ACR_NAME="kaptionregistry"
APP_SERVICE_PLAN="kaption-plan"
WEB_APP_NAME="kaption-live-app"
IMAGE_NAME="kaption:latest"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Azure CLI is installed
if ! command -v az &> /dev/null; then
    print_error "Azure CLI is not installed. Please install it first."
    exit 1
fi

# Check if user is logged in to Azure
print_status "Checking Azure login status..."
if ! az account show &> /dev/null; then
    print_warning "Not logged in to Azure. Please run 'az login' first."
    exit 1
fi

print_success "Azure CLI ready"

# Step 1: Create Resource Group
print_status "Creating resource group: $RESOURCE_GROUP"
if az group create --name $RESOURCE_GROUP --location $LOCATION --output none; then
    print_success "Resource group created or already exists"
else
    print_error "Failed to create resource group"
    exit 1
fi

# Step 2: Create Container Registry
print_status "Creating Azure Container Registry: $ACR_NAME"
if az acr create \
    --resource-group $RESOURCE_GROUP \
    --name $ACR_NAME \
    --sku Basic \
    --admin-enabled true \
    --output none; then
    print_success "Container Registry created or already exists"
else
    print_error "Failed to create Container Registry"
    exit 1
fi

# Step 3: Login to ACR
print_status "Logging in to Azure Container Registry..."
if az acr login --name $ACR_NAME; then
    print_success "Logged in to ACR"
else
    print_error "Failed to login to ACR"
    exit 1
fi

# Step 4: Build Docker image
print_status "Building production Docker image..."
FULL_IMAGE_NAME="$ACR_NAME.azurecr.io/$IMAGE_NAME"

if docker build -f Dockerfile.production -t $FULL_IMAGE_NAME .; then
    print_success "Docker image built successfully"
else
    print_error "Failed to build Docker image"
    exit 1
fi

# Step 5: Push Docker image
print_status "Pushing Docker image to ACR..."
if docker push $FULL_IMAGE_NAME; then
    print_success "Docker image pushed successfully"
else
    print_error "Failed to push Docker image"
    exit 1
fi

# Step 6: Create App Service Plan
print_status "Creating App Service Plan: $APP_SERVICE_PLAN"
if az appservice plan create \
    --name $APP_SERVICE_PLAN \
    --resource-group $RESOURCE_GROUP \
    --sku B1 \
    --is-linux \
    --output none; then
    print_success "App Service Plan created or already exists"
else
    print_error "Failed to create App Service Plan"
    exit 1
fi

# Step 7: Create Web App
print_status "Creating Web App: $WEB_APP_NAME"
if az webapp create \
    --resource-group $RESOURCE_GROUP \
    --plan $APP_SERVICE_PLAN \
    --name $WEB_APP_NAME \
    --deployment-container-image-name $FULL_IMAGE_NAME \
    --output none; then
    print_success "Web App created or already exists"
else
    print_error "Failed to create Web App"
    exit 1
fi

# Step 8: Configure ACR credentials for Web App
print_status "Configuring container registry credentials..."
ACR_USERNAME=$(az acr credential show --name $ACR_NAME --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name $ACR_NAME --query passwords[0].value -o tsv)

az webapp config container set \
    --name $WEB_APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --docker-custom-image-name $FULL_IMAGE_NAME \
    --docker-registry-server-url https://$ACR_NAME.azurecr.io \
    --docker-registry-server-user $ACR_USERNAME \
    --docker-registry-server-password $ACR_PASSWORD \
    --output none

print_success "Container registry credentials configured"

# Step 9: Environment Variables Setup
print_warning "IMPORTANT: You need to configure environment variables!"
echo ""
echo "Run the following command with your actual values:"
echo ""
echo "az webapp config appsettings set \\"
echo "  --resource-group $RESOURCE_GROUP \\"
echo "  --name $WEB_APP_NAME \\"
echo "  --settings \\"
echo "    AZURE_SPEECH_KEY=\"[YOUR_AZURE_SPEECH_KEY]\" \\"
echo "    AZURE_SPEECH_KEY_2=\"[YOUR_AZURE_SPEECH_KEY_2]\" \\"
echo "    AZURE_SPEECH_REGION=\"eastus\" \\"
echo "    AZURE_SPEECH_ENDPOINT=\"https://eastus.api.cognitive.microsoft.com/\" \\"
echo "    VITE_SUPABASE_URL=\"[YOUR_SUPABASE_URL]\" \\"
echo "    VITE_SUPABASE_ANON_KEY=\"[YOUR_SUPABASE_ANON_KEY]\" \\"
echo "    SUPABASE_SERVICE_ROLE_KEY=\"[YOUR_SUPABASE_SERVICE_KEY]\" \\"
echo "    STRIPE_SECRET_KEY=\"[YOUR_STRIPE_SECRET_KEY]\" \\"
echo "    VITE_STRIPE_PUBLISHABLE_KEY=\"[YOUR_STRIPE_PUBLISHABLE_KEY]\" \\"
echo "    STRIPE_WEBHOOK_SECRET=\"[YOUR_STRIPE_WEBHOOK_SECRET]\" \\"
echo "    JWT_SECRET=\"\$(openssl rand -base64 32)\" \\"
echo "    NODE_ENV=\"production\" \\"
echo "    PORT=\"80\" \\"
echo "    WEBSITES_PORT=\"80\" \\"
echo "    VITE_APP_URL=\"https://$WEB_APP_NAME.azurewebsites.net\""
echo ""

# Step 10: Final status
print_success "Deployment completed!"
echo ""
echo "🎯 Your app will be available at:"
echo "   https://$WEB_APP_NAME.azurewebsites.net"
echo ""
echo "🔧 Next steps:"
echo "   1. Configure environment variables (see above)"
echo "   2. Wait 2-3 minutes for the app to start"
echo "   3. Test the health endpoint: https://$WEB_APP_NAME.azurewebsites.net/api/health"
echo "   4. Access admin panel: https://$WEB_APP_NAME.azurewebsites.net/admin"
echo ""
echo "📊 Monitor deployment:"
echo "   az webapp log tail --name $WEB_APP_NAME --resource-group $RESOURCE_GROUP"
echo ""
print_success "Happy translating! 🎊"
