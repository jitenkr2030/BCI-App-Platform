#!/bin/bash

# BCI Platform Stop Script
# This script stops all the BCI Platform services

set -e

echo "🧠 Stopping BCI Platform Services"
echo "================================="

# Check if we're in the right directory
if [ ! -f "deployment/docker-compose.yml" ]; then
    echo "❌ Please run this script from the project root directory"
    exit 1
fi

# Change to deployment directory
cd deployment

echo "🐳 Stopping Docker containers..."

# Stop all services
if command -v docker-compose &> /dev/null; then
    docker-compose down
else
    docker compose down
fi

echo ""
echo "✅ All BCI Platform services stopped"
echo ""
echo "To restart: ./scripts/start.sh"
echo "To remove data volumes: docker-compose down -v"