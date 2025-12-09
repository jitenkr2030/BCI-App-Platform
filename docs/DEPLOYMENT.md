# 🚀 BCI Platform Installation & Deployment Guide

## Prerequisites

- **Docker & Docker Compose** (Latest stable version)
- **Node.js 18+** (for development)
- **Git** (for cloning repository)
- **4GB RAM minimum** (8GB recommended)
- **10GB disk space** (for Docker images and data)

## Quick Deployment

### 1. Clone Repository
```bash
git clone <repository-url>
cd bci-platform
```

### 2. Environment Setup
```bash
# Copy environment template
cp .env.example .env

# Edit configuration (required for production)
nano .env
```

**Required Environment Variables:**
```env
# Database
DATABASE_URL=postgresql://bci_user:bci_password@localhost:5432/bci_platform
REDIS_URL=redis://localhost:6379
INFLUXDB_URL=http://localhost:8086

# Security
JWT_SECRET=your_super_secret_jwt_key_change_in_production
ENCRYPTION_KEY=your_32_character_encryption_key

# Server
PORT=3001
NODE_ENV=production

# Billing (Optional)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
```

### 3. Start Platform
```bash
# Start all services
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f api
```

### 4. Access Platform
- **Web Application**: http://localhost:3000
- **API Documentation**: http://localhost:3001/docs
- **Health Check**: http://localhost:3001/health

## Development Setup

### Local Development
```bash
# Install dependencies
npm run install-all

# Start database services
docker-compose up -d db redis influxdb

# Start backend (terminal 1)
npm run server

# Start frontend (terminal 2)
npm run client
```

### Database Setup
```bash
# Initialize database schema
npm run migrate

# Seed demo data (optional)
npm run seed
```

## Production Deployment

### AWS Deployment

#### 1. EC2 Instance Setup
```bash
# Launch Ubuntu 22.04 EC2 instance
# t3.medium or larger recommended

# Install Docker
sudo apt update
sudo apt install docker.io docker-compose -y
sudo usermod -aG docker ubuntu

# Clone repository
git clone <repository-url>
cd bci-platform
```

#### 2. Environment Configuration
```bash
# Create production environment file
cp .env.example .env.production

# Edit for production values
nano .env.production
```

**Production Environment Variables:**
```env
DATABASE_URL=postgresql://bci_user:secure_password@your-rds-endpoint:5432/bci_platform
REDIS_URL=redis://your-elasticache-endpoint:6379
INFLUXDB_URL=http://your-influxdb-endpoint:8086
JWT_SECRET=your_very_secure_jwt_secret_for_production
ENCRYPTION_KEY=your_32_character_encryption_key_for_prod
NODE_ENV=production
```

#### 3. SSL/TLS Setup
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

#### 4. Production Deployment
```bash
# Use production compose file
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Or build optimized images
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
```

### Google Cloud Platform

#### 1. Cloud SQL Setup
```bash
# Create Cloud SQL instance
gcloud sql instances create bci-platform-db \
    --database-version=POSTGRES_15 \
    --tier=db-custom-2-4096 \
    --region=us-central1

# Create database
gcloud sql databases create bci_platform --instance=bci-platform-db

# Create user
gcloud sql users create bci_user --instance=bci-platform-db --password=secure_password
```

#### 2. Memorystore Setup
```bash
# Create Redis instance
gcloud redis instances create bci-platform-redis \
    --size=1 \
    --region=us-central1 \
    --redis-version=redis_7_0

# Create InfluxDB Cloud instance or use Cloud Monitoring
```

#### 3. App Engine Deployment
```yaml
# app.yaml
runtime: nodejs18

env_variables:
  DATABASE_URL: "postgresql://bci_user:password@/bci_platform?host=/cloudsql/project:region:bci-platform-db"
  REDIS_URL: "redis://your-memorystore-endpoint:6379"
  INFLUXDB_URL: "http://your-influxdb-endpoint:8086"

beta_settings:
  cloud_sql_instances: "project:region:bci-platform-db"
```

## Monitoring & Maintenance

### Health Monitoring
```bash
# Check all services
docker-compose ps

# Monitor resource usage
docker stats

# View application logs
docker-compose logs -f api
docker-compose logs -f client

# Database monitoring
docker exec -it bci-platform-db psql -U bci_user -d bci_platform -c "SELECT * FROM pg_stat_activity;"
```

### Backup & Recovery
```bash
# Database backup
docker exec bci-platform-db pg_dump -U bci_user bci_platform > backup_$(date +%Y%m%d).sql

# Redis backup
docker exec bci-platform-redis redis-cli BGSAVE

# Restore from backup
docker exec -i bci-platform-db psql -U bci_user bci_platform < backup_20231209.sql
```

### Updates & Scaling
```bash
# Update platform
git pull origin main
docker-compose down
docker-compose build
docker-compose up -d

# Scale API instances
docker-compose up -d --scale api=3

# Update database schema (if needed)
npm run migrate
```

## Security Checklist

- [ ] Change default passwords
- [ ] Use strong JWT secrets (32+ characters)
- [ ] Enable SSL/TLS certificates
- [ ] Configure firewall rules
- [ ] Enable audit logging
- [ ] Regular security updates
- [ ] Database encryption at rest
- [ ] Network segmentation
- [ ] Access control policies
- [ ] Regular backups

## Troubleshooting

### Common Issues

#### 1. Database Connection Errors
```bash
# Check database status
docker exec bci-platform-db pg_isready -U bci_user

# Check connection string
docker exec bci-platform-db psql -U bci_user -d bci_platform -c "SELECT version();"
```

#### 2. Redis Connection Issues
```bash
# Test Redis connection
docker exec bci-platform-redis redis-cli ping

# Check Redis logs
docker logs bci-platform-redis
```

#### 3. API Service Errors
```bash
# Check API health
curl http://localhost:3001/health

# View API logs
docker logs bci-platform-api

# Check environment variables
docker exec bci-platform-api env | grep DATABASE_URL
```

#### 4. Frontend Not Loading
```bash
# Check client logs
docker logs bci-platform-client

# Test nginx configuration
docker exec bci-platform-nginx nginx -t

# Check network connectivity
docker network ls
docker network inspect bci-platform_bci-network
```

### Performance Optimization

#### 1. Database Optimization
```sql
-- Create indexes for better performance
CREATE INDEX idx_devices_tenant_id ON devices(tenant_id);
CREATE INDEX idx_sessions_device_id ON sessions(device_id);
CREATE INDEX idx_neural_signals_session_id ON neural_signals(session_id);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM devices WHERE tenant_id = 'tenant_id';
```

#### 2. Redis Optimization
```bash
# Monitor Redis memory usage
docker exec bci-platform-redis redis-cli info memory

# Configure Redis persistence
# Add to docker-compose.yml environment:
# REDIS_APPENDONLY yes
```

#### 3. Application Scaling
```yaml
# docker-compose.scale.yml
version: '3.8'
services:
  api:
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 1G
        reservations:
          memory: 512M
```

## Support

For deployment support:
- **Documentation**: https://docs.bci-platform.com
- **GitHub Issues**: https://github.com/bci-platform/issues
- **Discord Community**: https://discord.gg/bci-platform
- **Email**: support@bci-platform.com

---

**Ready to deploy your BCI platform? Follow this guide and you'll be running in minutes!** 🚀