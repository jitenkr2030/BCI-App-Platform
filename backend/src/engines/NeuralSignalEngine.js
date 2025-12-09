const { v4: uuidv4 } = require('uuid');

class NeuralSignalEngine {
  constructor(db, redisClient, logger) {
    this.db = db;
    this.redis = redisClient;
    this.logger = logger;
    this.activeStreams = new Map();
    this.bufferSize = parseInt(process.env.SIGNAL_BUFFER_SIZE) || 1000;
    this.samplingRate = parseInt(process.env.SIGNAL_SAMPLING_RATE) || 256;
  }

  /**
   * Register a new device for signal streaming
   */
  async registerDevice(tenantId, userId, deviceData) {
    try {
      const deviceId = uuidv4();
      
      await this.db.query(
        `INSERT INTO devices (id, tenant_id, user_id, name, type, manufacturer, model, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [deviceId, tenantId, userId, deviceData.name, deviceData.type, 
         deviceData.manufacturer, deviceData.model, 'active']
      );

      this.logger.info(`Device registered: ${deviceId} for tenant ${tenantId}`);
      return { deviceId, status: 'registered' };
    } catch (error) {
      this.logger.error('Device registration failed:', error);
      throw error;
    }
  }

  /**
   * Process real-time neural signal stream
   */
  async processSignalStream(socket, signalData) {
    try {
      const { deviceId, sessionId, channelData, timestamp, metadata = {} } = signalData;
      
      // Validate signal data
      if (!deviceId || !channelData || !Array.isArray(channelData)) {
        throw new Error('Invalid signal data format');
      }

      // Store raw signal data
      await this.storeRawSignal(sessionId, channelData, timestamp, metadata);

      // Add to real-time processing pipeline
      await this.addToProcessingPipeline(sessionId, channelData, timestamp);

      // Broadcast to collaborators if in a session
      if (sessionId) {
        socket.to(`session_${sessionId}`).emit('signal_update', {
          deviceId,
          channelData,
          timestamp,
          metadata
        });
      }

      return { processed: true, timestamp };
    } catch (error) {
      this.logger.error('Signal processing failed:', error);
      throw error;
    }
  }

  /**
   * Store raw neural signal data
   */
  async storeRawSignal(sessionId, channelData, timestamp, metadata) {
    try {
      await this.db.query(
        `INSERT INTO neural_signals (session_id, timestamp, channel_data, metadata)
         VALUES ($1, $2, $3, $4)`,
        [sessionId, timestamp || new Date(), JSON.stringify(channelData), JSON.stringify(metadata)]
      );
    } catch (error) {
      this.logger.error('Failed to store raw signal:', error);
    }
  }

  /**
   * Add signal to processing pipeline for real-time analysis
   */
  async addToProcessingPipeline(sessionId, channelData, timestamp) {
    try {
      const pipelineKey = `pipeline:${sessionId}`;
      const signalPacket = {
        id: uuidv4(),
        sessionId,
        channelData,
        timestamp: timestamp || Date.now(),
        processed: false
      };

      // Add to Redis stream
      await this.redis.lpush(pipelineKey, JSON.stringify(signalPacket));
      
      // Keep buffer size manageable
      const length = await this.redis.llen(pipelineKey);
      if (length > this.bufferSize) {
        await this.redis.ltrim(pipelineKey, 0, this.bufferSize - 1);
      }

      // Trigger async processing
      this.triggerAsyncProcessing(sessionId);
    } catch (error) {
      this.logger.error('Failed to add to processing pipeline:', error);
    }
  }

  /**
   * Trigger asynchronous signal processing
   */
  async triggerAsyncProcessing(sessionId) {
    try {
      // This would typically trigger the signal preprocessing engine
      // For now, we'll simulate the processing pipeline
      setTimeout(async () => {
        await this.processSignalBatch(sessionId);
      }, 10);
    } catch (error) {
      this.logger.error('Failed to trigger async processing:', error);
    }
  }

  /**
   * Process a batch of signals
   */
  async processSignalBatch(sessionId) {
    try {
      const pipelineKey = `pipeline:${sessionId}`;
      const signals = await this.redis.lrange(pipelineKey, 0, -1);
      
      for (const signalStr of signals) {
        try {
          const signal = JSON.parse(signalStr);
          if (!signal.processed) {
            // Mark as processed
            signal.processed = true;
            await this.redis.lset(pipelineKey, signals.indexOf(signalStr), JSON.stringify(signal));
          }
        } catch (parseError) {
          this.logger.error('Failed to parse signal:', parseError);
        }
      }
    } catch (error) {
      this.logger.error('Signal batch processing failed:', error);
    }
  }

  /**
   * Get signal stream for a session
   */
  async getSignalStream(sessionId, limit = 100) {
    try {
      const result = await this.db.query(
        `SELECT timestamp, channel_data, metadata 
         FROM neural_signals 
         WHERE session_id = $1 
         ORDER BY timestamp DESC 
         LIMIT $2`,
        [sessionId, limit]
      );

      return result.rows.map(row => ({
        timestamp: row.timestamp,
        channelData: JSON.parse(row.channel_data),
        metadata: JSON.parse(row.metadata || '{}')
      }));
    } catch (error) {
      this.logger.error('Failed to get signal stream:', error);
      throw error;
    }
  }

  /**
   * Calibrate device for specific user/tenant
   */
  async calibrateDevice(deviceId, calibrationData) {
    try {
      await this.db.query(
        `UPDATE devices 
         SET calibration_data = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [JSON.stringify(calibrationData), deviceId]
      );

      this.logger.info(`Device calibrated: ${deviceId}`);
      return { calibrated: true };
    } catch (error) {
      this.logger.error('Device calibration failed:', error);
      throw error;
    }
  }

  /**
   * Get device status and health
   */
  async getDeviceStatus(deviceId) {
    try {
      const result = await this.db.query(
        `SELECT status, calibration_data, last_seen, error_count 
         FROM devices 
         WHERE id = $1`,
        [deviceId]
      );

      if (result.rows.length === 0) {
        throw new Error('Device not found');
      }

      return result.rows[0];
    } catch (error) {
      this.logger.error('Failed to get device status:', error);
      throw error;
    }
  }

  /**
   * Update device last seen timestamp
   */
  async updateDeviceHeartbeat(deviceId) {
    try {
      await this.db.query(
        `UPDATE devices 
         SET updated_at = CURRENT_TIMESTAMP 
         WHERE id = $1`,
        [deviceId]
      );
    } catch (error) {
      this.logger.error('Failed to update device heartbeat:', error);
    }
  }

  /**
   * Get supported device types and their specifications
   */
  getSupportedDevices() {
    return {
      eeg: {
        types: ['Emotiv Epoc+', 'Muse 2', 'NeuroSky MindWave', 'OpenBCI'],
        channels: [4, 5, 14, 16],
        samplingRates: [128, 256, 500],
        formats: ['CSV', 'JSON', 'BINARY']
      },
      ecg: {
        types: ['Polar H10', 'BioRadio', 'BITalino'],
        channels: [1, 2],
        samplingRates: [250, 500, 1000],
        formats: ['CSV', 'JSON']
      },
      emg: {
        types: ['Myo Armband', 'Delsys Trigno'],
        channels: [8, 16],
        samplingRates: [1000, 2000],
        formats: ['CSV', 'JSON']
      }
    };
  }

  /**
   * Validate signal data format
   */
  validateSignalData(signalData) {
    const required = ['deviceId', 'channelData'];
    const missing = required.filter(field => !signalData[field]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }

    if (!Array.isArray(signalData.channelData)) {
      throw new Error('channelData must be an array');
    }

    if (signalData.channelData.length === 0) {
      throw new Error('channelData cannot be empty');
    }

    return true;
  }
}

module.exports = NeuralSignalEngine;