import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Chip,
  IconButton,
  Button
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';

const Dashboard = () => {
  const { user } = useAuth();
  const { connected, onMetricsUpdate, getMetrics } = useSocket();
  const [loading, setLoading] = useState(true);
  const [realTimeMetrics, setRealTimeMetrics] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);

  // Real-time metrics subscription
  useEffect(() => {
    const unsubscribeMetrics = onMetricsUpdate((data) => {
      setRealTimeMetrics(data);
      setIsStreaming(true);
    });

    return unsubscribeMetrics;
  }, [onMetricsUpdate]);

  // Load initial dashboard data
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        
        // Load device status
        const devicesResponse = await axios.get('/api/devices');
        setDeviceStatus(devicesResponse.data);

        // Load active sessions
        const sessionsResponse = await axios.get('/api/sessions?status=active');
        setActiveSessions(sessionsResponse.data);

        // Load historical analytics data
        const analyticsResponse = await axios.get('/api/analytics/overview');
        setHistoricalData(analyticsResponse.data.historical || []);

        setLoading(false);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  // Start real-time metrics streaming
  const startStreaming = () => {
    getMetrics();
    setIsStreaming(true);
  };

  // Stop streaming
  const stopStreaming = () => {
    setIsStreaming(false);
    setRealTimeMetrics(null);
  };

  // Refresh data
  const refreshData = async () => {
    const devicesResponse = await axios.get('/api/devices');
    setDeviceStatus(devicesResponse.data);
    
    const sessionsResponse = await axios.get('/api/sessions?status=active');
    setActiveSessions(sessionsResponse.data);
    
    if (isStreaming) {
      getMetrics();
    }
  };

  // Generate sample data for charts
  const generateSampleData = () => {
    const data = [];
    const now = Date.now();
    for (let i = 23; i >= 0; i--) {
      data.push({
        time: new Date(now - i * 60 * 60 * 1000).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        attention: Math.random() * 0.4 + 0.4, // 0.4 to 0.8
        stress: Math.random() * 0.6 + 0.1,   // 0.1 to 0.7
        focus: Math.random() * 0.5 + 0.3,    // 0.3 to 0.8
        cognitiveLoad: Math.random() * 0.7 + 0.1 // 0.1 to 0.8
      });
    }
    return data;
  };

  const chartData = generateSampleData();

  // Metrics cards data
  const metricsCards = [
    {
      title: 'Attention Level',
      value: realTimeMetrics?.attention || 0.7,
      unit: '',
      color: '#2196f3',
      icon: <TrendingUpIcon />,
      trend: '+5.2%',
      trendUp: true
    },
    {
      title: 'Stress Level',
      value: realTimeMetrics?.stress || 0.3,
      unit: '',
      color: '#f50057',
      icon: <TrendingDownIcon />,
      trend: '-2.1%',
      trendUp: false
    },
    {
      title: 'Focus Score',
      value: realTimeMetrics?.focus || 0.8,
      unit: '',
      color: '#4caf50',
      icon: <TrendingUpIcon />,
      trend: '+8.3%',
      trendUp: true
    },
    {
      title: 'Cognitive Load',
      value: realTimeMetrics?.cognitiveLoad || 0.4,
      unit: '',
      color: '#ff9800',
      icon: <TrendingDownIcon />,
      trend: '-1.7%',
      trendUp: false
    }
  ];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 600 }}>
            Welcome back, {user?.email?.split('@')[0]}!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Monitor your brain-computer interface metrics in real-time
          </Typography>
        </Box>
        
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={refreshData}
          >
            Refresh
          </Button>
          
          <Button
            variant={isStreaming ? "outlined" : "contained"}
            startIcon={isStreaming ? <PauseIcon /> : <PlayIcon />}
            onClick={isStreaming ? stopStreaming : startStreaming}
            color={isStreaming ? "secondary" : "primary"}
          >
            {isStreaming ? 'Stop' : 'Start'} Streaming
          </Button>
        </Box>
      </Box>

      {/* Status Cards */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Active Devices
                  </Typography>
                  <Typography variant="h4" sx={{ color: '#4caf50', fontWeight: 600 }}>
                    {deviceStatus.filter(d => d.status === 'active').length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    of {deviceStatus.length} total
                  </Typography>
                </Box>
                <Box sx={{ 
                  width: 50, 
                  height: 50, 
                  borderRadius: '50%', 
                  background: 'linear-gradient(45deg, #4caf50, #8bc34a)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <TrendingUpIcon sx={{ color: 'white' }} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Active Sessions
                  </Typography>
                  <Typography variant="h4" sx={{ color: '#2196f3', fontWeight: 600 }}>
                    {activeSessions.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    monitoring now
                  </Typography>
                </Box>
                <Box sx={{ 
                  width: 50, 
                  height: 50, 
                  borderRadius: '50%', 
                  background: 'linear-gradient(45deg, #2196f3, #64b5f6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <PlayIcon sx={{ color: 'white' }} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Connection Status
                  </Typography>
                  <Typography variant="h4" sx={{ 
                    color: connected ? '#4caf50' : '#f44336', 
                    fontWeight: 600 
                  }}>
                    {connected ? 'Online' : 'Offline'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    real-time data
                  </Typography>
                </Box>
                <Chip
                  label={connected ? 'Connected' : 'Disconnected'}
                  color={connected ? 'success' : 'error'}
                  size="small"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Data Quality
                  </Typography>
                  <Typography variant="h4" sx={{ color: '#ff9800', fontWeight: 600 }}>
                    {realTimeMetrics?.quality || '87'}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    signal integrity
                  </Typography>
                </Box>
                <Box sx={{ 
                  width: 50, 
                  height: 50, 
                  borderRadius: '50%', 
                  background: 'linear-gradient(45deg, #ff9800, #ffc107)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <TrendingUpIcon sx={{ color: 'white' }} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Real-time Metrics */}
      <Grid container spacing={3} mb={3}>
        {metricsCards.map((metric, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography color="text.secondary" variant="body2">
                    {metric.title}
                  </Typography>
                  <Box sx={{ 
                    width: 40, 
                    height: 40, 
                    borderRadius: '50%', 
                    background: metric.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                  }}>
                    {metric.icon}
                  </Box>
                </Box>
                
                <Typography variant="h3" sx={{ fontWeight: 600, mb: 1 }}>
                  {(metric.value * 100).toFixed(0)}%
                </Typography>
                
                <Box display="flex" alignItems="center">
                  <Chip
                    icon={metric.trendUp ? <TrendingUpIcon /> : <TrendingDownIcon />}
                    label={metric.trend}
                    color={metric.trendUp ? 'success' : 'error'}
                    size="small"
                    variant="outlined"
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        <Grid item xs={12} lg={8}>
          <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                Attention & Focus Trends (24 Hours)
              </Typography>
              <Box sx={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis 
                      dataKey="time" 
                      stroke="rgba(255,255,255,0.7)"
                      fontSize={12}
                    />
                    <YAxis 
                      stroke="rgba(255,255,255,0.7)"
                      fontSize={12}
                      domain={[0, 1]}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#1a1f3a',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: 'white'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="attention" 
                      stroke="#2196f3" 
                      strokeWidth={2}
                      dot={{ fill: '#2196f3', strokeWidth: 2, r: 4 }}
                      name="Attention"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="focus" 
                      stroke="#4caf50" 
                      strokeWidth={2}
                      dot={{ fill: '#4caf50', strokeWidth: 2, r: 4 }}
                      name="Focus"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="stress" 
                      stroke="#f50057" 
                      strokeWidth={2}
                      dot={{ fill: '#f50057', strokeWidth: 2, r: 4 }}
                      name="Stress"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card sx={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                Current Brain State
              </Typography>
              <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart 
                    cx="50%" 
                    cy="50%" 
                    innerRadius="40%" 
                    outerRadius="80%" 
                    data={[
                      {
                        name: 'Focus',
                        value: (realTimeMetrics?.focus || 0.8) * 100,
                        fill: '#4caf50'
                      }
                    ]}
                  >
                    <RadialBar 
                      dataKey="value" 
                      cornerRadius={10} 
                      fill="#4caf50"
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
              </Box>
              
              <Box textAlign="center" mt={2}>
                <Typography variant="h4" sx={{ fontWeight: 600, color: '#4caf50' }}>
                  {realTimeMetrics?.brainState || 'Focused'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Current mental state
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;