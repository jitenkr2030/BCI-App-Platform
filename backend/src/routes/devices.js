module.exports = (engines) => {
  const express = require('express');
  const router = express.Router();

  // Get all devices for tenant
  router.get('/', async (req, res) => {
    try {
      const devices = await engines.deviceManagement.getDevices(req.user.tenantId);
      res.json(devices);
    } catch (error) {
      console.error('Get devices error:', error);
      res.status(500).json({ message: 'Failed to fetch devices' });
    }
  });

  // Get specific device
  router.get('/:deviceId', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      res.json(device);
    } catch (error) {
      console.error('Get device error:', error);
      if (error.message === 'Device not found') {
        res.status(404).json({ message: 'Device not found' });
      } else {
        res.status(500).json({ message: 'Failed to fetch device' });
      }
    }
  });

  // Register new device
  router.post('/', async (req, res) => {
    try {
      const result = await engines.deviceManagement.registerDevice(
        req.user.tenantId,
        req.user.userId,
        req.body
      );
      
      res.status(201).json(result.device);
    } catch (error) {
      console.error('Register device error:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // Update device
  router.put('/:deviceId', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const result = await engines.deviceManagement.updateDeviceSettings(
        req.params.deviceId,
        req.body.settings || req.body
      );
      
      res.json(result);
    } catch (error) {
      console.error('Update device error:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // Delete device
  router.delete('/:deviceId', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const result = await engines.deviceManagement.deleteDevice(req.params.deviceId);
      res.json(result);
    } catch (error) {
      console.error('Delete device error:', error);
      if (error.message === 'Device not found') {
        res.status(404).json({ message: 'Device not found' });
      } else {
        res.status(400).json({ message: error.message });
      }
    }
  });

  // Calibrate device
  router.post('/:deviceId/calibrate', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const result = await engines.deviceManagement.calibrateDevice(
        req.params.deviceId,
        req.body
      );
      
      res.json(result);
    } catch (error) {
      console.error('Calibrate device error:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // Get device health
  router.get('/:deviceId/health', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const health = await engines.deviceManagement.getDeviceHealth(req.params.deviceId);
      res.json(health);
    } catch (error) {
      console.error('Get device health error:', error);
      res.status(500).json({ message: 'Failed to fetch device health' });
    }
  });

  // Start device session
  router.post('/:deviceId/sessions', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const result = await engines.deviceManagement.startDeviceSession(
        req.params.deviceId,
        req.body
      );
      
      res.status(201).json(result.session);
    } catch (error) {
      console.error('Start session error:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // Get device sessions
  router.get('/:deviceId/sessions', async (req, res) => {
    try {
      const device = await engines.deviceManagement.getDevice(req.params.deviceId);
      
      // Check if device belongs to user's tenant
      if (device.tenantId !== req.user.tenantId) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const sessions = await engines.deviceManagement.getDeviceSessions(
        req.params.deviceId,
        parseInt(req.query.limit) || 50
      );
      res.json(sessions);
    } catch (error) {
      console.error('Get device sessions error:', error);
      res.status(500).json({ message: 'Failed to fetch device sessions' });
    }
  });

  // Get supported devices
  router.get('/supported/list', async (req, res) => {
    try {
      const supportedDevices = engines.deviceManagement.getSupportedDevices();
      res.json(supportedDevices);
    } catch (error) {
      console.error('Get supported devices error:', error);
      res.status(500).json({ message: 'Failed to fetch supported devices' });
    }
  });

  return router;
};