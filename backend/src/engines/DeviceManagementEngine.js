const { v4: uuidv4 } = require('uuid');

class DeviceManagementEngine {
  constructor(db, logger) {
    this.db = db;
    this.logger = logger;
    this.deviceTypes = ['eeg', 'ecg', 'emg', 'eye_tracker', 'heart_rate', 'skin_conductance'];
    this.supportedManufacturers = {
      eeg: ['Emotiv', 'Muse', 'NeuroSky', 'OpenBCI', 'ANT', 'g.tec'],
      ecg: ['Polar', 'BioRadio', 'BITalino', 'Shimmer'],
      emg: ['Delsys', 'Myo', 'Thalmic', 'Biosignals'],
      eye_tracker: ['Tobii', 'Pupil Labs', 'SR Research', 'EyeTribe'],
      heart_rate: ['Polar', 'Garmin', 'Fitbit', 'Apple', 'Samsung'],
      skin_conductance: ['Shimmer', 'BioRadio', 'BITalino']
    };
    this.deviceCapabilities = new Map();
    this.initializeCapabilities();
  }

  /**
   * Initialize device capabilities database
   */
  initializeCapabilities() {
    // EEG Devices
    this.deviceCapabilities.set('emotiv_epoc_plus', {
      type: 'eeg',
      manufacturer: 'Emotiv',
      channels: 14,
      samplingRate: 256,
      resolution: 16,
      connection: 'wireless',
      batteryLife: '12 hours',
      supportedMetrics: ['attention', 'meditation', 'excitement', 'engagement', 'stress', 'focus'],
      calibrationRequired: true,
      drivers: ['epoc_plus_driver_v2.0'],
      firmware: 'latest'
    });

    this.deviceCapabilities.set('muse_2', {
      type: 'eeg',
      manufacturer: 'Muse',
      channels: 4,
      samplingRate: 256,
      resolution: 24,
      connection: 'bluetooth',
      batteryLife: '5 hours',
      supportedMetrics: ['alpha', 'beta', 'gamma', 'theta', 'attention', 'meditation'],
      calibrationRequired: false,
      drivers: ['muse_driver_v3.0'],
      firmware: 'latest'
    });

    this.deviceCapabilities.set('neurosky_mindwave', {
      type: 'eeg',
      manufacturer: 'NeuroSky',
      channels: 1,
      samplingRate: 128,
      resolution: 12,
      connection: 'wireless',
      batteryLife: '8 hours',
      supportedMetrics: ['attention', 'meditation', 'eeg_power'],
      calibrationRequired: false,
      drivers: ['neurosky_driver_v1.0'],
      firmware: 'latest'
    });

    // ECG Devices
    this.deviceCapabilities.set('polar_h10', {
      type: 'ecg',
      manufacturer: 'Polar',
      channels: 1,
      samplingRate: 1000,
      resolution: 16,
      connection: 'bluetooth',
      batteryLife: '12 hours',
      supportedMetrics: ['heart_rate', 'rr_intervals', 'heart_rate_variability'],
      calibrationRequired: false,
      drivers: ['polar_driver_v2.0'],
      firmware: 'latest'
    });

    // EMG Devices
    this.deviceCapabilities.set('delsys_trigno', {
      type: 'emg',
      manufacturer: 'Delsys',
      channels: 16,
      samplingRate: 2000,
      resolution: 24,
      connection: 'wired',
      batteryLife: 'N/A',
      supportedMetrics: ['muscle_activation', 'fatigue', 'coordination'],
      calibrationRequired: true,
      drivers: ['delsys_driver_v3.0'],
      firmware: 'latest'
    });

    this.logger.info('Device capabilities initialized');
  }

  /**
   * Register a new device
   */
  async registerDevice(tenantId, userId, deviceInfo) {
    try {
      const deviceId = uuidv4();
      
      // Validate device type and manufacturer
      await this.validateDeviceInfo(deviceInfo);
      
      // Get device capabilities
      const capabilities = this.getDeviceCapabilities(deviceInfo.type, deviceInfo.manufacturer, deviceInfo.model);
      
      // Create device record
      const device = {
        id: deviceId,
        tenantId,
        userId,
        name: deviceInfo.name,
        type: deviceInfo.type,
        manufacturer: deviceInfo.manufacturer,
        model: deviceInfo.model,
        status: 'registered',
        capabilities: capabilities,
        settings: deviceInfo.settings || {},
        calibrationData: {},
        metadata: deviceInfo.metadata || {},
        registeredAt: Date.now()
      };

      // Store in database
      await this.db.query(
        `INSERT INTO devices (
          id, tenant_id, user_id, name, type, manufacturer, model, 
          status, capabilities, settings, calibration_data, metadata, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)`,
        [
          device.id, device.tenantId, device.userId, device.name,
          device.type, device.manufacturer, device.model, device.status,
          JSON.stringify(device.capabilities), JSON.stringify(device.settings),
          JSON.stringify(device.calibrationData), JSON.stringify(device.metadata)
        ]
      );

      this.logger.info(`Device registered: ${deviceId} for tenant ${tenantId}`);
      return { deviceId, device, capabilities };

    } catch (error) {
      this.logger.error('Device registration failed:', error);
      throw error;
    }
  }

  /**
   * Get devices for a tenant
   */
  async getDevices(tenantId, filters = {}) {
    try {
      let query = 'SELECT * FROM devices WHERE tenant_id = $1';
      const params = [tenantId];
      let paramIndex = 2;

      // Apply filters
      if (filters.type) {
        query += ` AND type = $${paramIndex}`;
        params.push(filters.type);
        paramIndex++;
      }

      if (filters.status) {
        query += ` AND status = $${paramIndex}`;
        params.push(filters.status);
        paramIndex++;
      }

      if (filters.userId) {
        query += ` AND user_id = $${paramIndex}`;
        params.push(filters.userId);
        paramIndex++;
      }

      query += ' ORDER BY created_at DESC';

      const result = await this.db.query(query, params);

      return result.rows.map(row => ({
        id: row.id,
        name: row.name,
        type: row.type,
        manufacturer: row.manufacturer,
        model: row.model,
        status: row.status,
        capabilities: JSON.parse(row.capabilities || '{}'),
        settings: JSON.parse(row.settings || '{}'),
        calibrationData: JSON.parse(row.calibration_data || '{}'),
        metadata: JSON.parse(row.metadata || '{}'),
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));

    } catch (error) {
      this.logger.error('Failed to get devices:', error);
      throw error;
    }
  }

  /**
   * Get device details
   */
  async getDevice(deviceId) {
    try {
      const result = await this.db.query(
        'SELECT * FROM devices WHERE id = $1',
        [deviceId]
      );

      if (result.rows.length === 0) {
        throw new Error('Device not found');
      }

      const row = result.rows[0];
      return {
        id: row.id,
        tenantId: row.tenant_id,
        userId: row.user_id,
        name: row.name,
        type: row.type,
        manufacturer: row.manufacturer,
        model: row.model,
        status: row.status,
        capabilities: JSON.parse(row.capabilities || '{}'),
        settings: JSON.parse(row.settings || '{}'),
        calibrationData: JSON.parse(row.calibration_data || '{}'),
        metadata: JSON.parse(row.metadata || '{}'),
        createdAt: row.created_at,
        updatedAt: row.updated_at
      };

    } catch (error) {
      this.logger.error('Failed to get device:', error);
      throw error;
    }
  }

  /**
   * Update device status
   */
  async updateDeviceStatus(deviceId, status, metadata = {}) {
    try {
      const result = await this.db.query(
        `UPDATE devices 
         SET status = $1, metadata = $2, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $3 
         RETURNING *`,
        [status, JSON.stringify(metadata), deviceId]
      );

      if (result.rows.length === 0) {
        throw new Error('Device not found');
      }

      this.logger.info(`Device status updated: ${deviceId} -> ${status}`);
      return result.rows[0];

    } catch (error) {
      this.logger.error('Device status update failed:', error);
      throw error;
    }
  }

  /**
   * Calibrate device
   */
  async calibrateDevice(deviceId, calibrationData) {
    try {
      const device = await this.getDevice(deviceId);
      
      // Validate calibration data for device type
      const validationResult = await this.validateCalibrationData(device, calibrationData);
      if (!validationResult.valid) {
        throw new Error(`Calibration validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Merge with existing calibration data
      const updatedCalibration = {
        ...device.calibrationData,
        ...calibrationData,
        lastCalibrated: Date.now(),
        calibrationVersion: (device.calibrationData.calibrationVersion || 0) + 1
      };

      // Update device
      await this.db.query(
        `UPDATE devices 
         SET calibration_data = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [JSON.stringify(updatedCalibration), deviceId]
      );

      this.logger.info(`Device calibrated: ${deviceId}`);
      return { calibrated: true, calibrationData: updatedCalibration };

    } catch (error) {
      this.logger.error('Device calibration failed:', error);
      throw error;
    }
  }

  /**
   * Start device session
   */
  async startDeviceSession(deviceId, sessionConfig = {}) {
    try {
      const device = await this.getDevice(deviceId);
      
      if (device.status !== 'active') {
        throw new Error(`Device is not active: ${device.status}`);
      }

      const sessionId = uuidv4();
      
      // Create session record
      const session = {
        id: sessionId,
        deviceId,
        tenantId: device.tenantId,
        userId: device.userId,
        name: sessionConfig.name || `${device.name} Session`,
        type: sessionConfig.type || 'monitoring',
        status: 'active',
        config: sessionConfig,
        startedAt: Date.now()
      };

      // Store session
      await this.db.query(
        `INSERT INTO sessions (
          id, tenant_id, user_id, device_id, name, type, status, settings, started_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)`,
        [
          session.id, session.tenantId, session.userId, session.deviceId,
          session.name, session.type, session.status, JSON.stringify(session.config)
        ]
      );

      // Update device status
      await this.updateDeviceStatus(deviceId, 'in_use', { currentSession: sessionId });

      this.logger.info(`Device session started: ${sessionId} for device ${deviceId}`);
      return { sessionId, session };

    } catch (error) {
      this.logger.error('Device session start failed:', error);
      throw error;
    }
  }

  /**
   * End device session
   */
  async endDeviceSession(sessionId) {
    try {
      // Update session
      const result = await this.db.query(
        `UPDATE sessions 
         SET status = 'completed', ended_at = CURRENT_TIMESTAMP 
         WHERE id = $1 AND status = 'active'
         RETURNING *`,
        [sessionId]
      );

      if (result.rows.length === 0) {
        throw new Error('Active session not found');
      }

      const session = result.rows[0];

      // Update device status
      await this.updateDeviceStatus(session.device_id, 'active', { lastSession: sessionId });

      this.logger.info(`Device session ended: ${sessionId}`);
      return { completed: true, session };

    } catch (error) {
      this.logger.error('Device session end failed:', error);
      throw error;
    }
  }

  /**
   * Get device sessions
   */
  async getDeviceSessions(deviceId, limit = 50) {
    try {
      const result = await this.db.query(
        `SELECT * FROM sessions 
         WHERE device_id = $1 
         ORDER BY started_at DESC 
         LIMIT $2`,
        [deviceId, limit]
      );

      return result.rows.map(row => ({
        id: row.id,
        name: row.name,
        type: row.type,
        status: row.status,
        config: JSON.parse(row.settings || '{}'),
        startedAt: row.started_at,
        endedAt: row.ended_at,
        duration: row.ended_at ? row.ended_at - row.started_at : null
      }));

    } catch (error) {
      this.logger.error('Failed to get device sessions:', error);
      throw error;
    }
  }

  /**
   * Update device settings
   */
  async updateDeviceSettings(deviceId, settings) {
    try {
      const device = await this.getDevice(deviceId);
      
      // Validate settings for device type
      const validationResult = await this.validateDeviceSettings(device, settings);
      if (!validationResult.valid) {
        throw new Error(`Settings validation failed: ${validationResult.errors.join(', ')}`);
      }

      // Merge with existing settings
      const updatedSettings = {
        ...device.settings,
        ...settings,
        lastUpdated: Date.now()
      };

      // Update device
      await this.db.query(
        `UPDATE devices 
         SET settings = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [JSON.stringify(updatedSettings), deviceId]
      );

      this.logger.info(`Device settings updated: ${deviceId}`);
      return { updated: true, settings: updatedSettings };

    } catch (error) {
      this.logger.error('Device settings update failed:', error);
      throw error;
    }
  }

  /**
   * Get device health and diagnostics
   */
  async getDeviceHealth(deviceId) {
    try {
      const device = await this.getDevice(deviceId);
      
      const health = {
        deviceId,
        status: device.status,
        capabilities: device.capabilities,
        lastSeen: device.updated_at,
        signalQuality: await this.assessSignalQuality(deviceId),
        batteryLevel: await this.getBatteryLevel(deviceId),
        connectionStatus: await this.getConnectionStatus(deviceId),
        errorCount: await this.getErrorCount(deviceId),
        uptime: await this.getDeviceUptime(deviceId),
        calibrationStatus: this.getCalibrationStatus(device),
        recommendations: []
      };

      // Generate recommendations
      health.recommendations = this.generateHealthRecommendations(health);

      return health;

    } catch (error) {
      this.logger.error('Device health assessment failed:', error);
      throw error;
    }
  }

  /**
   * Check for firmware updates
   */
  async checkFirmwareUpdates(deviceId) {
    try {
      const device = await this.getDevice(deviceId);
      const currentFirmware = device.metadata.firmwareVersion || '1.0.0';
      
      // In production, this would check against manufacturer's update server
      const availableUpdates = await this.getAvailableFirmwareUpdates(device);
      
      return {
        deviceId,
        currentVersion: currentFirmware,
        availableUpdates,
        updateAvailable: availableUpdates.length > 0
      };

    } catch (error) {
      this.logger.error('Firmware update check failed:', error);
      throw error;
    }
  }

  /**
   * Install firmware update
   */
  async installFirmwareUpdate(deviceId, firmwareVersion) {
    try {
      // In production, this would handle actual firmware installation
      await this.updateDeviceMetadata(deviceId, { 
        firmwareVersion,
        lastFirmwareUpdate: Date.now()
      });

      this.logger.info(`Firmware updated: ${deviceId} to version ${firmwareVersion}`);
      return { updated: true, version: firmwareVersion };

    } catch (error) {
      this.logger.error('Firmware update failed:', error);
      throw error;
    }
  }

  // Helper methods

  async validateDeviceInfo(deviceInfo) {
    const errors = [];

    if (!deviceInfo.name) errors.push('Device name is required');
    if (!deviceInfo.type || !this.deviceTypes.includes(deviceInfo.type)) {
      errors.push(`Invalid device type: ${deviceInfo.type}`);
    }
    if (!deviceInfo.manufacturer) errors.push('Manufacturer is required');
    if (!deviceInfo.model) errors.push('Model is required');

    // Validate manufacturer for device type
    if (deviceInfo.type && deviceInfo.manufacturer) {
      const supportedManufacturers = this.supportedManufacturers[deviceInfo.type] || [];
      if (!supportedManufacturers.includes(deviceInfo.manufacturer)) {
        errors.push(`Unsupported manufacturer ${deviceInfo.manufacturer} for ${deviceInfo.type} devices`);
      }
    }

    if (errors.length > 0) {
      throw new Error(`Device validation failed: ${errors.join(', ')}`);
    }
  }

  getDeviceCapabilities(type, manufacturer, model) {
    // Try to find exact match first
    const capabilityKey = `${manufacturer.toLowerCase()}_${model.toLowerCase()}`.replace(/\s+/g, '_');
    
    if (this.deviceCapabilities.has(capabilityKey)) {
      return this.deviceCapabilities.get(capabilityKey);
    }

    // Fallback to type-based capabilities
    return {
      type,
      manufacturer,
      model,
      channels: type === 'eeg' ? 4 : type === 'emg' ? 8 : 1,
      samplingRate: type === 'eeg' ? 256 : type === 'ecg' ? 500 : 128,
      connection: 'unknown',
      supportedMetrics: [],
      calibrationRequired: false,
      drivers: [],
      firmware: 'unknown'
    };
  }

  async validateCalibrationData(device, calibrationData) {
    const errors = [];
    
    // Validate based on device type
    switch (device.type) {
      case 'eeg':
        if (!calibrationData.referenceChannels) {
          errors.push('Reference channels required for EEG calibration');
        }
        if (!calibrationData.impedanceThresholds) {
          errors.push('Impedance thresholds required for EEG calibration');
        }
        break;
        
      case 'ecg':
        if (!calibrationData.baselineHeartRate) {
          errors.push('Baseline heart rate required for ECG calibration');
        }
        break;
        
      case 'emg':
        if (!calibrationData.maxVoluntaryContraction) {
          errors.push('Maximum voluntary contraction required for EMG calibration');
        }
        break;
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  async validateDeviceSettings(device, settings) {
    const errors = [];
    
    // Validate sampling rate
    if (settings.samplingRate) {
      const maxSamplingRate = device.capabilities.samplingRate || 256;
      if (settings.samplingRate > maxSamplingRate) {
        errors.push(`Sampling rate cannot exceed ${maxSamplingRate} Hz`);
      }
    }

    // Validate channels
    if (settings.channels) {
      const maxChannels = device.capabilities.channels || 1;
      if (settings.channels > maxChannels) {
        errors.push(`Cannot enable more than ${maxChannels} channels`);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  async assessSignalQuality(deviceId) {
    // In production, this would analyze recent signal data
    return Math.random() * 0.8 + 0.2; // Mock quality score 0.2-1.0
  }

  async getBatteryLevel(deviceId) {
    // In production, this would check actual battery level
    return Math.random() * 0.5 + 0.5; // Mock battery level 0.5-1.0
  }

  async getConnectionStatus(deviceId) {
    // In production, this would check actual connection status
    return Math.random() > 0.1 ? 'connected' : 'disconnected';
  }

  async getErrorCount(deviceId) {
    // In production, this would count recent errors
    return Math.floor(Math.random() * 5);
  }

  async getDeviceUptime(deviceId) {
    // In production, this would calculate actual uptime
    return Math.random() * 86400000; // Mock uptime in milliseconds
  }

  getCalibrationStatus(device) {
    const calibration = device.calibrationData;
    const hasRecentCalibration = calibration.lastCalibrated && 
      (Date.now() - calibration.lastCalibrated) < 86400000; // 24 hours
    
    return {
      isCalibrated: Object.keys(calibration).length > 0,
      lastCalibrated: calibration.lastCalibrated,
      calibrationValid: hasRecentCalibration,
      needsRecalibration: !hasRecentCalibration
    };
  }

  generateHealthRecommendations(health) {
    const recommendations = [];
    
    if (health.signalQuality < 0.7) {
      recommendations.push('Signal quality is low. Check electrode placement and connection.');
    }
    
    if (health.batteryLevel < 0.2) {
      recommendations.push('Battery level is low. Consider charging the device.');
    }
    
    if (health.connectionStatus === 'disconnected') {
      recommendations.push('Device is disconnected. Check wireless connection.');
    }
    
    if (health.calibrationStatus.needsRecalibration) {
      recommendations.push('Device needs recalibration for optimal performance.');
    }
    
    if (health.errorCount > 3) {
      recommendations.push('Multiple errors detected. Consider device maintenance.');
    }
    
    return recommendations;
  }

  async getAvailableFirmwareUpdates(device) {
    // In production, this would query manufacturer's update server
    return [
      {
        version: '2.1.0',
        releaseDate: '2024-01-15',
        improvements: ['Enhanced signal processing', 'Bug fixes'],
        critical: false
      }
    ];
  }

  async updateDeviceMetadata(deviceId, metadata) {
    const device = await this.getDevice(deviceId);
    const updatedMetadata = {
      ...device.metadata,
      ...metadata
    };

    await this.db.query(
      `UPDATE devices 
       SET metadata = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [JSON.stringify(updatedMetadata), deviceId]
    );
  }

  /**
   * Get supported devices list
   */
  getSupportedDevices() {
    const supported = {};
    
    for (const [key, capabilities] of this.deviceCapabilities.entries()) {
      if (!supported[capabilities.type]) {
        supported[capabilities.type] = [];
      }
      
      supported[capabilities.type].push({
        key,
        manufacturer: capabilities.manufacturer,
        model: key.split('_').slice(1).join('_'),
        channels: capabilities.channels,
        samplingRate: capabilities.samplingRate,
        supportedMetrics: capabilities.supportedMetrics
      });
    }
    
    return supported;
  }

  /**
   * Delete device
   */
  async deleteDevice(deviceId) {
    try {
      // Check if device has active sessions
      const activeSessions = await this.db.query(
        'SELECT COUNT(*) as count FROM sessions WHERE device_id = $1 AND status = $2',
        [deviceId, 'active']
      );

      if (parseInt(activeSessions.rows[0].count) > 0) {
        throw new Error('Cannot delete device with active sessions');
      }

      // Delete device
      await this.db.query('DELETE FROM devices WHERE id = $1', [deviceId]);

      this.logger.info(`Device deleted: ${deviceId}`);
      return { deleted: true };

    } catch (error) {
      this.logger.error('Device deletion failed:', error);
      throw error;
    }
  }
}

module.exports = DeviceManagementEngine;