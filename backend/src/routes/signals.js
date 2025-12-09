module.exports = (engines) => {
  const express = require('express');
  const router = express.Router();

  // Stream neural signals
  router.post('/stream', async (req, res) => {
    try {
      const { deviceId, sessionId, channelData, timestamp, metadata } = req.body;

      // Validate required fields
      if (!deviceId || !channelData) {
        return res.status(400).json({ 
          message: 'Device ID and channel data are required' 
        });
      }

      // Process signal through neural signal engine
      const result = await engines.neuralSignal.processSignalStream(
        { userId: req.user.userId, tenantId: req.user.tenantId },
        { deviceId, sessionId, channelData, timestamp, metadata }
      );

      res.json({
        message: 'Signal processed successfully',
        timestamp: result.timestamp,
        sessionId
      });

    } catch (error) {
      console.error('Signal streaming error:', error);
      res.status(500).json({ message: 'Failed to process signal' });
    }
  });

  // Get signal stream for session
  router.get('/stream/:sessionId', async (req, res) => {
    try {
      const { sessionId } = req.params;
      const limit = parseInt(req.query.limit) || 100;

      const signals = await engines.neuralSignal.getSignalStream(sessionId, limit);
      res.json({ signals, count: signals.length });

    } catch (error) {
      console.error('Get signal stream error:', error);
      res.status(500).json({ message: 'Failed to fetch signal stream' });
    }
  });

  // Preprocess signals
  router.post('/preprocess', async (req, res) => {
    try {
      const { signalData, config } = req.body;

      if (!signalData) {
        return res.status(400).json({ message: 'Signal data is required' });
      }

      const result = await engines.signalPreprocessing.preprocessSignal(signalData, config);
      res.json(result);

    } catch (error) {
      console.error('Signal preprocessing error:', error);
      res.status(500).json({ message: 'Failed to preprocess signal' });
    }
  });

  // Detect emotions from signals
  router.post('/emotion', async (req, res) => {
    try {
      const { signalData, metadata } = req.body;

      if (!signalData) {
        return res.status(400).json({ message: 'Signal data is required' });
      }

      const result = await engines.emotionDetection.detectEmotions(signalData, metadata);
      res.json(result);

    } catch (error) {
      console.error('Emotion detection error:', error);
      res.status(500).json({ message: 'Failed to detect emotions' });
    }
  });

  // Calculate attention metrics
  router.post('/attention', async (req, res) => {
    try {
      const { signalData, metadata } = req.body;

      if (!signalData) {
        return res.status(400).json({ message: 'Signal data is required' });
      }

      const result = await engines.attentionScoring.calculateAttentionMetrics(signalData, metadata);
      res.json(result);

    } catch (error) {
      console.error('Attention scoring error:', error);
      res.status(500).json({ message: 'Failed to calculate attention metrics' });
    }
  });

  // Predict brain state
  router.post('/brain-state', async (req, res) => {
    try {
      const { signalData, metadata } = req.body;

      if (!signalData) {
        return res.status(400).json({ message: 'Signal data is required' });
      }

      const result = await engines.brainStatePrediction.predictBrainState(signalData, {
        ...metadata,
        userId: req.user.userId,
        sessionId: metadata?.sessionId
      });
      res.json(result);

    } catch (error) {
      console.error('Brain state prediction error:', error);
      res.status(500).json({ message: 'Failed to predict brain state' });
    }
  });

  // Get brain state history
  router.get('/brain-state/history', async (req, res) => {
    try {
      const timeRange = req.query.timeRange || '24h';
      
      const history = await engines.brainStatePrediction.getBrainStateHistory(
        req.user.userId,
        timeRange
      );
      res.json(history);

    } catch (error) {
      console.error('Get brain state history error:', error);
      res.status(500).json({ message: 'Failed to fetch brain state history' });
    }
  });

  // Store signal data
  router.post('/store', async (req, res) => {
    try {
      const { collection, data } = req.body;

      if (!collection || !data) {
        return res.status(400).json({ message: 'Collection and data are required' });
      }

      const result = await engines.dataStorage.storeData(collection, {
        ...data,
        userId: req.user.userId,
        tenantId: req.user.tenantId,
        timestamp: Date.now()
      });
      res.json(result);

    } catch (error) {
      console.error('Store signal data error:', error);
      res.status(500).json({ message: 'Failed to store signal data' });
    }
  });

  // Generate synthetic data for testing
  router.post('/synthetic', async (req, res) => {
    try {
      const { config } = req.body;

      const result = await engines.eventSimulation.generateSyntheticData(config || {});
      res.json(result);

    } catch (error) {
      console.error('Generate synthetic data error:', error);
      res.status(500).json({ message: 'Failed to generate synthetic data' });
    }
  });

  return router;
};