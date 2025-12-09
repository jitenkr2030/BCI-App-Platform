#!/bin/bash

# BCI Platform Start Script
# This script starts all the BCI Platform services

set -e

echo "🧠 Starting BCI Platform Services"
echo "================================="

# Check if we're in the right directory
if [ ! -f "deployment/docker-compose.yml" ]; then
    echo "❌ Please run this script from the project root directory"
    exit 1
fi

# Change to deployment directory
cd deployment

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

echo "🐳 Starting Docker containers..."

# Start all services
if command -v docker-compose &> /dev/null; then
    docker-compose up -d
else
    docker compose up -d
fi

echo ""
echo "⏳ Waiting for services to start..."
sleep 10

# Check service status
echo ""
echo "📊 Checking service status..."

# Check backend
if curl -f -s http://localhost:3001/api/health &> /dev/null; then
    echo "✅ Backend API: Running on port 3001"
else
    echo "❌ Backend API: Not responding"
fi

# Check frontend
if curl -f -s http://localhost:3000 &> /dev/null; then
    echo "✅ Frontend Dashboard: Running on port 3000"
else
    echo "❌ Frontend Dashboard: Not responding"
fi

# Check databases
if nc -z localhost 5432 2>/dev/null; then
    echo "✅ PostgreSQL: Running on port 5432"
else
    echo "❌ PostgreSQL: Not responding"
fi

if nc -z localhost 6379 2>/dev/null; then
    echo "✅ Redis: Running on port 6379"
else
    echo "❌ Redis: Not responding"
fi

if nc -z localhost 8086 2>/dev/null; then
    echo "✅ InfluxDB: Running on port 8086"
else
    echo "❌ InfluxDB: Not responding"
fi

echo ""
echo "🎉 BCI Platform is starting up!"
echo ""
echo "Access URLs:"
echo "📱 Frontend Dashboard: http://localhost:3000"
echo "🔧 Backend API: http://localhost:3001"
echo "📊 InfluxDB UI: http://localhost:8086"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop services: ./scripts/stop.sh"