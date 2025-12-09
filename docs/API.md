# BCI Platform API Documentation

## Overview

The BCI Platform provides a comprehensive REST API and WebSocket interface for brain-computer interface applications. This documentation covers all available endpoints, authentication, and real-time streaming capabilities.

## Base URL

- **REST API**: `http://localhost:3001/api`
- **WebSocket**: `ws://localhost:3001`
- **Health Check**: `http://localhost:3001/api/health`

## Authentication

All API endpoints (except health check) require JWT authentication.

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Authentication Flow

#### 1. User Registration
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "firstName": "John",
  "lastName": "Doe",
  "organization": "Company Name"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "user",
    "organizationId": "uuid"
  }
}
```

#### 2. User Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "jwt_token_here",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user",
    "organizationId": "uuid"
  },
  "expiresIn": "24h"
}
```

#### 3. Token Refresh
```http
POST /api/auth/refresh-token
Authorization: Bearer <jwt_token>
```

## Device Management

### List Devices
```http
GET /api/devices
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "devices": [
    {
      "id": "uuid",
      "name": "Emotiv EPOC X",
      "deviceType": "EEG",
      "manufacturer": "Emotiv",
      "model": "EPOC X",
      "status": "online",
      "channels": 8,
      "samplingRate": 256,
      "lastSeen": "2025-12-09T14:19:26Z",
      "createdAt": "2025-12-09T14:19:26Z"
    }
  ]
}
```

### Register Device
```http
POST /api/devices/register
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "name": "Emotiv EPOC X",
  "deviceType": "EEG",
  "manufacturer": "Emotiv",
  "model": "EPOC X",
  "serialNumber": "EPX123456789",
  "channels": 8,
  "samplingRate": 256
}
```

**Response:**
```json
{
  "success": true,
  "device": {
    "id": "uuid",
    "name": "Emotiv EPOC X",
    "deviceType": "EEG",
    "status": "registered",
    "configuration": {
      "channels": 8,
      "samplingRate": 256,
      "gain": 1.0
    }
  }
}
```

### Update Device
```http
PUT /api/devices/:deviceId
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "name": "Updated Device Name",
  "status": "online"
}
```

### Delete Device
```http
DELETE /api/devices/:deviceId
Authorization: Bearer <jwt_token>
```

## Signal Processing

### Stream Neural Signals
```http
POST /api/signals/stream
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "deviceId": "uuid",
  "sessionId": "uuid",
  "signals": {
    "channel_0": [12.5, 13.2, 11.8, ...],
    "channel_1": [8.1, 9.3, 7.9, ...],
    ...
  },
  "samplingRate": 256,
  "timestamp": "2025-12-09T14:19:26Z"
}
```

**Response:**
```json
{
  "success": true,
  "processed": true,
  "metrics": {
    "signalQuality": 0.85,
    "artifactsDetected": 0,
    "processingTime": 12
  }
}
```

### Get Session Signals
```http
GET /api/signals/session/:sessionId
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "session": {
    "id": "uuid",
    "name": "Emotion Detection Session",
    "startTime": "2025-12-09T14:19:26Z",
    "endTime": null,
    "status": "active",
    "deviceId": "uuid",
    "dataPoints": 15360
  },
  "signals": [
    {
      "timestamp": "2025-12-09T14:19:26Z",
      "channels": {
        "channel_0": [12.5, 13.2, ...],
        ...
      },
      "metadata": {
        "signalQuality": 0.85,
        "artifactsDetected": 0
      }
    }
  ]
}
```

## Metrics & Analytics

### Get Emotion Scores
```http
GET /api/metrics/emotion?sessionId=uuid&startTime=2025-12-09T14:00:00Z&endTime=2025-12-09T14:30:00Z
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "emotions": [
    {
      "timestamp": "2025-12-09T14:19:26Z",
      "joy": 72.5,
      "stress": 34.2,
      "anxiety": 28.7,
      "focus": 68.9,
      "fatigue": 31.4,
      "confidence": 0.87
    }
  ],
  "summary": {
    "average": {
      "joy": 70.2,
      "stress": 36.1,
      "anxiety": 30.5,
      "focus": 65.3,
      "fatigue": 35.7
    },
    "trends": {
      "joy": "increasing",
      "stress": "stable",
      "anxiety": "decreasing",
      "focus": "increasing",
      "fatigue": "decreasing"
    }
  }
}
```

### Get Attention Scores
```http
GET /api/metrics/attention?sessionId=uuid
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "attention": [
    {
      "timestamp": "2025-12-09T14:19:26Z",
      "focus_level": 68.3,
      "attention_stability": 76.1,
      "cognitive_load": 45.7,
      "mental_fatigue": 29.8,
      "flow_state": 65.4,
      "confidence": 0.89
    }
  ],
  "summary": {
    "average": {
      "focus_level": 70.5,
      "attention_stability": 74.2,
      "cognitive_load": 42.1,
      "mental_fatigue": 32.4,
      "flow_state": 63.7
    },
    "recommendations": [
      "Focus levels are optimal for complex tasks",
      "Consider taking breaks to maintain performance"
    ]
  }
}
```

### Get Brain State Predictions
```http
GET /api/metrics/brain-state?sessionId=uuid
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "success": true,
  "predictions": [
    {
      "timestamp": "2025-12-09T14:19:26Z",
      "mental_fatigue": 0.23,
      "meditation_level": 0.67,
      "stress_level": 0.31,
      "relaxation_state": 0.78,
      "cognitive_clarity": 0.84,
      "confidence": 0.82
    }
  ],
  "insights": [
    "User is in a relaxed, meditative state",
    "Cognitive clarity is high, optimal for learning",
    "Mental fatigue is low, indicating good energy levels"
  ]
}
```

## Sessions Management

### Create Session
```http
POST /api/sessions
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "name": "Focus Training Session",
  "description": "30-minute focus improvement training",
  "sessionType": "focus_training",
  "deviceId": "uuid",
  "settings": {
    "duration": 1800,
    "samplingRate": 256,
    "realTimeFeedback": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "session": {
    "id": "uuid",
    "name": "Focus Training Session",
    "status": "active",
    "startTime": "2025-12-09T14:19:26Z",
    "deviceId": "uuid",
    "settings": {
      "duration": 1800,
      "samplingRate": 256,
      "realTimeFeedback": true
    }
  }
}
```

### Get Sessions
```http
GET /api/sessions?page=1&limit=10&status=active
Authorization: Bearer <jwt_token>
```

### Update Session
```http
PUT /api/sessions/:sessionId
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "status": "completed",
  "endTime": "2025-12-09T14:49:26Z"
}
```

### Delete Session
```http
DELETE /api/sessions/:sessionId
Authorization: Bearer <jwt_token>
```

## Events & Triggers

### Create Event Trigger
```http
POST /api/events/triggers
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "name": "High Stress Alert",
  "description": "Trigger when stress level exceeds 70%",
  "conditions": {
    "metric": "stress",
    "operator": "greater_than",
    "threshold": 70
  },
  "actions": [
    {
      "type": "webhook",
      "url": "https://example.com/webhook",
      "method": "POST"
    },
    {
      "type": "email",
      "recipients": ["user@example.com"],
      "subject": "High Stress Alert"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "trigger": {
    "id": "uuid",
    "name": "High Stress Alert",
    "status": "active",
    "conditions": {...},
    "actions": [...],
    "createdAt": "2025-12-09T14:19:26Z"
  }
}
```

### Get Event History
```http
GET /api/events/history?sessionId=uuid&startTime=2025-12-09T14:00:00Z
Authorization: Bearer <jwt_token>
```

## Real-time WebSocket API

### Connection

```javascript
const socket = io('ws://localhost:3001', {
  auth: {
    token: 'jwt_token_here'
  }
});
```

### Events

#### Client → Server

##### `stream_signals`
Stream real-time neural signals:
```javascript
socket.emit('stream_signals', {
  deviceId: 'uuid',
  sessionId: 'uuid',
  signals: {
    channel_0: [12.5, 13.2, 11.8, ...],
    channel_1: [8.1, 9.3, 7.9, ...],
    ...
  },
  timestamp: '2025-12-09T14:19:26Z'
});
```

#### Server → Client

##### `emotion_update`
Real-time emotion scores:
```javascript
socket.on('emotion_update', (data) => {
  console.log('Emotion scores:', data.emotions);
  // {
  //   joy: 72.5,
  //   stress: 34.2,
  //   anxiety: 28.7,
  //   focus: 68.9,
  //   fatigue: 31.4,
  //   confidence: 0.87
  // }
});
```

##### `attention_update`
Real-time attention metrics:
```javascript
socket.on('attention_update', (data) => {
  console.log('Attention scores:', data.attention);
  // {
  //   focus_level: 68.3,
  //   attention_stability: 76.1,
  //   cognitive_load: 45.7,
  //   mental_fatigue: 29.8,
  //   flow_state: 65.4,
  //   confidence: 0.89
  // }
});
```

##### `brain_state_update`
Real-time brain state predictions:
```javascript
socket.on('brain_state_update', (data) => {
  console.log('Brain state:', data.predictions);
  // {
  //   mental_fatigue: 0.23,
  //   meditation_level: 0.67,
  //   stress_level: 0.31,
  //   relaxation_state: 0.78,
  //   cognitive_clarity: 0.84,
  //   confidence: 0.82
  // }
});
```

##### `signal_quality`
Real-time signal quality metrics:
```javascript
socket.on('signal_quality', (data) => {
  console.log('Signal quality:', data.quality);
  // {
  //   overall: 0.85,
  //   perChannel: [0.87, 0.82, 0.89, ...],
  //   artifactsDetected: 2,
  //   noiseLevel: 0.15
  // }
});
```

##### `session_update`
Session status updates:
```javascript
socket.on('session_update', (data) => {
  console.log('Session update:', data.session);
  // {
  //   id: 'uuid',
  //   status: 'active',
  //   duration: 300,
  //   dataPoints: 76800
  // }
});
```

##### `trigger_fired`
Event trigger activations:
```javascript
socket.on('trigger_fired', (data) => {
  console.log('Trigger fired:', data.trigger);
  // {
  //   triggerId: 'uuid',
  //   name: 'High Stress Alert',
  //   conditions: {...},
  //   timestamp: '2025-12-09T14:19:26Z'
  // }
});
```

## Error Responses

All API endpoints return consistent error responses:

### Standard Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "issue": "Invalid email format"
    }
  }
}
```

### Common Error Codes
- `AUTHENTICATION_REQUIRED` (401)
- `AUTHORIZATION_FAILED` (403)
- `VALIDATION_ERROR` (400)
- `NOT_FOUND` (404)
- `RATE_LIMIT_EXCEEDED` (429)
- `INTERNAL_SERVER_ERROR` (500)

## Rate Limiting

API endpoints are rate-limited to prevent abuse:

- **Authentication**: 5 requests per minute
- **Device Management**: 10 requests per minute
- **Signal Processing**: 100 requests per minute
- **Metrics Retrieval**: 50 requests per minute
- **Sessions**: 20 requests per minute

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## SDK Examples

### JavaScript/Node.js
```javascript
const axios = require('axios');

class BCIClient {
  constructor(baseURL, token) {
    this.client = axios.create({
      baseURL,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async registerDevice(deviceData) {
    const response = await this.client.post('/devices/register', deviceData);
    return response.data;
  }

  async streamSignals(signals) {
    const response = await this.client.post('/signals/stream', signals);
    return response.data;
  }

  async getEmotions(sessionId) {
    const response = await this.client.get(`/metrics/emotion?sessionId=${sessionId}`);
    return response.data;
  }
}
```

### Python
```python
import requests
import websocket
import json

class BCIClient:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.headers = {
            'Authorization': f'Bearer {token}',
            'Content-Type': 'application/json'
        }
    
    def register_device(self, device_data):
        response = requests.post(
            f'{self.base_url}/api/devices/register',
            json=device_data,
            headers=self.headers
        )
        return response.json()
    
    def get_emotions(self, session_id):
        response = requests.get(
            f'{self.base_url}/api/metrics/emotion?sessionId={session_id}',
            headers=self.headers
        )
        return response.json()
```

## WebSocket Client Example

```javascript
const io = require('socket.io-client');

class BCIWebSocketClient {
  constructor(baseURL, token) {
    this.socket = io(baseURL, {
      auth: { token }
    });
    
    this.setupEventListeners();
  }
  
  setupEventListeners() {
    this.socket.on('connect', () => {
      console.log('Connected to BCI Platform');
    });
    
    this.socket.on('emotion_update', (data) => {
      console.log('Real-time emotions:', data.emotions);
    });
    
    this.socket.on('attention_update', (data) => {
      console.log('Real-time attention:', data.attention);
    });
  }
  
  streamSignals(signals) {
    this.socket.emit('stream_signals', signals);
  }
  
  disconnect() {
    this.socket.disconnect();
  }
}
```

## Testing

### Using cURL

```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Get devices (replace TOKEN with actual token)
curl -X GET http://localhost:3001/api/devices \
  -H "Authorization: Bearer TOKEN"
```

### Using Python requests

```python
import requests

# Login
response = requests.post('http://localhost:3001/api/auth/login', json={
    'email': 'user@example.com',
    'password': 'password123'
})

token = response.json()['token']

# Get emotions
headers = {'Authorization': f'Bearer {token}'}
response = requests.get('http://localhost:3001/api/metrics/emotion?sessionId=uuid', headers=headers)
emotions = response.json()
```

## Support

- **Documentation**: Check `/docs/` folder
- **Test Suite**: Run `python3 tests/bci_platform_test_simple.py`
- **Issues**: Report bugs and feature requests
- **API Status**: Monitor at `http://localhost:3001/api/health`

---

*For additional support and advanced usage examples, refer to the comprehensive test suite and implementation documentation.*