const { mean, standardDeviation } = require('simple-statistics');

class EmotionDetectionEngine {
  constructor(logger) {
    this.logger = logger;
    this.emotionCategories = ['joy', 'stress', 'anxiety', 'fatigue', 'focus', 'calm', 'excitement', 'sadness'];
    this.emotionModels = new Map();
    this.defaultConfidence = 0.7;
    
    // Initialize basic emotion detection models
    this.initializeEmotionModels();
  }

  /**
   * Initialize pre-trained emotion detection models
   */
  initializeEmotionModels() {
    // Joy detection model - based on alpha wave patterns
    this.emotionModels.set('joy', {
      features: ['alpha_power', 'beta_alpha_ratio', 'gamma_power'],
      weights: [0.4, 0.3, 0.3],
      threshold: 0.6,
      description: 'Detects joy through increased alpha and gamma activity'
    });

    // Stress detection model - based on beta wave dominance
    this.emotionModels.set('stress', {
      features: ['beta_power', 'beta_alpha_ratio', 'heart_rate_variability'],
      weights: [0.5, 0.3, 0.2],
      threshold: 0.7,
      description: 'Identifies stress through elevated beta waves and reduced HRV'
    });

    // Anxiety detection model - based on gamma and beta patterns
    this.emotionModels.set('anxiety', {
      features: ['gamma_power', 'beta_power', 'theta_beta_ratio'],
      weights: [0.4, 0.4, 0.2],
      threshold: 0.65,
      description: 'Detects anxiety through high gamma and beta activity'
    });

    // Fatigue detection model - based on theta dominance
    this.emotionModels.set('fatigue', {
      features: ['theta_power', 'alpha_theta_ratio', 'reaction_time'],
      weights: [0.5, 0.3, 0.2],
      threshold: 0.7,
      description: 'Identifies fatigue through increased theta waves'
    });

    // Focus detection model - based on alpha suppression
    this.emotionModels.set('focus', {
      features: ['alpha_suppression', 'beta_gamma_ratio', 'attention_index'],
      weights: [0.4, 0.3, 0.3],
      threshold: 0.75,
      description: 'Detects focus through alpha suppression and beta dominance'
    });

    this.logger.info('Emotion detection models initialized');
  }

  /**
   * Detect emotions from neural signal data
   */
  async detectEmotions(signalData, metadata = {}) {
    try {
      const {
        channelData,
        frequencyBands,
        heartRate,
        eyeTracking,
        physiologicalData = {}
      } = signalData;

      // Extract features from neural signals
      const neuralFeatures = this.extractNeuralFeatures(channelData, frequencyBands);
      
      // Extract physiological features
      const physiologicalFeatures = this.extractPhysiologicalFeatures({
        heartRate,
        eyeTracking,
        ...physiologicalData
      });

      // Combine features for emotion detection
      const combinedFeatures = { ...neuralFeatures, ...physiologicalFeatures };

      // Detect each emotion category
      const emotionScores = {};
      
      for (const emotion of this.emotionCategories) {
        const score = await this.detectEmotion(emotion, combinedFeatures);
        emotionScores[emotion] = {
          score: score.value,
          confidence: score.confidence,
          features: score.usedFeatures
        };
      }

      // Calculate primary emotion (highest score above threshold)
      const primaryEmotion = this.calculatePrimaryEmotion(emotionScores);

      // Calculate emotion valence and arousal
      const valenceArousal = this.calculateValenceArousal(emotionScores);

      const result = {
        emotionScores,
        primaryEmotion,
        valenceArousal,
        timestamp: Date.now(),
        metadata: {
          features: combinedFeatures,
          processingConfig: metadata.config || 'default'
        }
      };

      this.logger.info(`Emotion detection completed - Primary: ${primaryEmotion.emotion}`);
      return result;

    } catch (error) {
      this.logger.error('Emotion detection failed:', error);
      throw error;
    }
  }

  /**
   * Extract neural features from signal data
   */
  extractNeuralFeatures(channelData, frequencyBands = {}) {
    const features = {};

    try {
      // Calculate power in different frequency bands
      if (frequencyBands.delta) features.delta_power = this.calculateBandPower(channelData, frequencyBands.delta);
      if (frequencyBands.theta) features.theta_power = this.calculateBandPower(channelData, frequencyBands.theta);
      if (frequencyBands.alpha) features.alpha_power = this.calculateBandPower(channelData, frequencyBands.alpha);
      if (frequencyBands.beta) features.beta_power = this.calculateBandPower(channelData, frequencyBands.beta);
      if (frequencyBands.gamma) features.gamma_power = this.calculateBandPower(channelData, frequencyBands.gamma);

      // Calculate band ratios
      features.beta_alpha_ratio = features.beta_power / Math.max(features.alpha_power, 0.001);
      features.theta_beta_ratio = features.theta_power / Math.max(features.beta_power, 0.001);
      features.alpha_theta_ratio = features.alpha_power / Math.max(features.theta_power, 0.001);
      features.gamma_beta_ratio = features.gamma_power / Math.max(features.beta_power, 0.001);

      // Calculate alpha suppression (indicator of focus)
      features.alpha_suppression = this.calculateAlphaSuppression(channelData);

      // Calculate frontal asymmetry (emotional valence indicator)
      features.frontal_asymmetry = this.calculateFrontalAsymmetry(channelData);

      // Calculate attention index
      features.attention_index = this.calculateAttentionIndex(channelData);

      // Calculate coherence between channels
      features.channel_coherence = this.calculateChannelCoherence(channelData);

    } catch (error) {
      this.logger.error('Neural feature extraction failed:', error);
    }

    return features;
  }

  /**
   * Extract physiological features
   */
  extractPhysiologicalFeatures(data) {
    const features = {};

    try {
      const { heartRate, heartRateVariability, eyeTracking, skinConductance } = data;

      if (heartRate) {
        features.heart_rate = heartRate;
        features.heart_rate_zscore = this.normalizeValue(heartRate, 70, 15); // Normal HR ~70±15
      }

      if (heartRateVariability) {
        features.hrv = heartRateVariability;
        features.hrv_zscore = this.normalizeValue(heartRateVariability, 50, 20);
      }

      if (eyeTracking) {
        features.pupil_dilation = eyeTracking.pupilDilation || 0;
        features.blink_rate = eyeTracking.blinkRate || 0;
        features.fixation_duration = eyeTracking.fixationDuration || 0;
      }

      if (skinConductance) {
        features.skin_conductance = skinConductance;
      }

      // Calculate stress index from physiological data
      features.physiological_stress = this.calculatePhysiologicalStress(data);

    } catch (error) {
      this.logger.error('Physiological feature extraction failed:', error);
    }

    return features;
  }

  /**
   * Detect specific emotion using model
   */
  async detectEmotion(emotion, features) {
    try {
      const model = this.emotionModels.get(emotion);
      if (!model) {
        throw new Error(`Emotion model not found: ${emotion}`);
      }

      let score = 0;
      const usedFeatures = [];

      // Calculate weighted score based on model features
      for (let i = 0; i < model.features.length; i++) {
        const featureName = model.features[i];
        const weight = model.weights[i];
        
        if (features[featureName] !== undefined) {
          const normalizedValue = this.normalizeFeatureValue(featureName, features[featureName]);
          score += normalizedValue * weight;
          usedFeatures.push(featureName);
        }
      }

      // Apply non-linear activation (sigmoid-like)
      const activatedScore = 1 / (1 + Math.exp(-5 * (score - 0.5)));

      // Calculate confidence based on feature availability
      const confidence = this.calculateConfidence(usedFeatures, model.features);

      return {
        value: Math.min(Math.max(activatedScore, 0), 1), // Clamp between 0 and 1
        confidence,
        usedFeatures
      };

    } catch (error) {
      this.logger.error(`Emotion detection failed for ${emotion}:`, error);
      return {
        value: 0,
        confidence: 0.1,
        usedFeatures: []
      };
    }
  }

  /**
   * Calculate primary emotion from scores
   */
  calculatePrimaryEmotion(emotionScores) {
    let primaryEmotion = { emotion: 'neutral', score: 0, confidence: 0 };

    for (const [emotion, data] of Object.entries(emotionScores)) {
      if (data.score > primaryEmotion.score && data.confidence > 0.3) {
        primaryEmotion = {
          emotion,
          score: data.score,
          confidence: data.confidence
        };
      }
    }

    return primaryEmotion;
  }

  /**
   * Calculate valence and arousal dimensions
   */
  calculateValenceArousal(emotionScores) {
    // Simplified valence/arousal calculation
    const joyWeight = emotionScores.joy?.score || 0;
    const stressWeight = emotionScores.stress?.score || 0;
    const anxietyWeight = emotionScores.anxiety?.score || 0;
    const focusWeight = emotionScores.focus?.score || 0;
    const fatigueWeight = emotionScores.fatigue?.score || 0;

    // Valence: positive emotions (joy, focus) vs negative (stress, anxiety)
    const valence = (joyWeight + focusWeight) - (stressWeight + anxietyWeight);
    
    // Arousal: high energy emotions vs calm states
    const arousal = (stressWeight + anxietyWeight + focusWeight) - (fatigueWeight + joyWeight * 0.5);

    return {
      valence: Math.max(-1, Math.min(1, valence)),
      arousal: Math.max(-1, Math.min(1, arousal)),
      interpretation: this.interpretValenceArousal(valence, arousal)
    };
  }

  /**
   * Interpret valence-arousal combination
   */
  interpretValenceArousal(valence, arousal) {
    if (valence > 0.3 && arousal > 0.3) return 'excited/happy';
    if (valence > 0.3 && arousal < -0.3) return 'calm/relaxed';
    if (valence < -0.3 && arousal > 0.3) return 'stressed/anxious';
    if (valence < -0.3 && arousal < -0.3) return 'depressed/tired';
    if (Math.abs(valence) < 0.3 && Math.abs(arousal) < 0.3) return 'neutral';
    return 'mixed_emotions';
  }

  // Helper methods

  calculateBandPower(channelData, bandRange) {
    // Simplified band power calculation
    // In production, use proper FFT and power spectral density
    const totalPower = channelData.reduce((sum, channel) => 
      sum + channel.reduce((chSum, sample) => chSum + Math.pow(sample, 2), 0), 0
    );
    return totalPower / channelData.length;
  }

  calculateAlphaSuppression(channelData) {
    // Calculate alpha suppression (lower values indicate better focus)
    const alphaPower = this.calculateBandPower(channelData, [8, 12]);
    const baselinePower = this.calculateBandPower(channelData, [0.5, 4]);
    return Math.max(0, 1 - (alphaPower / Math.max(baselinePower, 0.001)));
  }

  calculateFrontalAsymmetry(channelData) {
    // Simplified frontal asymmetry (F3-F4 for left-right frontal areas)
    if (channelData.length < 2) return 0;
    
    const leftFrontal = channelData[0] || [];
    const rightFrontal = channelData[1] || [];
    
    const leftPower = this.calculateBandPower([leftFrontal], [8, 12]);
    const rightPower = this.calculateBandPower([rightFrontal], [8, 12]);
    
    return Math.log(Math.max(rightPower, 0.001) / Math.max(leftPower, 0.001));
  }

  calculateAttentionIndex(channelData) {
    // Calculate attention based on beta/alpha ratio and signal quality
    const betaPower = this.calculateBandPower(channelData, [13, 30]);
    const alphaPower = this.calculateBandPower(channelData, [8, 12]);
    const signalQuality = this.calculateSignalQuality(channelData);
    
    return (betaPower / Math.max(alphaPower, 0.001)) * signalQuality;
  }

  calculateChannelCoherence(channelData) {
    if (channelData.length < 2) return 0;
    
    // Simplified coherence calculation
    const coherenceSum = 0;
    let pairCount = 0;
    
    for (let i = 0; i < channelData.length - 1; i++) {
      for (let j = i + 1; j < channelData.length; j++) {
        const coherence = this.calculateCrossCorrelation(channelData[i], channelData[j]);
        // coherenceSum += Math.abs(coherence);
        pairCount++;
      }
    }
    
    return pairCount > 0 ? coherenceSum / pairCount : 0;
  }

  calculateCrossCorrelation(signal1, signal2) {
    // Simplified cross-correlation
    const minLength = Math.min(signal1.length, signal2.length);
    if (minLength === 0) return 0;
    
    let correlation = 0;
    for (let i = 0; i < minLength; i++) {
      correlation += signal1[i] * signal2[i];
    }
    
    return correlation / minLength;
  }

  calculateSignalQuality(channelData) {
    // Calculate signal quality based on noise levels
    const qualityScores = channelData.map(channel => {
      const meanVal = mean(channel);
      const stdVal = standardDeviation(channel);
      // Higher std relative to mean indicates more noise
      return Math.max(0, 1 - (stdVal / Math.max(Math.abs(meanVal), 1)));
    });
    
    return mean(qualityScores);
  }

  calculatePhysiologicalStress(data) {
    let stressScore = 0;
    let factorCount = 0;

    if (data.heartRate && data.heartRate > 90) {
      stressScore += 0.3;
      factorCount++;
    }

    if (data.heartRateVariability && data.heartRateVariability < 30) {
      stressScore += 0.3;
      factorCount++;
    }

    if (data.skinConductance && data.skinConductance > 5) {
      stressScore += 0.4;
      factorCount++;
    }

    return factorCount > 0 ? stressScore / factorCount : 0;
  }

  normalizeValue(value, mean, std) {
    return (value - mean) / std;
  }

  normalizeFeatureValue(featureName, value) {
    // Normalize features to 0-1 range based on typical ranges
    const ranges = {
      'alpha_power': [0, 100],
      'beta_power': [0, 50],
      'gamma_power': [0, 20],
      'theta_power': [0, 80],
      'beta_alpha_ratio': [0, 5],
      'heart_rate': [40, 180],
      'hrv': [10, 100],
      'pupil_dilation': [2, 8],
      'attention_index': [0, 3]
    };

    const range = ranges[featureName];
    if (!range) return Math.max(0, Math.min(1, value));

    const normalized = (value - range[0]) / (range[1] - range[0]);
    return Math.max(0, Math.min(1, normalized));
  }

  calculateConfidence(usedFeatures, totalFeatures) {
    return Math.min(1, usedFeatures.length / totalFeatures.length * 1.2);
  }

  /**
   * Get emotion detection models and their descriptions
   */
  getEmotionModels() {
    const models = {};
    for (const [emotion, model] of this.emotionModels.entries()) {
      models[emotion] = {
        description: model.description,
        features: model.features,
        threshold: model.threshold
      };
    }
    return models;
  }

  /**
   * Train custom emotion model for specific user/domain
   */
  async trainCustomModel(tenantId, emotion, trainingData) {
    try {
      // In production, this would involve proper ML model training
      // For now, we'll create a simple weighted model based on the data
      
      const features = trainingData.features;
      const labels = trainingData.labels;
      
      // Calculate feature weights based on correlation with labels
      const weights = features.map((feature, index) => {
        const featureValues = feature.map(f => f.value);
        const correlations = this.calculateFeatureCorrelations(featureValues, labels);
        return Math.abs(correlations.mean);
      });
      
      // Normalize weights
      const totalWeight = weights.reduce((sum, w) => sum + w, 0);
      const normalizedWeights = weights.map(w => w / totalWeight);
      
      // Update model
      const model = this.emotionModels.get(emotion) || {
        features: [],
        weights: [],
        threshold: 0.6,
        description: `Custom ${emotion} model`
      };
      
      model.features = trainingData.featureNames;
      model.weights = normalizedWeights;
      
      this.emotionModels.set(emotion, model);
      
      this.logger.info(`Custom ${emotion} model trained for tenant ${tenantId}`);
      return { trained: true, model: { emotion, weights: normalizedWeights } };
      
    } catch (error) {
      this.logger.error(`Custom model training failed for ${emotion}:`, error);
      throw error;
    }
  }

  calculateFeatureCorrelations(features, labels) {
    const featureMean = mean(features);
    const labelMean = mean(labels);
    
    let numerator = 0;
    let featureSumSq = 0;
    let labelSumSq = 0;
    
    for (let i = 0; i < features.length; i++) {
      const featureDiff = features[i] - featureMean;
      const labelDiff = labels[i] - labelMean;
      
      numerator += featureDiff * labelDiff;
      featureSumSq += featureDiff * featureDiff;
      labelSumSq += labelDiff * labelDiff;
    }
    
    const denominator = Math.sqrt(featureSumSq * labelSumSq);
    return denominator === 0 ? 0 : numerator / denominator;
  }
}

module.exports = EmotionDetectionEngine;