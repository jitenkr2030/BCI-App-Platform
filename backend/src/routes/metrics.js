module.exports = (engines) => {
  const express = require('express');
  const router = express.Router();

  // Get current metrics
  router.get('/current', async (req, res) => {
    try {
      const metrics = await engines.analytics.getRealTimeMetrics(req.user.userId);
      res.json(metrics);
    } catch (error) {
      console.error('Get current metrics error:', error);
      res.status(500).json({ message: 'Failed to fetch current metrics' });
    }
  });

  // Get emotion scores
  router.get('/emotion', async (req, res) => {
    try {
      const { sessionId } = req.query;
      
      if (!sessionId) {
        return res.status(400).json({ message: 'Session ID is required' });
      }

      // Mock emotion data for demo
      const emotionData = {
        emotionScores: {
          joy: { score: 0.7, confidence: 0.8 },
          stress: { score: 0.3, confidence: 0.7 },
          anxiety: { score: 0.2, confidence: 0.6 },
          fatigue: { score: 0.1, confidence: 0.9 },
          focus: { score: 0.8, confidence: 0.8 },
          calm: { score: 0.6, confidence: 0.7 }
        },
        primaryEmotion: {
          emotion: 'focus',
          score: 0.8,
          confidence: 0.8
        },
        valenceArousal: {
          valence: 0.3,
          arousal: 0.4,
          interpretation: 'focused'
        },
        timestamp: Date.now()
      };

      res.json(emotionData);
    } catch (error) {
      console.error('Get emotion scores error:', error);
      res.status(500).json({ message: 'Failed to fetch emotion scores' });
    }
  });

  // Get attention scores
  router.get('/attention', async (req, res) => {
    try {
      const { sessionId } = req.query;
      
      if (!sessionId) {
        return res.status(400).json({ message: 'Session ID is required' });
      }

      // Mock attention data for demo
      const attentionData = {
        attentionScores: {
          focus: { score: 0.8, confidence: 0.9 },
          cognitive_load: { score: 0.4, confidence: 0.7 },
          reaction_time: { score: 0.7, confidence: 0.8 },
          working_memory: { score: 0.6, confidence: 0.7 },
          sustained_attention: { score: 0.7, confidence: 0.8 }
        },
        overallAttention: 0.7,
        attentionState: {
          state: 'focused',
          confidence: 0.8
        },
        confidence: 0.8,
        timestamp: Date.now()
      };

      res.json(attentionData);
    } catch (error) {
      console.error('Get attention scores error:', error);
      res.status(500).json({ message: 'Failed to fetch attention scores' });
    }
  });

  // Get brain state predictions
  router.get('/brain-state', async (req, res) => {
    try {
      const { sessionId } = req.query;

      // Mock brain state data for demo
      const brainStateData = {
        currentState: {
          state: 'focused',
          score: 0.8,
          confidence: 0.7
        },
        statePredictions: {
          focused: { score: 0.8, confidence: 0.7 },
          relaxed: { score: 0.3, confidence: 0.6 },
          fatigued: { score: 0.1, confidence: 0.8 },
          stressed: { score: 0.2, confidence: 0.7 },
          meditative: { score: 0.2, confidence: 0.5 },
          peak_performance: { score: 0.7, confidence: 0.6 },
          drowsy: { score: 0.1, confidence: 0.8 },
          overstimulated: { score: 0.3, confidence: 0.5 }
        },
        confidence: 0.7,
        timestamp: Date.now()
      };

      res.json(brainStateData);
    } catch (error) {
      console.error('Get brain state error:', error);
      res.status(500).json({ message: 'Failed to fetch brain state' });
    }
  });

  // Get historical metrics
  router.get('/historical', async (req, res) => {
    try {
      const { timeRange = '24h', metric } = req.query;

      // Generate mock historical data
      const data = [];
      const now = Date.now();
      const interval = timeRange === '24h' ? 60 * 60 * 1000 : 60 * 1000; // 1 hour or 1 minute
      const points = timeRange === '24h' ? 24 : 60;

      for (let i = points - 1; i >= 0; i--) {
        data.push({
          timestamp: now - (i * interval),
          attention: Math.random() * 0.4 + 0.4,
          stress: Math.random() * 0.6 + 0.1,
          focus: Math.random() * 0.5 + 0.3,
          cognitiveLoad: Math.random() * 0.7 + 0.1
        });
      }

      res.json({
        data,
        timeRange,
        metric,
        count: data.length
      });

    } catch (error) {
      console.error('Get historical metrics error:', error);
      res.status(500).json({ message: 'Failed to fetch historical metrics' });
    }
  });

  return router;
};