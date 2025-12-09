const { mean, standardDeviation } = require('simple-statistics');

class AttentionScoringEngine {
  constructor(logger) {
    this.logger = logger;
    this.attentionMetrics = ['focus', 'cognitive_load', 'reaction_time', 'working_memory', 'sustained_attention'];
    this.attentionStates = ['focused', 'distracted', 'fatigued', 'overloaded', 'flow'];
    this.baselineData = new Map(); // Store user baselines
    this.attentionHistory = new Map(); // Store historical attention data
  }

  /**
   * Calculate comprehensive attention metrics from neural signals
   */
  async calculateAttentionMetrics(signalData, metadata = {}) {
    try {
      const {
        channelData,
        frequencyBands,
        behavioralData = {},
        previousMetrics = {}
      } = signalData;

      // Extract attention-related features
      const features = this.extractAttentionFeatures(channelData, frequencyBands, behavioralData);

      // Calculate individual attention metrics
      const attentionScores = {
        focus: await this.calculateFocusScore(features),
        cognitive_load: await this.calculateCognitiveLoad(features),
        reaction_time: await this.calculateReactionTime(features, behavioralData),
        working_memory: await this.calculateWorkingMemory(features),
        sustained_attention: await this.calculateSustainedAttention(features, previousMetrics)
      };

      // Calculate overall attention index
      const overallAttention = this.calculateOverallAttention(attentionScores);

      // Detect current attention state
      const attentionState = this.detectAttentionState(attentionScores, overallAttention);

      // Calculate confidence metrics
      const confidence = this.calculateAttentionConfidence(features, attentionScores);

      const result = {
        attentionScores,
        overallAttention,
        attentionState,
        confidence,
        timestamp: Date.now(),
        features,
        metadata: {
          signalQuality: this.assessSignalQuality(channelData),
          baselineAdjustment: metadata.useBaseline || false
        }
      };

      this.logger.info(`Attention metrics calculated - State: ${attentionState.state}, Score: ${overallAttention.toFixed(2)}`);
      return result;

    } catch (error) {
      this.logger.error('Attention scoring failed:', error);
      throw error;
    }
  }

  /**
   * Extract features relevant to attention assessment
   */
  extractAttentionFeatures(channelData, frequencyBands, behavioralData) {
    const features = {};

    try {
      // Neural features
      if (frequencyBands) {
        // Alpha suppression (indicator of focus)
        features.alpha_suppression = this.calculateAlphaSuppression(channelData, frequencyBands);
        
        // Beta/Alpha ratio (attention engagement)
        features.beta_alpha_ratio = this.calculateBetaAlphaRatio(frequencyBands);
        
        // Gamma activity (high-level cognitive processing)
        features.gamma_activity = frequencyBands.gamma || 0;
        
        // Theta activity (drowsiness indicator)
        features.theta_activity = frequencyBands.theta || 0;
      }

      // EEG coherence and connectivity
      features.frontal_coherence = this.calculateFrontalCoherence(channelData);
      features.parietal_coherence = this.calculateParietalCoherence(channelData);
      features.global_coherence = this.calculateGlobalCoherence(channelData);

      // Behavioral features
      if (behavioralData.reactionTime) {
        features.reaction_time = behavioralData.reactionTime;
        features.reaction_time_consistency = this.calculateReactionTimeConsistency(behavioralData.reactionTime);
      }

      if (behavioralData.taskPerformance) {
        features.task_accuracy = behavioralData.taskPerformance.accuracy || 0;
        features.task_speed = behavioralData.taskPerformance.speed || 0;
      }

      if (behavioralData.eyeTracking) {
        features.fixation_stability = this.calculateFixationStability(behavioralData.eyeTracking);
        features.saccade_frequency = this.calculateSaccadeFrequency(behavioralData.eyeTracking);
      }

      // Signal quality features
      features.signal_quality = this.assessSignalQuality(channelData);
      features.movement_artifact = this.detectMovementArtifact(channelData);

      // Cognitive load indicators
      features.multitasking_load = this.estimateMultitaskingLoad(channelData);
      features.task_difficulty = this.estimateTaskDifficulty(behavioralData);

    } catch (error) {
      this.logger.error('Attention feature extraction failed:', error);
    }

    return features;
  }

  /**
   * Calculate focus score based on neural patterns
   */
  async calculateFocusScore(features) {
    try {
      let focusScore = 0;
      let factorCount = 0;

      // Alpha suppression indicates focus
      if (features.alpha_suppression !== undefined) {
        focusScore += features.alpha_suppression * 0.3;
        factorCount++;
      }

      // Beta/Alpha ratio indicates attention engagement
      if (features.beta_alpha_ratio !== undefined) {
        const normalizedRatio = Math.min(features.beta_alpha_ratio / 2, 1); // Normalize to 0-1
        focusScore += normalizedRatio * 0.25;
        factorCount++;
      }

      // Signal quality affects focus measurement
      if (features.signal_quality !== undefined) {
        focusScore *= features.signal_quality; // Reduce score if signal quality is poor
        factorCount++;
      }

      // Frontal coherence indicates attention control
      if (features.frontal_coherence !== undefined) {
        focusScore += features.frontal_coherence * 0.2;
        factorCount++;
      }

      // Task performance affects focus assessment
      if (features.task_accuracy !== undefined) {
        focusScore += features.task_accuracy * 0.25;
        factorCount++;
      }

      const finalScore = factorCount > 0 ? focusScore / factorCount : 0;
      const confidence = this.calculateScoreConfidence(factorCount, 5);

      return {
        score: Math.max(0, Math.min(1, finalScore)),
        confidence,
        components: {
          alpha_suppression: features.alpha_suppression || 0,
          beta_alpha_ratio: features.beta_alpha_ratio || 0,
          frontal_coherence: features.frontal_coherence || 0,
          task_accuracy: features.task_accuracy || 0
        }
      };

    } catch (error) {
      this.logger.error('Focus score calculation failed:', error);
      return { score: 0, confidence: 0.1, components: {} };
    }
  }

  /**
   * Calculate cognitive load based on brain activity patterns
   */
  async calculateCognitiveLoad(features) {
    try {
      let loadScore = 0;
      let factorCount = 0;

      // Gamma activity indicates high cognitive load
      if (features.gamma_activity !== undefined) {
        const normalizedGamma = Math.min(features.gamma_activity / 20, 1);
        loadScore += normalizedGamma * 0.4;
        factorCount++;
      }

      // Low frontal coherence can indicate cognitive load
      if (features.frontal_coherence !== undefined) {
        const coherenceLoad = Math.max(0, 1 - features.frontal_coherence);
        loadScore += coherenceLoad * 0.2;
        factorCount++;
      }

      // Task difficulty estimation
      if (features.task_difficulty !== undefined) {
        loadScore += features.task_difficulty * 0.3;
        factorCount++;
      }

      // Multitasking load
      if (features.multitasking_load !== undefined) {
        loadScore += features.multitasking_load * 0.1;
        factorCount++;
      }

      // Reaction time consistency (inconsistency can indicate high load)
      if (features.reaction_time_consistency !== undefined) {
        const loadFromInconsistency = Math.max(0, 1 - features.reaction_time_consistency);
        loadScore += loadFromInconsistency * 0.2;
        factorCount++;
      }

      const finalScore = factorCount > 0 ? loadScore / factorCount : 0;
      const confidence = this.calculateScoreConfidence(factorCount, 6);

      return {
        score: Math.max(0, Math.min(1, finalScore)),
        confidence,
        components: {
          gamma_activity: features.gamma_activity || 0,
          frontal_coherence: features.frontal_coherence || 0,
          task_difficulty: features.task_difficulty || 0,
          multitasking_load: features.multitasking_load || 0
        },
        interpretation: this.interpretCognitiveLoad(finalScore)
      };

    } catch (error) {
      this.logger.error('Cognitive load calculation failed:', error);
      return { 
        score: 0, 
        confidence: 0.1, 
        components: {}, 
        interpretation: 'low' 
      };
    }
  }

  /**
   * Calculate reaction time metrics
   */
  async calculateReactionTime(features, behavioralData) {
    try {
      if (!features.reaction_time) {
        return { 
          score: 0.5, 
          confidence: 0.1, 
          message: 'No reaction time data available' 
        };
      }

      const reactionTime = features.reaction_time;
      const consistency = features.reaction_time_consistency || 0.5;

      // Normalize reaction time (300ms = optimal, 600ms+ = slow)
      let speedScore = 1;
      if (reactionTime <= 300) speedScore = 1;
      else if (reactionTime >= 600) speedScore = 0;
      else speedScore = (600 - reactionTime) / 300;

      // Consistency score (lower standard deviation = higher consistency)
      const consistencyScore = Math.max(0, Math.min(1, consistency));

      // Combined score
      const overallScore = (speedScore * 0.6) + (consistencyScore * 0.4);
      const confidence = this.calculateScoreConfidence(2, 2);

      return {
        score: overallScore,
        confidence,
        metrics: {
          reaction_time: reactionTime,
          consistency: consistencyScore,
          speed_score: speedScore
        },
        interpretation: this.interpretReactionTime(reactionTime, overallScore)
      };

    } catch (error) {
      this.logger.error('Reaction time calculation failed:', error);
      return { 
        score: 0.5, 
        confidence: 0.1, 
        metrics: {}, 
        interpretation: 'average' 
      };
    }
  }

  /**
   * Calculate working memory performance
   */
  async calculateWorkingMemory(features) {
    try {
      let memoryScore = 0;
      let factorCount = 0;

      // Theta/Alpha ratio can indicate working memory load
      if (features.theta_activity !== undefined && features.alpha_suppression !== undefined) {
        const thetaAlphaRatio = features.theta_activity / Math.max(features.alpha_suppression, 0.1);
        const normalizedRatio = Math.min(thetaAlphaRatio / 10, 1);
        memoryScore += normalizedRatio * 0.3;
        factorCount++;
      }

      // Frontal coherence indicates working memory control
      if (features.frontal_coherence !== undefined) {
        memoryScore += features.frontal_coherence * 0.4;
        factorCount++;
      }

      // Task performance can reflect working memory capacity
      if (features.task_accuracy !== undefined) {
        memoryScore += features.task_accuracy * 0.3;
        factorCount++;
      }

      const finalScore = factorCount > 0 ? memoryScore / factorCount : 0;
      const confidence = this.calculateScoreConfidence(factorCount, 3);

      return {
        score: Math.max(0, Math.min(1, finalScore)),
        confidence,
        components: {
          theta_alpha_ratio: features.theta_activity && features.alpha_suppression ? 
            features.theta_activity / Math.max(features.alpha_suppression, 0.1) : 0,
          frontal_coherence: features.frontal_coherence || 0,
          task_accuracy: features.task_accuracy || 0
        },
        interpretation: this.interpretWorkingMemory(finalScore)
      };

    } catch (error) {
      this.logger.error('Working memory calculation failed:', error);
      return { 
        score: 0.5, 
        confidence: 0.1, 
        components: {}, 
        interpretation: 'average' 
      };
    }
  }

  /**
   * Calculate sustained attention over time
   */
  async calculateSustainedAttention(features, previousMetrics) {
    try {
      const currentAttention = this.calculateInstantaneousAttention(features);
      
      if (!previousMetrics || !previousMetrics.overallAttention) {
        return {
          score: currentAttention,
          confidence: 0.5,
          trend: 'insufficient_data',
          duration: 0
        };
      }

      // Calculate attention stability over recent time window
      const stability = this.calculateAttentionStability(currentAttention, previousMetrics);
      
      // Detect attention drift
      const drift = this.calculateAttentionDrift(previousMetrics);
      
      // Calculate sustained attention score
      const sustainedScore = (currentAttention * 0.5) + (stability * 0.3) + ((1 - drift) * 0.2);
      
      const confidence = this.calculateScoreConfidence(3, 4);

      return {
        score: Math.max(0, Math.min(1, sustainedScore)),
        confidence,
        metrics: {
          instantaneous: currentAttention,
          stability: stability,
          drift: drift,
          trend: this.interpretAttentionTrend(stability, drift)
        }
      };

    } catch (error) {
      this.logger.error('Sustained attention calculation failed:', error);
      return { 
        score: 0.5, 
        confidence: 0.1, 
        metrics: {}, 
        trend: 'unknown' 
      };
    }
  }

  /**
   * Calculate overall attention index
   */
  calculateOverallAttention(attentionScores) {
    try {
      // Weighted combination of attention metrics
      const weights = {
        focus: 0.3,
        cognitive_load: 0.2, // Inverted - lower load is better for attention
        reaction_time: 0.2,
        working_memory: 0.15,
        sustained_attention: 0.15
      };

      let overallScore = 0;
      let totalWeight = 0;

      for (const [metric, data] of Object.entries(attentionScores)) {
        if (data.score !== undefined && weights[metric]) {
          let score = data.score;
          
          // Invert cognitive load (high load reduces attention)
          if (metric === 'cognitive_load') {
            score = 1 - score;
          }
          
          overallScore += score * weights[metric];
          totalWeight += weights[metric];
        }
      }

      return totalWeight > 0 ? overallScore / totalWeight : 0.5;

    } catch (error) {
      this.logger.error('Overall attention calculation failed:', error);
      return 0.5;
    }
  }

  /**
   * Detect current attention state
   */
  detectAttentionState(attentionScores, overallAttention) {
    try {
      const { focus, cognitive_load, sustained_attention } = attentionScores;
      
      const focusScore = focus?.score || 0.5;
      const loadScore = cognitive_load?.score || 0.5;
      const sustainedScore = sustained_attention?.score || 0.5;

      // Decision logic for attention states
      if (focusScore > 0.7 && loadScore < 0.6 && sustainedScore > 0.6) {
        return { state: 'flow', confidence: 0.8 };
      } else if (focusScore > 0.6 && loadScore < 0.7) {
        return { state: 'focused', confidence: 0.7 };
      } else if (focusScore < 0.4 || sustainedScore < 0.4) {
        return { state: 'distracted', confidence: 0.6 };
      } else if (loadScore > 0.8) {
        return { state: 'overloaded', confidence: 0.7 };
      } else if (sustainedScore < 0.3) {
        return { state: 'fatigued', confidence: 0.6 };
      } else {
        return { state: 'neutral', confidence: 0.5 };
      }

    } catch (error) {
      this.logger.error('Attention state detection failed:', error);
      return { state: 'unknown', confidence: 0.1 };
    }
  }

  /**
   * Calculate confidence in attention measurements
   */
  calculateAttentionConfidence(features, attentionScores) {
    let confidenceFactors = 0;
    let totalFactors = 0;

    // Signal quality factor
    if (features.signal_quality !== undefined) {
      confidenceFactors += features.signal_quality;
      totalFactors++;
    }

    // Movement artifact factor
    if (features.movement_artifact !== undefined) {
      confidenceFactors += (1 - features.movement_artifact);
      totalFactors++;
    }

    // Number of available metrics
    const availableMetrics = Object.values(attentionScores).filter(m => m.score !== undefined).length;
    confidenceFactors += Math.min(availableMetrics / 5, 1);
    totalFactors++;

    return totalFactors > 0 ? confidenceFactors / totalFactors : 0.3;
  }

  // Helper methods

  calculateAlphaSuppression(channelData, frequencyBands) {
    // Calculate alpha suppression relative to baseline
    const alphaPower = frequencyBands.alpha || 0;
    const baselineAlpha = 10; // Typical baseline alpha power
    return Math.max(0, Math.min(1, 1 - (alphaPower / baselineAlpha)));
  }

  calculateBetaAlphaRatio(frequencyBands) {
    const betaPower = frequencyBands.beta || 0;
    const alphaPower = frequencyBands.alpha || 1;
    return betaPower / alphaPower;
  }

  calculateFrontalCoherence(channelData) {
    if (channelData.length < 2) return 0;
    
    // Calculate coherence between frontal channels (simplified)
    const leftFrontal = channelData[0] || [];
    const rightFrontal = channelData[1] || [];
    
    return this.calculateCrossCorrelation(leftFrontal, rightFrontal);
  }

  calculateParietalCoherence(channelData) {
    if (channelData.length < 4) return 0;
    
    // Calculate coherence between parietal channels
    const parietalChannels = channelData.slice(2, Math.min(4, channelData.length));
    return this.calculateMultipleChannelCoherence(parietalChannels);
  }

  calculateGlobalCoherence(channelData) {
    if (channelData.length < 2) return 0;
    
    let totalCoherence = 0;
    let pairCount = 0;
    
    for (let i = 0; i < channelData.length - 1; i++) {
      for (let j = i + 1; j < channelData.length; j++) {
        const coherence = this.calculateCrossCorrelation(channelData[i], channelData[j]);
        totalCoherence += Math.abs(coherence);
        pairCount++;
      }
    }
    
    return pairCount > 0 ? totalCoherence / pairCount : 0;
  }

  calculateCrossCorrelation(signal1, signal2) {
    const minLength = Math.min(signal1.length, signal2.length);
    if (minLength === 0) return 0;
    
    let correlation = 0;
    for (let i = 0; i < minLength; i++) {
      correlation += signal1[i] * signal2[i];
    }
    
    return correlation / minLength;
  }

  calculateMultipleChannelCoherence(channels) {
    if (channels.length < 2) return 0;
    
    let totalCorrelation = 0;
    let pairCount = 0;
    
    for (let i = 0; i < channels.length - 1; i++) {
      for (let j = i + 1; j < channels.length; j++) {
        const correlation = this.calculateCrossCorrelation(channels[i], channels[j]);
        totalCorrelation += Math.abs(correlation);
        pairCount++;
      }
    }
    
    return pairCount > 0 ? totalCorrelation / pairCount : 0;
  }

  calculateReactionTimeConsistency(reactionTimes) {
    if (!Array.isArray(reactionTimes) || reactionTimes.length < 2) return 0.5;
    
    const meanRT = mean(reactionTimes);
    const stdRT = standardDeviation(reactionTimes);
    const cv = stdRT / meanRT; // Coefficient of variation
    
    return Math.max(0, Math.min(1, 1 - cv));
  }

  calculateFixationStability(eyeTracking) {
    if (!eyeTracking.fixations) return 0.5;
    
    const fixationDurations = eyeTracking.fixations.map(f => f.duration || 0);
    const meanDuration = mean(fixationDurations);
    const stdDuration = standardDeviation(fixationDurations);
    
    // Higher mean duration and lower variance = more stable fixation
    return Math.min(1, meanDuration / 200) * Math.max(0, 1 - stdDuration / meanDuration);
  }

  calculateSaccadeFrequency(eyeTracking) {
    if (!eyeTracking.saccades) return 0.5;
    
    const saccadeCount = eyeTracking.saccades.length;
    const timeWindow = eyeTracking.duration || 1000; // Default 1 second
    
    // Normalize to saccades per second
    const frequency = saccadeCount / (timeWindow / 1000);
    return Math.min(1, frequency / 3); // Normalize to 0-3 saccades/sec
  }

  assessSignalQuality(channelData) {
    if (!channelData || channelData.length === 0) return 0;
    
    const qualityScores = channelData.map(channel => {
      if (channel.length === 0) return 0;
      
      const meanVal = mean(channel);
      const stdVal = standardDeviation(channel);
      const signalToNoise = Math.abs(meanVal) / Math.max(stdVal, 0.001);
      
      return Math.min(1, signalToNoise / 10); // Normalize to 0-1
    });
    
    return mean(qualityScores);
  }

  detectMovementArtifact(channelData) {
    // Simple artifact detection based on sudden amplitude changes
    let artifactScore = 0;
    
    for (const channel of channelData) {
      if (channel.length < 10) continue;
      
      const amplitudeChanges = [];
      for (let i = 1; i < channel.length; i++) {
        amplitudeChanges.push(Math.abs(channel[i] - channel[i-1]));
      }
      
      const meanChange = mean(amplitudeChanges);
      const stdChange = standardDeviation(amplitudeChanges);
      
      // High variance in amplitude changes indicates artifacts
      const channelArtifact = Math.min(1, stdChange / meanChange);
      artifactScore += channelArtifact;
    }
    
    return channelData.length > 0 ? artifactScore / channelData.length : 0;
  }

  estimateMultitaskingLoad(channelData) {
    // Estimate multitasking load based on neural complexity
    if (channelData.length < 2) return 0.5;
    
    let complexity = 0;
    for (let i = 0; i < channelData.length - 1; i++) {
      for (let j = i + 1; j < channelData.length; j++) {
        const correlation = this.calculateCrossCorrelation(channelData[i], channelData[j]);
        complexity += Math.abs(1 - correlation); // More different = more complex
      }
    }
    
    const maxComplexity = (channelData.length * (channelData.length - 1)) / 2;
    return maxComplexity > 0 ? complexity / maxComplexity : 0.5;
  }

  estimateTaskDifficulty(behavioralData) {
    if (!behavioralData.taskPerformance) return 0.5;
    
    const { accuracy, speed } = behavioralData.taskPerformance;
    
    // Difficulty inversely related to performance
    const difficulty = 1 - ((accuracy + (1 - speed)) / 2);
    return Math.max(0, Math.min(1, difficulty));
  }

  calculateInstantaneousAttention(features) {
    // Quick attention assessment for sustained attention calculation
    const focusWeight = features.alpha_suppression || 0.5;
    const engagementWeight = Math.min(features.beta_alpha_ratio || 0.5, 1);
    const qualityWeight = features.signal_quality || 0.5;
    
    return (focusWeight * 0.4 + engagementWeight * 0.4 + qualityWeight * 0.2);
  }

  calculateAttentionStability(currentAttention, previousMetrics) {
    // Calculate how stable attention has been
    const previousAttention = previousMetrics.overallAttention || 0.5;
    const stability = 1 - Math.abs(currentAttention - previousAttention);
    return Math.max(0, Math.min(1, stability));
  }

  calculateAttentionDrift(previousMetrics) {
    // Detect gradual attention decline over time
    if (!previousMetrics.history || previousMetrics.history.length < 3) return 0;
    
    const recentScores = previousMetrics.history.slice(-5); // Last 5 measurements
    const trend = this.calculateTrend(recentScores);
    
    return Math.max(0, Math.min(1, -trend)); // Negative trend = drift
  }

  calculateTrend(values) {
    // Simple linear trend calculation
    const n = values.length;
    const x = Array.from({length: n}, (_, i) => i);
    const xMean = mean(x);
    const yMean = mean(values);
    
    let numerator = 0;
    let denominator = 0;
    
    for (let i = 0; i < n; i++) {
      numerator += (x[i] - xMean) * (values[i] - yMean);
      denominator += (x[i] - xMean) ** 2;
    }
    
    return denominator === 0 ? 0 : numerator / denominator;
  }

  calculateScoreConfidence(availableFactors, totalFactors) {
    return Math.min(1, availableFactors / totalFactors * 1.2);
  }

  interpretCognitiveLoad(load) {
    if (load < 0.3) return 'low';
    if (load < 0.7) return 'moderate';
    return 'high';
  }

  interpretReactionTime(rt, score) {
    if (rt < 300) return 'very_fast';
    if (rt < 400) return 'fast';
    if (rt < 600) return 'average';
    return 'slow';
  }

  interpretWorkingMemory(score) {
    if (score > 0.8) return 'excellent';
    if (score > 0.6) return 'good';
    if (score > 0.4) return 'average';
    return 'limited';
  }

  interpretAttentionTrend(stability, drift) {
    if (stability > 0.8 && drift < 0.2) return 'stable';
    if (drift > 0.5) return 'declining';
    if (stability < 0.5) return 'unstable';
    return 'fluctuating';
  }

  /**
   * Store user baseline for personalized attention assessment
   */
  async storeUserBaseline(userId, baselineData) {
    try {
      this.baselineData.set(userId, {
        ...baselineData,
        timestamp: Date.now()
      });
      
      this.logger.info(`Baseline stored for user ${userId}`);
      return { stored: true };
    } catch (error) {
      this.logger.error('Baseline storage failed:', error);
      throw error;
    }
  }

  /**
   * Get user's attention trend over time
   */
  async getAttentionTrend(userId, timeRange = '24h') {
    try {
      const userHistory = this.attentionHistory.get(userId) || [];
      const now = Date.now();
      const rangeMs = this.parseTimeRange(timeRange);
      
      const filteredHistory = userHistory.filter(entry => 
        now - entry.timestamp <= rangeMs
      );
      
      if (filteredHistory.length < 2) {
        return { trend: 'insufficient_data', data: [] };
      }
      
      const trend = this.calculateTrend(filteredHistory.map(h => h.overallAttention));
      const stability = this.calculateAttentionStability(
        filteredHistory[filteredHistory.length - 1].overallAttention,
        { overallAttention: filteredHistory[0].overallAttention }
      );
      
      return {
        trend: trend > 0.01 ? 'improving' : trend < -0.01 ? 'declining' : 'stable',
        stability: stability,
        data: filteredHistory,
        summary: {
          average: mean(filteredHistory.map(h => h.overallAttention)),
          peak: Math.max(...filteredHistory.map(h => h.overallAttention)),
          minimum: Math.min(...filteredHistory.map(h => h.overallAttention))
        }
      };
      
    } catch (error) {
      this.logger.error('Attention trend analysis failed:', error);
      throw error;
    }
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
}

module.exports = AttentionScoringEngine;