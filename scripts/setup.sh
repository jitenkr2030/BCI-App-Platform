#!/bin/bash

# BCI Platform Setup Script
# This script sets up the development environment for the BCI Platform

set -e

echo "🧠 Setting up BCI Platform Development Environment"
echo "================================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Docker and Docker Compose are installed"

# Create necessary directories
echo "📁 Creating necessary directories..."
mkdir -p logs
mkdir -p tmp

# Set up environment files
echo "⚙️  Setting up environment configuration..."
if [ ! -f deployment/.env ]; then
    cp deployment/.env.example deployment/.env 2>/dev/null || echo "⚠️  .env.example not found, creating default .env"
    cat > deployment/.env << 'EOF'
# Database Configuration
DATABASE_URL=postgresql://bci_user:bci_password@db:5432/bci_platform
REDIS_URL=redis://redis:6379
INFLUXDB_URL=http://influxdb:8086
INFLUXDB_TOKEN=demo_token_12345

# Server Configuration
PORT=3001
NODE_ENV=production
JWT_SECRET=demo_jwt_secret_key_12345
JWT_EXPIRES_IN=24h

# Security
ENCRYPTION_KEY=demo_encryption_key_123456789012
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# BCI Device Configuration
MAX_DEVICES_PER_TENANT=10
SIGNAL_SAMPLING_RATE=256
SIGNAL_BUFFER_SIZE=1000

# ML Model Configuration
MODEL_INFERENCE_TIMEOUT=5000
MAX_CONCURRENT_INFERENCES=100
MODEL_CACHE_SIZE=50

# Billing Configuration
DEFAULT_CREDITS=1000
CREDIT_COST_PER_DEVICE_MINUTE=0.01
CREDIT_COST_PER_API_CALL=0.001

# External APIs
WEBHOOK_SECRET=demo_webhook_secret_12345
STRIPE_SECRET_KEY=sk_test_demo_stripe_key
STRIPE_WEBHOOK_SECRET=whsec_demo_webhook_secret

# Logging
LOG_LEVEL=info
LOG_FILE=logs/bci-platform.log
EOF
    echo "✅ Created deployment/.env with default configuration"
else
    echo "✅ Environment file already exists"
fi

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
if [ ! -d node_modules ]; then
    npm install
    echo "✅ Backend dependencies installed"
else
    echo "✅ Backend dependencies already installed"
fi

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd ../frontend
if [ ! -d node_modules ]; then
    npm install
    echo "✅ Frontend dependencies installed"
else
    echo "✅ Frontend dependencies already installed"
fi

cd ..

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Next steps:"
echo "1. Start the platform: ./scripts/start.sh"
echo "2. Run tests: python3 tests/bci_platform_test_simple.py"
echo "3. Access the dashboard: http://localhost:3000"
echo ""
echo "For more information, see README.md"