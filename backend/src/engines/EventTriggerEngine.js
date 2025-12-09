const { v4: uuidv4 } = require('uuid');

class EventTriggerEngine {
  constructor(redisClient, logger) {
    this.redis = redisClient;
    this.logger = logger;
    this.activeTriggers = new Map();
    this.triggerHistory = new Map();
    this.conditionTypes = ['threshold', 'pattern', 'trend', 'complex'];
  }

  /**
   * Create a new event trigger
   */
  async createTrigger(tenantId, triggerConfig) {
    try {
      const triggerId = uuidv4();
      
      const trigger = {
        id: triggerId,
        tenantId,
        name: triggerConfig.name,
        description: triggerConfig.description || '',
        condition: triggerConfig.condition,
        action: triggerConfig.action,
        enabled: triggerConfig.enabled !== false,
        cooldown: triggerConfig.cooldown || 30000, // 30 seconds default
        createdAt: Date.now(),
        lastTriggered: null,
        triggerCount: 0
      };

      // Store trigger configuration
      await this.storeTrigger(trigger);
      
      // Start monitoring if enabled
      if (trigger.enabled) {
        await this.startTriggerMonitoring(trigger);
      }

      this.logger.info(`Trigger created: ${triggerId} for tenant ${tenantId}`);
      return { triggerId, trigger };

    } catch (error) {
      this.logger.error('Trigger creation failed:', error);
      throw error;
    }
  }

  /**
   * Evaluate trigger conditions in real-time
   */
  async evaluateTrigger(triggerId, metrics) {
    try {
      const trigger = this.activeTriggers.get(triggerId);
      if (!trigger) {
        throw new Error(`Trigger not found: ${triggerId}`);
      }

      if (!trigger.enabled) {
        return { triggered: false, reason: 'trigger_disabled' };
      }

      // Check cooldown period
      if (trigger.lastTriggered && (Date.now() - trigger.lastTriggered) < trigger.cooldown) {
        return { triggered: false, reason: 'cooldown_active', remainingTime: trigger.cooldown - (Date.now() - trigger.lastTriggered) };
      }

      // Evaluate condition
      const conditionResult = await this.evaluateCondition(trigger.condition, metrics);
      
      if (conditionResult.fulfilled) {
        // Trigger action
        await this.triggerAction(trigger, metrics, conditionResult);
        
        // Update trigger state
        trigger.lastTriggered = Date.now();
        trigger.triggerCount++;
        
        await this.storeTrigger(trigger);
        
        this.logger.info(`Trigger activated: ${triggerId}`);
        
        return { 
          triggered: true, 
          action: trigger.action,
          condition: conditionResult,
          timestamp: Date.now()
        };
      }

      return { triggered: false, reason: 'condition_not_met', condition: conditionResult };

    } catch (error) {
      this.logger.error(`Trigger evaluation failed for ${triggerId}:`, error);
      return { triggered: false, reason: 'evaluation_error', error: error.message };
    }
  }

  /**
   * Evaluate trigger condition
   */
  async evaluateCondition(condition, metrics) {
    try {
      const { type, operator, threshold, value, comparison, pattern, window } = condition;

      switch (type) {
        case 'threshold':
          return this.evaluateThresholdCondition(condition, metrics);
          
        case 'pattern':
          return this.evaluatePatternCondition(condition, metrics);
          
        case 'trend':
          return this.evaluateTrendCondition(condition, metrics);
          
        case 'complex':
          return this.evaluateComplexCondition(condition, metrics);
          
        default:
          throw new Error(`Unknown condition type: ${type}`);
      }

    } catch (error) {
      this.logger.error('Condition evaluation failed:', error);
      return { fulfilled: false, error: error.message };
    }
  }

  /**
   * Evaluate threshold-based condition
   */
  evaluateThresholdCondition(condition, metrics) {
    const { metric, operator, threshold, comparison } = condition;
    
    const metricValue = this.extractMetricValue(metrics, metric);
    if (metricValue === undefined) {
      return { fulfilled: false, reason: 'metric_not_found', metric };
    }

    let conditionMet = false;

    switch (operator) {
      case 'gt': // greater than
        conditionMet = metricValue > threshold;
        break;
      case 'gte': // greater than or equal
        conditionMet = metricValue >= threshold;
        break;
      case 'lt': // less than
        conditionMet = metricValue < threshold;
        break;
      case 'lte': // less than or equal
        conditionMet = metricValue <= threshold;
        break;
      case 'eq': // equal
        conditionMet = Math.abs(metricValue - threshold) < (comparison?.tolerance || 0);
        break;
      case 'ne': // not equal
        conditionMet = Math.abs(metricValue - threshold) >= (comparison?.tolerance || 0);
        break;
      case 'between':
        conditionMet = metricValue >= threshold.min && metricValue <= threshold.max;
        break;
      case 'outside':
        conditionMet = metricValue < threshold.min || metricValue > threshold.max;
        break;
      default:
        throw new Error(`Unknown operator: ${operator}`);
    }

    return {
      fulfilled: conditionMet,
      metric,
      value: metricValue,
      threshold,
      operator,
      comparison
    };
  }

  /**
   * Evaluate pattern-based condition
   */
  evaluatePatternCondition(condition, metrics) {
    const { metric, pattern, window, tolerance } = condition;
    
    const metricHistory = this.getMetricHistory(metric, window || 5);
    if (metricHistory.length < window) {
      return { fulfilled: false, reason: 'insufficient_history', required: window, available: metricHistory.length };
    }

    const latestValues = metricHistory.slice(-window);
    const patternMatch = this.comparePattern(latestValues, pattern, tolerance || 0.1);

    return {
      fulfilled: patternMatch.match,
      metric,
      pattern,
      matched: patternMatch.match,
      similarity: patternMatch.similarity,
      history: latestValues
    };
  }

  /**
   * Evaluate trend-based condition
   */
  evaluateTrendCondition(condition, metrics) {
    const { metric, direction, window, minChange } = condition;
    
    const metricHistory = this.getMetricHistory(metric, window || 10);
    if (metricHistory.length < window) {
      return { fulfilled: false, reason: 'insufficient_history' };
    }

    const recentValues = metricHistory.slice(-Math.floor(window / 2));
    const olderValues = metricHistory.slice(0, Math.floor(window / 2));

    const recentAvg = this.calculateAverage(recentValues);
    const olderAvg = this.calculateAverage(olderValues);
    const change = recentAvg - olderAvg;
    const changePercent = Math.abs(change) / Math.abs(olderAvg) * 100;

    let trendMet = false;
    switch (direction) {
      case 'increasing':
        trendMet = change > 0 && changePercent >= (minChange || 5);
        break;
      case 'decreasing':
        trendMet = change < 0 && changePercent >= (minChange || 5);
        break;
      case 'stable':
        trendMet = changePercent < (minChange || 2);
        break;
      default:
        throw new Error(`Unknown trend direction: ${direction}`);
    }

    return {
      fulfilled: trendMet,
      metric,
      direction,
      change,
      changePercent,
      recentAvg,
      olderAvg,
      window
    };
  }

  /**
   * Evaluate complex condition with multiple metrics
   */
  evaluateComplexCondition(condition, metrics) {
    const { logic, conditions } = condition;
    
    const results = [];
    for (const subCondition of conditions) {
      const result = this.evaluateThresholdCondition(subCondition, metrics);
      results.push(result);
    }

    let conditionMet = false;
    switch (logic) {
      case 'AND':
        conditionMet = results.every(r => r.fulfilled);
        break;
      case 'OR':
        conditionMet = results.some(r => r.fulfilled);
        break;
      case 'NOT':
        conditionMet = !results[0]?.fulfilled;
        break;
      default:
        throw new Error(`Unknown logic operator: ${logic}`);
    }

    return {
      fulfilled: conditionMet,
      logic,
      conditions: results,
      allConditions: results
    };
  }

  /**
   * Execute trigger action
   */
  async triggerAction(trigger, metrics, conditionResult) {
    try {
      const { action } = trigger;
      
      switch (action.type) {
        case 'notification':
          await this.sendNotification(action, trigger, conditionResult);
          break;
          
        case 'webhook':
          await this.callWebhook(action, trigger, conditionResult);
          break;
          
        case 'device_control':
          await this.controlDevice(action, trigger, conditionResult);
          break;
          
        case 'data_storage':
          await this.storeTriggeredData(action, trigger, conditionResult);
          break;
          
        case 'alert':
          await this.sendAlert(action, trigger, conditionResult);
          break;
          
        default:
          this.logger.warn(`Unknown action type: ${action.type}`);
      }

      // Log trigger event
      await this.logTriggerEvent(trigger, metrics, conditionResult);

    } catch (error) {
      this.logger.error('Trigger action execution failed:', error);
      throw error;
    }
  }

  /**
   * Send notification action
   */
  async sendNotification(action, trigger, conditionResult) {
    const { channels, message, title, priority } = action;
    
    for (const channel of channels) {
      try {
        switch (channel) {
          case 'email':
            await this.sendEmailNotification(action, trigger, conditionResult);
            break;
          case 'sms':
            await this.sendSMSNotification(action, trigger, conditionResult);
            break;
          case 'push':
            await this.sendPushNotification(action, trigger, conditionResult);
            break;
          case 'slack':
            await this.sendSlackNotification(action, trigger, conditionResult);
            break;
          default:
            this.logger.warn(`Unknown notification channel: ${channel}`);
        }
      } catch (error) {
        this.logger.error(`Notification failed for channel ${channel}:`, error);
      }
    }
  }

  /**
   * Call webhook action
   */
  async callWebhook(action, trigger, conditionResult) {
    const { url, method, headers, payload } = action;
    
    const webhookPayload = {
      trigger: {
        id: trigger.id,
        name: trigger.name,
        tenantId: trigger.tenantId
      },
      condition: conditionResult,
      timestamp: Date.now(),
      metrics: conditionResult.metric ? { [conditionResult.metric]: conditionResult.value } : {}
    };

    // Add custom payload if specified
    if (payload) {
      Object.assign(webhookPayload, payload);
    }

    // In production, use proper HTTP client
    try {
      this.logger.info(`Webhook called: ${url}`, { payload: webhookPayload });
      // await axios({ url, method: method || 'POST', headers, data: webhookPayload });
    } catch (error) {
      this.logger.error('Webhook call failed:', error);
      throw error;
    }
  }

  /**
   * Control device action
   */
  async controlDevice(action, trigger, conditionResult) {
    const { deviceId, command, parameters } = action;
    
    // Store device control command
    await this.redis.lpush(`device_commands:${deviceId}`, JSON.stringify({
      command,
      parameters,
      triggerId: trigger.id,
      timestamp: Date.now()
    }));

    this.logger.info(`Device control command sent: ${deviceId}`, { command, parameters });
  }

  /**
   * Store triggered data action
   */
  async storeTriggeredData(action, trigger, conditionResult) {
    const { collection, data } = action;
    
    const dataToStore = {
      triggerId: trigger.id,
      triggerName: trigger.name,
      condition: conditionResult,
      timestamp: Date.now(),
      ...data
    };

    // Store in Redis for quick access
    await this.redis.lpush(`triggered_data:${collection}`, JSON.stringify(dataToStore));
    
    // Keep only recent 100 entries
    await this.redis.ltrim(`triggered_data:${collection}`, 0, 99);

    this.logger.info(`Triggered data stored: ${collection}`);
  }

  /**
   * Send alert action
   */
  async sendAlert(action, trigger, conditionResult) {
    const { severity, message, channels } = action;
    
    const alert = {
      id: uuidv4(),
      triggerId: trigger.id,
      triggerName: trigger.name,
      severity,
      message,
      condition: conditionResult,
      timestamp: Date.now()
    };

    // Store alert
    await this.redis.lpush('alerts', JSON.stringify(alert));
    
    // Send to specified channels
    if (channels) {
      for (const channel of channels) {
        await this.sendAlertToChannel(channel, alert);
      }
    }

    this.logger.warn(`Alert sent: ${trigger.name}`, { severity, message });
  }

  // Helper methods

  extractMetricValue(metrics, metricPath) {
    const keys = metricPath.split('.');
    let value = metrics;
    
    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return undefined;
      }
    }
    
    return value;
  }

  getMetricHistory(metric, windowSize) {
    // In production, this would query historical data from database
    // For now, return mock data
    return Array.from({length: windowSize}, () => Math.random());
  }

  comparePattern(values, pattern, tolerance) {
    if (values.length !== pattern.length) {
      return { match: false, similarity: 0 };
    }

    let totalDifference = 0;
    for (let i = 0; i < values.length; i++) {
      totalDifference += Math.abs(values[i] - pattern[i]);
    }

    const averageDifference = totalDifference / values.length;
    const similarity = 1 - (averageDifference / tolerance);
    
    return {
      match: similarity > 0.8,
      similarity: Math.max(0, similarity)
    };
  }

  calculateAverage(values) {
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  async storeTrigger(trigger) {
    // Store in Redis for fast access
    this.activeTriggers.set(trigger.id, trigger);
    await this.redis.setex(`trigger:${trigger.id}`, 3600, JSON.stringify(trigger));
  }

  async startTriggerMonitoring(trigger) {
    // In production, this would set up real-time monitoring
    // For now, we rely on periodic evaluation
    this.logger.info(`Started monitoring trigger: ${trigger.id}`);
  }

  async logTriggerEvent(trigger, metrics, conditionResult) {
    const event = {
      triggerId: trigger.id,
      triggerName: trigger.name,
      tenantId: trigger.tenantId,
      condition: conditionResult,
      timestamp: Date.now(),
      metrics: conditionResult.metric ? { [conditionResult.metric]: conditionResult.value } : {}
    };

    // Store event history
    const history = this.triggerHistory.get(trigger.id) || [];
    history.push(event);
    
    // Keep only recent 1000 events
    if (history.length > 1000) {
      history.splice(0, history.length - 1000);
    }
    
    this.triggerHistory.set(trigger.id, history);

    // Also store in Redis for persistence
    await this.redis.lpush(`trigger_history:${trigger.id}`, JSON.stringify(event));
    await this.redis.ltrim(`trigger_history:${trigger.id}`, 0, 999);
  }

  // Notification helper methods (placeholder implementations)
  async sendEmailNotification(action, trigger, conditionResult) {
    this.logger.info(`Email notification would be sent for trigger ${trigger.name}`);
  }

  async sendSMSNotification(action, trigger, conditionResult) {
    this.logger.info(`SMS notification would be sent for trigger ${trigger.name}`);
  }

  async sendPushNotification(action, trigger, conditionResult) {
    this.logger.info(`Push notification would be sent for trigger ${trigger.name}`);
  }

  async sendSlackNotification(action, trigger, conditionResult) {
    this.logger.info(`Slack notification would be sent for trigger ${trigger.name}`);
  }

  async sendAlertToChannel(channel, alert) {
    this.logger.info(`Alert sent to ${channel}:`, alert);
  }

  /**
   * Get trigger statistics
   */
  async getTriggerStatistics(tenantId, timeRange = '24h') {
    try {
      const triggers = Array.from(this.activeTriggers.values())
        .filter(t => t.tenantId === tenantId);

      const stats = {
        totalTriggers: triggers.length,
        activeTriggers: triggers.filter(t => t.enabled).length,
        totalTriggersFired: 0,
        averageTriggerCount: 0,
        mostFiredTriggers: [],
        triggerTypes: {},
        recentActivity: []
      };

      for (const trigger of triggers) {
        stats.totalTriggersFired += trigger.triggerCount;
        
        const actionType = trigger.action?.type || 'unknown';
        stats.triggerTypes[actionType] = (stats.triggerTypes[actionType] || 0) + 1;
      }

      stats.averageTriggerCount = triggers.length > 0 ? 
        stats.totalTriggersFired / triggers.length : 0;

      // Sort triggers by trigger count
      stats.mostFiredTriggers = triggers
        .sort((a, b) => b.triggerCount - a.triggerCount)
        .slice(0, 5)
        .map(t => ({
          id: t.id,
          name: t.name,
          triggerCount: t.triggerCount,
          lastTriggered: t.lastTriggered
        }));

      return stats;

    } catch (error) {
      this.logger.error('Trigger statistics calculation failed:', error);
      throw error;
    }
  }

  /**
   * Update trigger configuration
   */
  async updateTrigger(triggerId, updates) {
    try {
      const trigger = this.activeTriggers.get(triggerId);
      if (!trigger) {
        throw new Error(`Trigger not found: ${triggerId}`);
      }

      // Apply updates
      Object.assign(trigger, updates, { updatedAt: Date.now() });

      // Validate updated trigger
      await this.validateTrigger(trigger);

      // Store updated trigger
      await this.storeTrigger(trigger);

      this.logger.info(`Trigger updated: ${triggerId}`);
      return { updated: true, trigger };

    } catch (error) {
      this.logger.error('Trigger update failed:', error);
      throw error;
    }
  }

  /**
   * Delete trigger
   */
  async deleteTrigger(triggerId) {
    try {
      const trigger = this.activeTriggers.get(triggerId);
      if (!trigger) {
        throw new Error(`Trigger not found: ${triggerId}`);
      }

      // Remove from active triggers
      this.activeTriggers.delete(triggerId);
      await this.redis.del(`trigger:${triggerId}`);

      this.logger.info(`Trigger deleted: ${triggerId}`);
      return { deleted: true };

    } catch (error) {
      this.logger.error('Trigger deletion failed:', error);
      throw error;
    }
  }

  /**
   * Validate trigger configuration
   */
  async validateTrigger(trigger) {
    const required = ['name', 'condition', 'action'];
    for (const field of required) {
      if (!trigger[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    if (!this.conditionTypes.includes(trigger.condition.type)) {
      throw new Error(`Invalid condition type: ${trigger.condition.type}`);
    }

    if (!trigger.action.type) {
      throw new Error('Action type is required');
    }
  }

  /**
   * Get triggers for tenant
   */
  async getTriggers(tenantId) {
    try {
      const triggers = Array.from(this.activeTriggers.values())
        .filter(t => t.tenantId === tenantId);

      return triggers.map(trigger => ({
        id: trigger.id,
        name: trigger.name,
        description: trigger.description,
        enabled: trigger.enabled,
        cooldown: trigger.cooldown,
        triggerCount: trigger.triggerCount,
        lastTriggered: trigger.lastTriggered,
        createdAt: trigger.createdAt
      }));

    } catch (error) {
      this.logger.error('Failed to get triggers:', error);
      throw error;
    }
  }

  /**
   * Get trigger history
   */
  async getTriggerHistory(triggerId, limit = 100) {
    try {
      const history = this.triggerHistory.get(triggerId) || [];
      
      return history
        .slice(-limit)
        .reverse()
        .map(event => ({
          triggerId: event.triggerId,
          triggerName: event.triggerName,
          condition: event.condition,
          timestamp: event.timestamp
        }));

    } catch (error) {
      this.logger.error('Failed to get trigger history:', error);
      throw error;
    }
  }
}

module.exports = EventTriggerEngine;