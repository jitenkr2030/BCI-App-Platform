const { mean, standardDeviation } = require('simple-statistics');

class SignalPreprocessingEngine {
  constructor(logger) {
    this.logger = logger;
    this.filterTypes = ['bandpass', 'notch', 'lowpass', 'highpass'];
    this.artifactDetectionMethods = ['amplitude', 'variance', 'statistical'];
  }

  /**
   * Apply comprehensive signal preprocessing pipeline
   */
  async preprocessSignal(rawSignal, config = {}) {
    try {
      const {
        filtering = { type: 'bandpass', lowFreq: 0.5, highFreq: 50 },
        artifactRemoval = { method: 'amplitude', threshold: 3 },
        normalization = { method: 'zscore' },
        segmentation = { windowSize: 256, overlap: 0.5 }
      } = config;

      let processedSignal = { ...rawSignal };

      // Step 1: Artifact detection and removal
      processedSignal = await this.removeArtifacts(processedSignal, artifactRemoval);
      
      // Step 2: Apply filters
      processedSignal = await this.applyFilters(processedSignal, filtering);
      
      // Step 3: Normalize signal
      processedSignal = await this.normalizeSignal(processedSignal, normalization);
      
      // Step 4: Segment signal if requested
      if (segmentation.windowSize) {
        processedSignal.segments = await this.segmentSignal(
          processedSignal.channelData, 
          segmentation
        );
      }

      this.logger.info('Signal preprocessing completed successfully');
      return {
        original: rawSignal,
        processed: processedSignal,
        config: config,
        processingTime: Date.now()
      };
    } catch (error) {
      this.logger.error('Signal preprocessing failed:', error);
      throw error;
    }
  }

  /**
   * Remove artifacts from neural signals
   */
  async removeArtifacts(signalData, config) {
    try {
      const { method, threshold = 3 } = config;
      const cleanedData = { ...signalData };

      switch (method) {
        case 'amplitude':
          cleanedData.channelData = this.removeAmplitudeArtifacts(
            signalData.channelData, 
            threshold
          );
          break;
          
        case 'variance':
          cleanedData.channelData = this.removeVarianceArtifacts(
            signalData.channelData, 
            threshold
          );
          break;
          
        case 'statistical':
          cleanedData.channelData = this.removeStatisticalArtifacts(
            signalData.channelData, 
            threshold
          );
          break;
          
        default:
          this.logger.warn(`Unknown artifact removal method: ${method}`);
      }

      cleanedData.artifactRemoved = true;
      cleanedData.artifactRemovalConfig = config;
      
      return cleanedData;
    } catch (error) {
      this.logger.error('Artifact removal failed:', error);
      throw error;
    }
  }

  /**
   * Remove amplitude-based artifacts
   */
  removeAmplitudeArtifacts(channelData, threshold) {
    return channelData.map(channel => {
      const channelMean = mean(channel);
      const channelStd = standardDeviation(channel);
      const thresholdValue = threshold * channelStd;

      return channel.map(sample => {
        if (Math.abs(sample - channelMean) > thresholdValue) {
          // Interpolate or use previous value
          return this.interpolateArtifact(sample, channel);
        }
        return sample;
      });
    });
  }

  /**
   * Remove variance-based artifacts
   */
  removeVarianceArtifacts(channelData, threshold) {
    return channelData.map(channel => {
      const windowSize = 50; // samples
      const processedChannel = [...channel];

      for (let i = windowSize; i < channel.length - windowSize; i++) {
        const window = channel.slice(i - windowSize, i + windowSize);
        const windowVariance = this.calculateVariance(window);
        const globalVariance = this.calculateVariance(channel);

        if (windowVariance > threshold * globalVariance) {
          // Replace window with interpolated values
          const interpolatedWindow = this.interpolateWindow(
            processedChannel, 
            i - windowSize, 
            i + windowSize
          );
          processedChannel.splice(
            i - windowSize, 
            windowSize * 2, 
            ...interpolatedWindow
          );
        }
      }

      return processedChannel;
    });
  }

  /**
   * Remove statistical artifacts using outlier detection
   */
  removeStatisticalArtifacts(channelData, threshold) {
    return channelData.map(channel => {
      const processedChannel = [...channel];
      const q1 = this.calculatePercentile(channel, 25);
      const q3 = this.calculatePercentile(channel, 75);
      const iqr = q3 - q1;
      const lowerBound = q1 - threshold * iqr;
      const upperBound = q3 + threshold * iqr;

      return processedChannel.map(sample => {
        if (sample < lowerBound || sample > upperBound) {
          return this.interpolateArtifact(sample, channel);
        }
        return sample;
      });
    });
  }

  /**
   * Apply digital filters to signals
   */
  async applyFilters(signalData, filterConfig) {
    try {
      const { type, lowFreq, highFreq, order = 4 } = filterConfig;
      const filteredData = { ...signalData };

      switch (type) {
        case 'bandpass':
          filteredData.channelData = this.applyBandpassFilter(
            signalData.channelData, 
            lowFreq, 
            highFreq, 
            order
          );
          break;
          
        case 'notch':
          filteredData.channelData = this.applyNotchFilter(
            signalData.channelData, 
            lowFreq, 
            order
          );
          break;
          
        case 'lowpass':
          filteredData.channelData = this.applyLowpassFilter(
            signalData.channelData, 
            highFreq, 
            order
          );
          break;
          
        case 'highpass':
          filteredData.channelData = this.applyHighpassFilter(
            signalData.channelData, 
            lowFreq, 
            order
          );
          break;
          
        default:
          this.logger.warn(`Unknown filter type: ${type}`);
      }

      filteredData.filtered = true;
      filteredData.filterConfig = filterConfig;
      
      return filteredData;
    } catch (error) {
      this.logger.error('Filter application failed:', error);
      throw error;
    }
  }

  /**
   * Apply bandpass filter (simplified implementation)
   */
  applyBandpassFilter(channelData, lowFreq, highFreq, order) {
    // Simplified bandpass filter - in production, use libraries like scipy or implement proper digital filters
    return channelData.map(channel => {
      // High-pass component
      const highpassFiltered = this.simpleHighpass(channel, lowFreq);
      // Low-pass component
      const bandpassFiltered = this.simpleLowpass(highpassFiltered, highFreq);
      return bandpassFiltered;
    });
  }

  /**
   * Apply notch filter for 50/60Hz noise removal
   */
  applyNotchFilter(channelData, notchFreq, order) {
    // Simplified notch filter implementation
    return channelData.map(channel => {
      // In production, use proper IIR/FIR notch filter design
      return this.removeFrequencyComponent(channel, notchFreq);
    });
  }

  /**
   * Apply lowpass filter
   */
  applyLowpassFilter(channelData, cutoffFreq, order) {
    return channelData.map(channel => {
      return this.simpleLowpass(channel, cutoffFreq);
    });
  }

  /**
   * Apply highpass filter
   */
  applyHighpassFilter(channelData, cutoffFreq, order) {
    return channelData.map(channel => {
      return this.simpleHighpass(channel, cutoffFreq);
    });
  }

  /**
   * Normalize signal data
   */
  async normalizeSignal(signalData, normalizationConfig) {
    try {
      const { method = 'zscore', channelWise = true } = normalizationConfig;
      const normalizedData = { ...signalData };

      switch (method) {
        case 'zscore':
          normalizedData.channelData = this.applyZScoreNormalization(
            signalData.channelData, 
            channelWise
          );
          break;
          
        case 'minmax':
          normalizedData.channelData = this.applyMinMaxNormalization(
            signalData.channelData, 
            channelWise
          );
          break;
          
        case 'robust':
          normalizedData.channelData = this.applyRobustNormalization(
            signalData.channelData, 
            channelWise
          );
          break;
          
        default:
          this.logger.warn(`Unknown normalization method: ${method}`);
      }

      normalizedData.normalized = true;
      normalizedData.normalizationConfig = normalizationConfig;
      
      return normalizedData;
    } catch (error) {
      this.logger.error('Signal normalization failed:', error);
      throw error;
    }
  }

  /**
   * Apply Z-score normalization
   */
  applyZScoreNormalization(channelData, channelWise) {
    if (channelWise) {
      return channelData.map(channel => {
        const channelMean = mean(channel);
        const channelStd = standardDeviation(channel);
        return channel.map(sample => (sample - channelMean) / channelStd);
      });
    } else {
      // Global normalization across all channels
      const allValues = channelData.flat();
      const globalMean = mean(allValues);
      const globalStd = standardDeviation(allValues);
      
      return channelData.map(channel => 
        channel.map(sample => (sample - globalMean) / globalStd)
      );
    }
  }

  /**
   * Apply min-max normalization
   */
  applyMinMaxNormalization(channelData, channelWise) {
    if (channelWise) {
      return channelData.map(channel => {
        const min = Math.min(...channel);
        const max = Math.max(...channel);
        const range = max - min;
        return channel.map(sample => range === 0 ? 0 : (sample - min) / range);
      });
    } else {
      const allValues = channelData.flat();
      const globalMin = Math.min(...allValues);
      const globalMax = Math.max(...allValues);
      const globalRange = globalMax - globalMin;
      
      return channelData.map(channel => 
        channel.map(sample => globalRange === 0 ? 0 : (sample - globalMin) / globalRange)
      );
    }
  }

  /**
   * Apply robust normalization using median and MAD
   */
  applyRobustNormalization(channelData, channelWise) {
    if (channelWise) {
      return channelData.map(channel => {
        const median = this.calculateMedian(channel);
        const mad = this.calculateMedianAbsoluteDeviation(channel);
        return channel.map(sample => mad === 0 ? 0 : (sample - median) / mad);
      });
    } else {
      const allValues = channelData.flat();
      const globalMedian = this.calculateMedian(allValues);
      const globalMad = this.calculateMedianAbsoluteDeviation(allValues);
      
      return channelData.map(channel => 
        channel.map(sample => globalMad === 0 ? 0 : (sample - globalMedian) / globalMad)
      );
    }
  }

  /**
   * Segment signal into windows
   */
  async segmentSignal(channelData, segmentationConfig) {
    try {
      const { windowSize, overlap = 0.5 } = segmentationConfig;
      const segments = [];
      
      for (let ch = 0; ch < channelData.length; ch++) {
        const channel = channelData[ch];
        const stepSize = Math.floor(windowSize * (1 - overlap));
        
        for (let i = 0; i <= channel.length - windowSize; i += stepSize) {
          const segment = channel.slice(i, i + windowSize);
          const segmentIndex = Math.floor(i / stepSize);
          
          if (!segments[segmentIndex]) {
            segments[segmentIndex] = [];
          }
          segments[segmentIndex][ch] = segment;
        }
      }
      
      return segments;
    } catch (error) {
      this.logger.error('Signal segmentation failed:', error);
      throw error;
    }
  }

  // Helper methods

  calculateVariance(data) {
    const mean = data.reduce((sum, val) => sum + val, 0) / data.length;
    return data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length;
  }

  calculatePercentile(data, percentile) {
    const sorted = [...data].sort((a, b) => a - b);
    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    
    if (upper >= sorted.length) return sorted[sorted.length - 1];
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  }

  calculateMedian(data) {
    const sorted = [...data].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 
      ? (sorted[mid - 1] + sorted[mid]) / 2 
      : sorted[mid];
  }

  calculateMedianAbsoluteDeviation(data) {
    const median = this.calculateMedian(data);
    const deviations = data.map(val => Math.abs(val - median));
    return this.calculateMedian(deviations);
  }

  interpolateArtifact(artifactSample, channel) {
    // Simple linear interpolation
    const index = channel.indexOf(artifactSample);
    if (index === -1) return 0;
    
    const prevSample = index > 0 ? channel[index - 1] : 0;
    const nextSample = index < channel.length - 1 ? channel[index + 1] : prevSample;
    
    return (prevSample + nextSample) / 2;
  }

  interpolateWindow(channel, start, end) {
    const before = channel[start - 1] || 0;
    const after = channel[end + 1] || before;
    const windowLength = end - start;
    
    return Array(windowLength).fill((before + after) / 2);
  }

  simpleLowpass(data, cutoffFreq) {
    // Simplified low-pass filter (moving average)
    const alpha = cutoffFreq / (cutoffFreq + 1);
    const filtered = [data[0]];
    
    for (let i = 1; i < data.length; i++) {
      filtered[i] = alpha * data[i] + (1 - alpha) * filtered[i - 1];
    }
    
    return filtered;
  }

  simpleHighpass(data, cutoffFreq) {
    // Simplified high-pass filter
    const alpha = cutoffFreq / (cutoffFreq + 1);
    const filtered = [data[0]];
    
    for (let i = 1; i < data.length; i++) {
      filtered[i] = alpha * (filtered[i - 1] + data[i] - data[i - 1]);
    }
    
    return filtered;
  }

  removeFrequencyComponent(data, frequency) {
    // Simplified frequency removal (placeholder)
    // In production, use proper FFT-based filtering
    return data; // Return unchanged for now
  }

  /**
   * Get preprocessing configuration templates
   */
  getPreprocessingTemplates() {
    return {
      eeg_standard: {
        filtering: { type: 'bandpass', lowFreq: 0.5, highFreq: 50, order: 4 },
        artifactRemoval: { method: 'amplitude', threshold: 3 },
        normalization: { method: 'zscore', channelWise: true },
        segmentation: { windowSize: 256, overlap: 0.5 }
      },
      eeg_resting: {
        filtering: { type: 'bandpass', lowFreq: 1, highFreq: 30, order: 4 },
        artifactRemoval: { method: 'statistical', threshold: 2.5 },
        normalization: { method: 'robust', channelWise: true },
        segmentation: { windowSize: 512, overlap: 0.75 }
      },
      ecg_standard: {
        filtering: { type: 'bandpass', lowFreq: 0.5, highFreq: 40, order: 4 },
        artifactRemoval: { method: 'variance', threshold: 2 },
        normalization: { method: 'minmax', channelWise: false },
        segmentation: { windowSize: 1000, overlap: 0.5 }
      }
    };
  }
}

module.exports = SignalPreprocessingEngine;