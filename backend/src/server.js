const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const redis = require('redis');
const winston = require('winston');
require('dotenv').config();

// Engine imports
const NeuralSignalEngine = require('./engines/NeuralSignalEngine');
const SignalPreprocessingEngine = require('./engines/SignalPreprocessingEngine');
const EmotionDetectionEngine = require('./engines/EmotionDetectionEngine');
const AttentionScoringEngine = require('./engines/AttentionScoringEngine');
const BrainStatePredictionEngine = require('./engines/BrainStatePredictionEngine');
const EventTriggerEngine = require('./engines/EventTriggerEngine');
const DeviceManagementEngine = require('./engines/DeviceManagementEngine');
const DataStorageEngine = require('./engines/DataStorageEngine');
const MLModelEngine = require('./engines/MLModelEngine');
const IntegrationAPIEngine = require('./engines/IntegrationAPIEngine');
const DashboardEngine = require('./engines/DashboardEngine');
const BillingEngine = require('./engines/BillingEngine');
const SecurityEngine = require('./engines/SecurityEngine');
const MultiTenantEngine = require('./engines/MultiTenantEngine');
const CollaborationEngine = require('./engines/CollaborationEngine');
const NeurofeedbackEngine = require('./engines/NeurofeedbackEngine');
const CognitiveGameEngine = require('./engines/CognitiveGameEngine');
const VRARIntegrationEngine = require('./engines/VRARIntegrationEngine');
const AnalyticsEngine = require('./engines/AnalyticsEngine');
const DataEnrichmentEngine = require('./engines/DataEnrichmentEngine');
const ComplianceEngine = require('./engines/ComplianceEngine');
const MarketplaceEngine = require('./engines/MarketplaceEngine');
const EventSimulationEngine = require('./engines/EventSimulationEngine');
const NotificationEngine = require('./engines/NotificationEngine');
const AIOrchestrationEngine = require('./engines/AIOrchestrationEngine');
const KnowledgeMemoryEngine = require('./engines/KnowledgeMemoryEngine');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Logger configuration
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'bci-platform' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Database connections
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const redisClient = redis.createClient({
  url: process.env.REDIS_URL
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Initialize all engines
const engines = {
  neuralSignal: new NeuralSignalEngine(db, redisClient, logger),
  signalPreprocessing: new SignalPreprocessingEngine(logger),
  emotionDetection: new EmotionDetectionEngine(logger),
  attentionScoring: new AttentionScoringEngine(logger),
  brainStatePrediction: new BrainStatePredictionEngine(logger),
  eventTrigger: new EventTriggerEngine(redisClient, logger),
  deviceManagement: new DeviceManagementEngine(db, logger),
  dataStorage: new DataStorageEngine(db, logger),
  mlModel: new MLModelEngine(logger),
  integrationAPI: new IntegrationAPIEngine(logger),
  dashboard: new DashboardEngine(db, logger),
  billing: new BillingEngine(db, logger),
  security: new SecurityEngine(db, logger),
  multiTenant: new MultiTenantEngine(db, logger),
  collaboration: new CollaborationEngine(io, logger),
  neurofeedback: new NeurofeedbackEngine(logger),
  cognitiveGame: new CognitiveGameEngine(logger),
  vrarIntegration: new VRARIntegrationEngine(logger),
  analytics: new AnalyticsEngine(db, logger),
  dataEnrichment: new DataEnrichmentEngine(logger),
  compliance: new ComplianceEngine(db, logger),
  marketplace: new MarketplaceEngine(db, logger),
  eventSimulation: new EventSimulationEngine(logger),
  notification: new NotificationEngine(logger),
  aiOrchestration: new AIOrchestrationEngine(engines, logger),
  knowledgeMemory: new KnowledgeMemoryEngine(db, logger)
};

// Store engines in app for route access
app.locals.engines = engines;
app.locals.db = db;
app.locals.redis = redisClient;
app.locals.logger = logger;

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    engines: Object.keys(engines).length,
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', require('./routes/auth')(engines));
app.use('/api/devices', authenticateToken, require('./routes/devices')(engines));
app.use('/api/signals', authenticateToken, require('./routes/signals')(engines));
app.use('/api/metrics', authenticateToken, require('./routes/metrics')(engines));
app.use('/api/events', authenticateToken, require('./routes/events')(engines));
app.use('/api/analytics', authenticateToken, require('./routes/analytics')(engines));
app.use('/api/billing', authenticateToken, require('./routes/billing')(engines));
app.use('/api/models', authenticateToken, require('./routes/models')(engines));
app.use('/api/collaboration', authenticateToken, require('./routes/collaboration')(engines));
app.use('/api/feedback', authenticateToken, require('./routes/feedback')(engines));
app.use('/api/games', authenticateToken, require('./routes/games')(engines));
app.use('/api/vrar', authenticateToken, require('./routes/vrar')(engines));
app.use('/api/marketplace', authenticateToken, require('./routes/marketplace')(engines));
app.use('/api/notifications', authenticateToken, require('./routes/notifications')(engines));
app.use('/api/compliance', authenticateToken, require('./routes/compliance')(engines));

// Socket.IO connection handling
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    socket.tenantId = decoded.tenantId;
    next();
  } catch (err) {
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  logger.info(`User ${socket.userId} connected to tenant ${socket.tenantId}`);
  
  // Join user to their tenant room
  socket.join(`tenant_${socket.tenantId}`);
  
  // Handle real-time signal streaming
  socket.on('stream_signals', async (data) => {
    try {
      await engines.neuralSignal.processSignalStream(socket, data);
    } catch (error) {
      logger.error('Signal streaming error:', error);
      socket.emit('error', { message: 'Signal processing failed' });
    }
  });

  // Handle collaboration sessions
  socket.on('join_session', (sessionId) => {
    socket.join(`session_${sessionId}`);
    engines.collaboration.handleUserJoin(socket, sessionId);
  });

  socket.on('leave_session', (sessionId) => {
    socket.leave(`session_${sessionId}`);
    engines.collaboration.handleUserLeave(socket, sessionId);
  });

  // Handle real-time metrics requests
  socket.on('get_metrics', async () => {
    try {
      const metrics = await engines.analytics.getRealTimeMetrics(socket.userId);
      socket.emit('metrics_update', metrics);
    } catch (error) {
      logger.error('Metrics fetch error:', error);
    }
  });

  socket.on('disconnect', () => {
    logger.info(`User ${socket.userId} disconnected`);
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Initialize database tables
async function initializeDatabase() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        plan VARCHAR(50) DEFAULT 'starter',
        credits INTEGER DEFAULT 1000,
        settings JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID REFERENCES tenants(id),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'developer',
        permissions JSONB DEFAULT '[]',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS devices (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID REFERENCES tenants(id),
        user_id UUID REFERENCES users(id),
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        manufacturer VARCHAR(100),
        model VARCHAR(100),
        status VARCHAR(50) DEFAULT 'active',
        calibration_data JSONB DEFAULT '{}',
        settings JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID REFERENCES tenants(id),
        user_id UUID REFERENCES users(id),
        device_id UUID REFERENCES devices(id),
        name VARCHAR(255),
        type VARCHAR(100) DEFAULT 'monitoring',
        status VARCHAR(50) DEFAULT 'active',
        settings JSONB DEFAULT '{}',
        started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ended_at TIMESTAMP,
        metadata JSONB DEFAULT '{}'
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS neural_signals (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id UUID REFERENCES sessions(id),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        channel_data JSONB NOT NULL,
        metadata JSONB DEFAULT '{}'
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS metrics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id UUID REFERENCES sessions(id),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        emotion_scores JSONB,
        attention_score DECIMAL(5,2),
        cognitive_metrics JSONB,
        brain_state VARCHAR(100),
        confidence DECIMAL(5,2)
      );
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID REFERENCES tenants(id),
        session_id UUID REFERENCES sessions(id),
        type VARCHAR(100) NOT NULL,
        trigger_condition JSONB,
        action_taken JSONB,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'triggered'
      );
    `);

    logger.info('Database initialized successfully');
  } catch (error) {
    logger.error('Database initialization failed:', error);
    process.exit(1);
  }
}

// Start server
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    // Connect to Redis
    await redisClient.connect();
    logger.info('Connected to Redis');

    // Initialize database
    await initializeDatabase();

    // Start server
    server.listen(PORT, () => {
      logger.info(`BCI Platform server running on port ${PORT}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    db.end();
    redisClient.quit();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    db.end();
    redisClient.quit();
    process.exit(0);
  });
});

startServer();

module.exports = { app, server, io, engines };