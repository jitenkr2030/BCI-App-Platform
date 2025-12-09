const { mean, standardDeviation } = require('simple-statistics');

class BrainStatePredictionEngine {
  constructor(logger) {
    this.logger = logger;
    this.brainStates = ['focused', 'relaxed', 'fatigued', 'stressed', 'meditative', 'peak_performance', 'drowsy', 'overstimulated'];
    this.predictionModels = new Map();
    this.userProfiles = new Map();
    this.predictionHistory = new Map();
    
    // Initialize prediction models
    this.initializePredictionModels();
  }

  /**
   * Initialize brain state prediction models
   */
  initializePredictionModels() {
    // Focused state model
    this.predictionModels.set('focused', {
      features: ['alpha_suppression', 'beta_power', 'attention_index', 'gamma_coherence'],
      weights: [0.3, 0.25, 0.25, 0.2],
      threshold: 0.7,
      description: 'Predicts focused attention state'
    });

    // Relaxed state model
    this.predictionModels.set('relaxed', {
      features: ['alpha_power', 'theta_alpha_ratio', 'heart_rate_variability', 'breathing_rate'],
      weights: [0.4, 0.25, 0.2, 0.15],
      threshold: 0.6,
      description: 'Predicts relaxed/calm state'
    });

    // Fatigue state model
    this.predictionModels.set('fatigued', {
      features: ['theta_power', 'alpha_theta_ratio', 'reaction_time', 'microsleep_indicators'],
      weights: [0.35, 0.25, 0.2, 0.2],
      threshold: 0.65,
      description: 'Predicts mental fatigue'
    });

    // Stressed state model
    this.predictionModels.set('stressed', {
      features: ['beta_power', 'heart_rate', 'skin_conductance', 'cortisol_indicators'],
      weights: [0.3, 0.25, 0.25, 0.2],
      threshold: 0.7,
      description: 'Predicts stress response'
    });

    // Meditative state model
    this.predictionModels.set('meditative', {
      features: ['theta_power', 'alpha_coherence', 'breathing_synchronization', 'mind_wandering'],
      weights: [0.3, 0.25, 0.25, 0.2],
      threshold: 0.6,
      description: 'Predicts meditative state'
    });

    // Peak performance model
    this.predictionModels.set('peak_performance', {
      features: ['flow_indicators', 'gamma_power', 'creativity_index', 'cognitive_efficiency'],
      weights: [0.3, 0.25, 0.25, 0.2],
      threshold: 0.8,
      description: 'Predicts optimal performance state'
    });

    this.logger.info('Brain state prediction models initialized');
  }

  /**
   * Predict current brain state from multi-modal data
   */
  async predictBrainState(signalData, metadata = {}) {
    try {
      const {
        neuralFeatures = {},
        physiologicalFeatures = {},
        behavioralFeatures = {},
        environmentalFeatures = {}
      } = signalData;

      // Extract and combine all features
      const combinedFeatures = this.combineFeatures(
        neuralFeatures, 
        physiologicalFeatures, 
        behavioralFeatures, 
        environmentalFeatures
      );

      // Predict each brain state
      const statePredictions = {};
      for (const state of this.brainStates) {
        const prediction = await this.predictState(state, combinedFeatures, metadata);
        statePredictions[state] = prediction;
      }

      // Determine most likely current state
      const currentState = this.determineCurrentState(statePredictions);
      
      // Calculate state transition probabilities
      const transitions = await this.calculateStateTransitions(currentState, combinedFeatures);
      
      // Predict future state trends
      const futureTrends = await this.predictFutureTrends(currentState, combinedFeatures);

      // Calculate prediction confidence
      const confidence = this.calculatePredictionConfidence(statePredictions, combinedFeatures);

      const result = {
        currentState,
        statePredictions,
        transitions,
        futureTrends,
        confidence,
        features: combinedFeatures,
        timestamp: Date.now(),
        metadata: {
          userId: metadata.userId,
          sessionId: metadata.sessionId,
          predictionVersion: '1.0'
        }
      };

      // Store prediction for trend analysis
      await this.storePrediction(metadata.userId, result);

      this.logger.info(`Brain state predicted: ${currentState.state} (confidence: ${currentState.confidence.toFixed(2)})`);
      return result;

    } catch (error) {
      this.logger.error('Brain state prediction failed:', error);
      throw error;
    }
  }

  /**
   * Combine features from different modalities
   */
  combineFeatures(neural, physiological, behavioral, environmental) {
    const combined = {};

    try {
      // Neural features
      Object.assign(combined, neural);

      // Physiological features
      if (physiological.heartRate) combined.heart_rate = physiological.heartRate;
      if (physiological.hrv) combined.heart_rate_variability = physiological.hrv;
      if (physiological.skinConductance) combined.skin_conductance = physiological.skinConductance;
      if (physiological.breathingRate) combined.breathing_rate = physiological.breathingRate;
      if (physiological.cortisol) combined.cortisol_indicators = physiological.cortisol;

      // Behavioral features
      if (behavioral.taskPerformance) {
        combined.task_accuracy = behavioral.taskPerformance.accuracy || 0;
        combined.task_speed = behavioral.taskPerformance.speed || 0;
      }
      if (behavioral.eyeTracking) {
        combined.fixation_duration = behavioral.eyeTracking.fixationDuration || 0;
        combined.blink_rate = behavioral.eyeTracking.blinkRate || 0;
      }
      if (behavioral.reactionTime) combined.reaction_time = behavioral.reactionTime;

      // Environmental features
      if (environmental.noiseLevel) combined.noise_level = environmental.noiseLevel;
      if (environmental.lighting) combined.lighting_conditions = environmental.lighting;
      if (environmental.temperature) combined.ambient_temperature = environmental.temperature;

      // Calculate derived features
      combined.attention_index = this.calculateAttentionIndex(combined);
      combined.cognitive_load = this.calculateCognitiveLoad(combined);
      combined.creativity_index = this.calculateCreativityIndex(combined);

    } catch (error) {
      this.logger.error('Feature combination failed:', error);
    }

    return combined;
  }

  /**
   * Predict specific brain state
   */
  async predictState(state, features, metadata) {
    try {
      const model = this.predictionModels.get(state);
      if (!model) {
        throw new Error(`Prediction model not found for state: ${state}`);
      }

      let predictionScore = 0;
      const usedFeatures = [];

      // Calculate weighted score
      for (let i = 0; i < model.features.length; i++) {
        const featureName = model.features[i];
        const weight = model.weights[i];
        
        if (features[featureName] !== undefined) {
          const normalizedValue = this.normalizeFeatureValue(featureName, features[featureName]);
          predictionScore += normalizedValue * weight;
          usedFeatures.push(featureName);
        }
      }

      // Apply personalized adjustment if user profile exists
      if (metadata.userId) {
        const userProfile = this.userProfiles.get(metadata.userId);
        if (userProfile && userProfile[state]) {
          predictionScore *= userProfile[state].multiplier || 1;
        }
      }

      // Apply non-linear activation
      const activatedScore = 1 / (1 + Math.exp(-6 * (predictionScore - 0.5)));

      // Calculate confidence based on feature availability and quality
      const confidence = this.calculateFeatureConfidence(usedFeatures, model.features, features);

      // Calculate uncertainty
      const uncertainty = this.calculatePredictionUncertainty(activatedScore, confidence);

      return {
        score: Math.max(0, Math.min(1, activatedScore)),
        confidence,
        uncertainty,
        usedFeatures,
        threshold: model.threshold,
        aboveThreshold: activatedScore >= model.threshold
      };

    } catch (error) {
      this.logger.error(`State prediction failed for ${state}:`, error);
      return {
        score: 0,
        confidence: 0.1,
        uncertainty: 0.9,
        usedFeatures: [],
        threshold: model.threshold || 0.5,
        aboveThreshold: false
      };
    }
  }

  /**
   * Determine current brain state from predictions
   */
  determineCurrentState(statePredictions) {
    let bestState = { state: 'unknown', score: 0, confidence: 0 };
    
    // Find state with highest score above threshold
    for (const [state, prediction] of Object.entries(statePredictions)) {
      if (prediction.score > bestState.score && prediction.aboveThreshold) {
        bestState = {
          state,
          score: prediction.score,
          confidence: prediction.confidence
        };
      }
    }

    // If no state exceeds threshold, find the most likely one
    if (bestState.state === 'unknown') {
      let highestScore = 0;
      for (const [state, prediction] of Object.entries(statePredictions)) {
        if (prediction.score > highestScore) {
          highestScore = prediction.score;
          bestState = {
            state,
            score: prediction.score,
            confidence: prediction.confidence
          };
        }
      }
    }

    return bestState;
  }

  /**
   * Calculate state transition probabilities
   */
  async calculateStateTransitions(currentState, features) {
    try {
      const transitions = {};
      
      // Define possible state transitions based on current state
      const transitionMap = {
        'focused': ['relaxed', 'stressed', 'overstimulated'],
        'relaxed': ['focused', 'meditative', 'drowsy'],
        'fatigued': ['focused', 'drowsy'],
        'stressed': ['focused', 'relaxed'],
        'meditative': ['relaxed', 'focused'],
        'peak_performance': ['focused', 'stressed'],
        'drowsy': ['relaxed', 'fatigued'],
        'overstimulated': ['stressed', 'relaxed']
      };

      const possibleNextStates = transitionMap[currentState.state] || [];
      
      for (const nextState of possibleNextStates) {
        const transitionScore = this.calculateTransitionProbability(
          currentState.state, 
          nextState, 
          features
        );
        transitions[nextState] = transitionScore;
      }

      return transitions;

    } catch (error) {
      this.logger.error('State transition calculation failed:', error);
      return {};
    }
  }

  /**
   * Predict future brain state trends
   */
  async predictFutureTrends(currentState, features) {
    try {
      const trends = {
        shortTerm: {},  // Next 5-10 minutes
        mediumTerm: {}, // Next 30-60 minutes
        longTerm: {}    // Next 2-4 hours
      };

      // Analyze current state and features for trend prediction
      const fatigueIndicators = this.calculateFatigueIndicators(features);
      const stressIndicators = this.calculateStressIndicators(features);
      const engagementIndicators = this.calculateEngagementIndicators(features);

      // Short-term trends (based on immediate factors)
      if (fatigueIndicators > 0.7) {
        trends.shortTerm.drowsiness_risk = 'high';
      } else if (fatigueIndicators > 0.4) {
        trends.shortTerm.drowsiness_risk = 'medium';
      }

      if (stressIndicators > 0.6) {
        trends.shortTerm.stress_escalation_risk = 'high';
      }

      // Medium-term trends (based on sustained patterns)
      trends.medterm.sustained_focus = engagementIndicators > 0.6 ? 'maintainable' : 'challenging';

      // Long-term trends (based on overall patterns)
      trends.longTerm.optimal_performance_window = this.calculateOptimalWindow(features);

      return trends;

    } catch (error) {
      this.logger.error('Future trend prediction failed:', error);
      return trends;
    }
  }

  /**
   * Calculate prediction confidence
   */
  calculatePredictionConfidence(statePredictions, features) {
    let totalConfidence = 0;
    let stateCount = 0;

    for (const prediction of Object.values(statePredictions)) {
      totalConfidence += prediction.confidence;
      stateCount++;
    }

    const averageConfidence = stateCount > 0 ? totalConfidence / stateCount : 0;

    // Adjust confidence based on feature completeness
    const expectedFeatures = 10; // Expected number of features for good prediction
    const availableFeatures = Object.keys(features).length;
    const featureCompleteness = Math.min(1, availableFeatures / expectedFeatures);

    // Adjust based on signal quality
    const signalQuality = features.signal_quality || 0.5;

    return averageConfidence * featureCompleteness * signalQuality;
  }

  // Helper methods

  calculateAttentionIndex(features) {
    const alphaSuppression = features.alpha_suppression || 0;
    const betaAlphaRatio = features.beta_alpha_ratio || 1;
    const signalQuality = features.signal_quality || 0.5;

    return (alphaSuppression * 0.4 + Math.min(betaAlphaRatio / 2, 1) * 0.4 + signalQuality * 0.2);
  }

  calculateCognitiveLoad(features) {
    const gammaPower = features.gamma_power || 0;
    const taskAccuracy = features.task_accuracy || 0.5;
    const reactionTime = features.reaction_time || 500;

    const loadFromGamma = Math.min(gammaPower / 20, 1);
    const loadFromPerformance = 1 - taskAccuracy;
    const loadFromSpeed = reactionTime > 600 ? 0.3 : reactionTime > 400 ? 0.1 : 0;

    return (loadFromGamma * 0.4 + loadFromPerformance * 0.4 + loadFromSpeed * 0.2);
  }

  calculateCreativityIndex(features) {
    const thetaAlphaRatio = features.theta_alpha_ratio || 1;
    const alphaCoherence = features.alpha_coherence || 0.5;
    const mindWandering = features.mind_wandering || 0.3;

    return (Math.min(thetaAlphaRatio / 2, 1) * 0.4 + alphaCoherence * 0.4 + mindWandering * 0.2);
  }

  normalizeFeatureValue(featureName, value) {
    const ranges = {
      'alpha_suppression': [0, 1],
      'beta_power': [0, 50],
      'gamma_power': [0, 20],
      'theta_power': [0, 80],
      'attention_index': [0, 1],
      'heart_rate': [40, 180],
      'heart_rate_variability': [10, 100],
      'reaction_time': [200, 1000],
      'task_accuracy': [0, 1],
      'breathing_rate': [8, 25],
      'creativity_index': [0, 1],
      'cognitive_load': [0, 1]
    };

    const range = ranges[featureName];
    if (!range) return Math.max(0, Math.min(1, value));

    const normalized = (value - range[0]) / (range[1] - range[0]);
    return Math.max(0, Math.min(1, normalized));
  }

  calculateFeatureConfidence(usedFeatures, expectedFeatures, allFeatures) {
    const completeness = usedFeatures.length / expectedFeatures.length;
    
    // Check for signal quality indicators
    const hasQualitySignal = allFeatures.signal_quality && allFeatures.signal_quality > 0.6;
    
    return Math.min(1, completeness * (hasQualitySignal ? 1.2 : 0.8));
  }

  calculatePredictionUncertainty(score, confidence) {
    // Uncertainty is higher when confidence is lower
    return Math.max(0, Math.min(1, 1 - confidence));
  }

  calculateTransitionProbability(fromState, toState, features) {
    // Simplified transition probability calculation
    // In production, this would use trained transition models
    
    const transitionMatrix = {
      'focused': { 'relaxed': 0.3, 'stressed': 0.2, 'overstimulated': 0.1 },
      'relaxed': { 'focused': 0.4, 'meditative': 0.3, 'drowsy': 0.2 },
      'fatigued': { 'focused': 0.2, 'drowsy': 0.5 },
      'stressed': { 'focused': 0.3, 'relaxed': 0.4 },
      'meditative': { 'relaxed': 0.5, 'focused': 0.3 },
      'peak_performance': { 'focused': 0.4, 'stressed': 0.3 },
      'drowsy': { 'relaxed': 0.3, 'fatigued': 0.4 },
      'overstimulated': { 'stressed': 0.4, 'relaxed': 0.3 }
    };

    let baseProbability = transitionMatrix[fromState]?.[toState] || 0.1;

    // Adjust based on current features
    if (toState === 'relaxed' && features.breathing_rate && features.breathing_rate < 12) {
      baseProbability *= 1.5;
    }

    if (toState === 'stressed' && features.heart_rate && features.heart_rate > 90) {
      baseProbability *= 1.4;
    }

    if (toState === 'fatigued' && features.reaction_time && features.reaction_time > 600) {
      baseProbability *= 1.3;
    }

    return Math.min(1, baseProbability);
  }

  calculateFatigueIndicators(features) {
    const thetaPower = features.theta_power || 0;
    const alphaThetaRatio = features.alpha_theta_ratio || 1;
    const reactionTime = features.reaction_time || 400;
    const microsleep = features.microsleep_indicators || 0;

    const thetaIndicator = Math.min(thetaPower / 80, 1);
    const ratioIndicator = Math.max(0, 1 - alphaThetaRatio / 3);
    const speedIndicator = reactionTime > 600 ? 0.8 : reactionTime > 450 ? 0.4 : 0.1;
    const microsleepIndicator = Math.min(microsleep / 0.1, 1);

    return (thetaIndicator * 0.3 + ratioIndicator * 0.25 + speedIndicator * 0.25 + microsleepIndicator * 0.2);
  }

  calculateStressIndicators(features) {
    const betaPower = features.beta_power || 0;
    const heartRate = features.heart_rate || 70;
    const skinConductance = features.skin_conductance || 0;
    const hrv = features.heart_rate_variability || 50;

    const betaIndicator = Math.min(betaPower / 50, 1);
    const hrIndicator = heartRate > 90 ? 0.8 : heartRate > 80 ? 0.4 : 0.1;
    const scIndicator = Math.min(skinConductance / 5, 1);
    const hrvIndicator = hrv < 30 ? 0.8 : hrv < 40 ? 0.4 : 0.1;

    return (betaIndicator * 0.3 + hrIndicator * 0.3 + scIndicator * 0.2 + hrvIndicator * 0.2);
  }

  calculateEngagementIndicators(features) {
    const attentionIndex = features.attention_index || 0.5;
    const taskAccuracy = features.task_accuracy || 0.5;
    const alphaSuppression = features.alpha_suppression || 0;

    return (attentionIndex * 0.4 + taskAccuracy * 0.4 + alphaSuppression * 0.2);
  }

  calculateOptimalWindow(features) {
    const attention = features.attention_index || 0.5;
    const cognitiveLoad = features.cognitive_load || 0.5;
    const stress = this.calculateStressIndicators(features);

    const optimality = attention * (1 - cognitiveLoad) * (1 - stress);

    if (optimality > 0.7) return 'extended';
    if (optimality > 0.5) return 'moderate';
    return 'limited';
  }

  /**
   * Store prediction for trend analysis
   */
  async storePrediction(userId, prediction) {
    try {
      if (!userId) return;

      const userHistory = this.predictionHistory.get(userId) || [];
      userHistory.push({
        timestamp: prediction.timestamp,
        currentState: prediction.currentState,
        statePredictions: prediction.statePredictions,
        features: prediction.features
      });

      // Keep only recent history (last 1000 predictions)
      if (userHistory.length > 1000) {
        userHistory.splice(0, userHistory.length - 1000);
      }

      this.predictionHistory.set(userId, userHistory);

    } catch (error) {
      this.logger.error('Prediction storage failed:', error);
    }
  }

  /**
   * Get user's brain state history and patterns
   */
  async getBrainStateHistory(userId, timeRange = '24h') {
    try {
      const userHistory = this.predictionHistory.get(userId) || [];
      const now = Date.now();
      const rangeMs = this.parseTimeRange(timeRange);

      const filteredHistory = userHistory.filter(entry => 
        now - entry.timestamp <= rangeMs
      );

      if (filteredHistory.length === 0) {
        return { history: [], patterns: {}, trends: {} };
      }

      // Analyze patterns
      const patterns = this.analyzeBrainStatePatterns(filteredHistory);
      const trends = this.analyzeBrainStateTrends(filteredHistory);

      return {
        history: filteredHistory,
        patterns,
        trends,
        summary: {
          dominantState: this.findDominantState(filteredHistory),
          averageConfidence: mean(filteredHistory.map(h => h.currentState.confidence)),
          stateDistribution: this.calculateStateDistribution(filteredHistory)
        }
      };

    } catch (error) {
      this.logger.error('Brain state history analysis failed:', error);
      throw error;
    }
  }

  /**
   * Analyze brain state patterns
   */
  analyzeBrainStatePatterns(history) {
    const patterns = {
      stateDurations: {},
      stateTransitions: {},
      circadianPatterns: {},
      optimalStates: []
    };

    // Calculate state durations
    let currentState = null;
    let stateStart = null;
    const durations = {};

    for (const entry of history) {
      if (entry.currentState.state !== currentState) {
        if (currentState && stateStart) {
          const duration = entry.timestamp - stateStart;
          durations[currentState] = (durations[currentState] || 0) + duration;
        }
        currentState = entry.currentState.state;
        stateStart = entry.timestamp;
      }
    }

    patterns.stateDurations = durations;

    // Find optimal states (high confidence + beneficial states)
    const optimalStateEntries = history.filter(entry => 
      entry.currentState.confidence > 0.7 && 
      ['focused', 'peak_performance', 'relaxed'].includes(entry.currentState.state)
    );

    patterns.optimalStates = optimalStateEntries.map(entry => ({
      state: entry.currentState.state,
      confidence: entry.currentState.confidence,
      timestamp: entry.timestamp
    }));

    return patterns;
  }

  /**
   * Analyze brain state trends
   */
  analyzeBrainStateTrends(history) {
    const trends = {
      stateStability: {},
      performanceCorrelation: {},
      timeOfDayPatterns: {}
    };

    // Calculate state stability
    const stateChanges = [];
    let lastState = null;
    let lastChangeTime = null;

    for (const entry of history) {
      if (lastState && entry.currentState.state !== lastState) {
        stateChanges.push({
          from: lastState,
          to: entry.currentState.state,
          timeBetween: entry.timestamp - lastChangeTime,
          confidence: entry.currentState.confidence
        });
        lastChangeTime = entry.timestamp;
      }
      lastState = entry.currentState.state;
    }

    // Calculate average time in each state
    for (const change of stateChanges) {
      if (!trends.stateStability[change.from]) {
        trends.stateStability[change.from] = [];
      }
      trends.stateStability[change.from].push(change.timeBetween);
    }

    return trends;
  }

  findDominantState(history) {
    const stateCounts = {};
    for (const entry of history) {
      stateCounts[entry.currentState.state] = (stateCounts[entry.currentState.state] || 0) + 1;
    }

    return Object.keys(stateCounts).reduce((a, b) => 
      stateCounts[a] > stateCounts[b] ? a : b
    );
  }

  calculateStateDistribution(history) {
    const distribution = {};
    const total = history.length;

    for (const entry of history) {
      const state = entry.currentState.state;
      distribution[state] = (distribution[state] || 0) + 1;
    }

    // Convert to percentages
    for (const state in distribution) {
      distribution[state] = (distribution[state] / total) * 100;
    }

    return distribution;
  }

  parseTimeRange(timeRange) {
    const units = {
      'h': 3600000,
      'm': 60000,
      's': 1000
    };
    
    const match = timeRange.match(/(\d+)([hms])/);
    if (!match) return 86400000; // Default 24 hours
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    return value * (units[unit] || 3600000);
  }

  /**
   * Create personalized user profile for better predictions
   */
  async createUserProfile(userId, historicalData) {
    try {
      const profile = {
        userId,
        baselineMetrics: {},
        statePreferences: {},
        optimalConditions: {},
        createdAt: Date.now()
      };

      // Analyze historical data to create baseline
      if (historicalData && historicalData.length > 10) {
        // Calculate baseline attention patterns
        const attentionScores = historicalData.map(d => d.attentionScore || 0.5);
        profile.baselineMetrics.averageAttention = mean(attentionScores);
        profile.baselineMetrics.attentionVariability = standardDeviation(attentionScores);

        // Identify optimal conditions
        const optimalEntries = historicalData.filter(d => d.state === 'peak_performance' || d.state === 'focused');
        if (optimalEntries.length > 0) {
          profile.optimalConditions = this.extractOptimalConditions(optimalEntries);
        }

        // Calculate state transition preferences
        profile.statePreferences = this.calculateStatePreferences(historicalData);
      }

      this.userProfiles.set(userId, profile);
      this.logger.info(`User profile created for ${userId}`);
      
      return { created: true, profile };

    } catch (error) {
      this.logger.error('User profile creation failed:', error);
      throw error;
    }
  }

  extractOptimalConditions(optimalEntries) {
    // Extract conditions that lead to optimal states
    const conditions = {
      timeOfDay: {},
      environmentalFactors: {},
      taskTypes: {}
    };

    for (const entry of optimalEntries) {
      const hour = new Date(entry.timestamp).getHours();
      conditions.timeOfDay[hour] = (conditions.timeOfDay[hour] || 0) + 1;

      if (entry.environment) {
        Object.assign(conditions.environmentalFactors, entry.environment);
      }

      if (entry.taskType) {
        conditions.taskTypes[entry.taskType] = (conditions.taskTypes[entry.taskType] || 0) + 1;
      }
    }

    return conditions;
  }

  calculateStatePreferences(historicalData) {
    const preferences = {};
    
    for (const entry of historicalData) {
      if (!preferences[entry.state]) {
        preferences[entry.state] = { count: 0, totalConfidence: 0 };
      }
      preferences[entry.state].count++;
      preferences[entry.state].totalConfidence += entry.confidence || 0.5;
    }

    // Calculate averages and create multipliers
    for (const state in preferences) {
      const data = preferences[state];
      const averageConfidence = data.totalConfidence / data.count;
      
      // Create multiplier for prediction adjustment
      preferences[state].multiplier = averageConfidence > 0.7 ? 1.2 : averageConfidence < 0.3 ? 0.8 : 1.0;
    }

    return preferences;
  }
}

module.exports = BrainStatePredictionEngine;