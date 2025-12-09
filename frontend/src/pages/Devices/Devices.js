import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Menu,
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  MoreVert as MoreVertIcon,
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  Settings as SettingsIcon,
  Delete as DeleteIcon,
  Battery as BatteryIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon
} from '@mui/icons-material';
import axios from 'axios';
import toast from 'react-hot-toast';

const Devices = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [deviceMenuAnchor, setDeviceMenuAnchor] = useState(null);
  const [newDevice, setNewDevice] = useState({
    name: '',
    type: 'eeg',
    manufacturer: '',
    model: '',
    settings: {}
  });

  // Supported devices data
  const supportedDevices = {
    eeg: [
      { manufacturer: 'Emotiv', model: 'Epoc Plus', channels: 14, samplingRate: 256 },
      { manufacturer: 'Muse', model: 'Muse 2', channels: 4, samplingRate: 256 },
      { manufacturer: 'NeuroSky', model: 'MindWave', channels: 1, samplingRate: 128 }
    ],
    ecg: [
      { manufacturer: 'Polar', model: 'H10', channels: 1, samplingRate: 1000 },
      { manufacturer: 'BioRadio', model: 'Wireless', channels: 1, samplingRate: 500 }
    ],
    emg: [
      { manufacturer: 'Delsys', model: 'Trigno', channels: 16, samplingRate: 2000 }
    ]
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/devices');
      setDevices(response.data);
    } catch (error) {
      console.error('Failed to load devices:', error);
      toast.error('Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDevice = async () => {
    try {
      const response = await axios.post('/api/devices', newDevice);
      setDevices([...devices, response.data]);
      setAddDialogOpen(false);
      setNewDevice({
        name: '',
        type: 'eeg',
        manufacturer: '',
        model: '',
        settings: {}
      });
      toast.success('Device added successfully');
    } catch (error) {
      console.error('Failed to add device:', error);
      toast.error('Failed to add device');
    }
  };

  const handleDeviceAction = async (deviceId, action) => {
    try {
      switch (action) {
        case 'start':
          await axios.post(`/api/devices/${deviceId}/sessions`, {
            name: `Session ${Date.now()}`,
            type: 'monitoring'
          });
          toast.success('Session started');
          break;
        case 'stop':
          // Implementation would stop active sessions
          toast.success('Session stopped');
          break;
        case 'settings':
          // Open settings dialog
          break;
        case 'delete':
          await axios.delete(`/api/devices/${deviceId}`);
          setDevices(devices.filter(d => d.id !== deviceId));
          toast.success('Device deleted');
          break;
      }
      loadDevices(); // Refresh the list
    } catch (error) {
      console.error(`Failed to ${action} device:`, error);
      toast.error(`Failed to ${action} device`);
    }
  };

  const getDeviceIcon = (type) => {
    switch (type) {
      case 'eeg': return '🧠';
      case 'ecg': return '❤️';
      case 'emg': return '💪';
      default: return '📱';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'in_use': return 'warning';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 600 }}>
            Device Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your BCI devices and monitor their status
          </Typography>
        </Box>
        
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setAddDialogOpen(true)}
        >
          Add Device
        </Button>
      </Box>

      {/* Device Grid */}
      <Grid container spacing={3}>
        {devices.map((device) => (
          <Grid item xs={12} md={6} lg={4} key={device.id}>
            <Card sx={{ 
              height: '100%',
              background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1419 100%)',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Typography variant="h3">
                      {getDeviceIcon(device.type)}
                    </Typography>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {device.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {device.manufacturer} {device.model}
                      </Typography>
                    </Box>
                  </Box>
                  
                  <IconButton onClick={(e) => {
                    setSelectedDevice(device);
                    setDeviceMenuAnchor(e.currentTarget);
                  }}>
                    <MoreVertIcon />
                  </IconButton>
                </Box>

                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Chip
                    label={device.status.replace('_', ' ').toUpperCase()}
                    color={getStatusColor(device.status)}
                    size="small"
                  />
                  <Box display="flex" alignItems="center" gap={1}>
                    {device.status === 'active' ? (
                      <WifiIcon sx={{ color: 'success.main' }} />
                    ) : (
                      <WifiOffIcon sx={{ color: 'error.main' }} />
                    )}
                    <BatteryIcon sx={{ color: 'success.main' }} />
                  </Box>
                </Box>

                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Type: {device.type.toUpperCase()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Channels: {device.capabilities?.channels || 'N/A'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Sampling Rate: {device.capabilities?.samplingRate || 'N/A'} Hz
                  </Typography>
                </Box>

                {device.capabilities?.supportedMetrics && (
                  <Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Supported Metrics:
                    </Typography>
                    <Box display="flex" flexWrap="wrap" gap={0.5}>
                      {device.capabilities.supportedMetrics.map((metric, index) => (
                        <Chip
                          key={index}
                          label={metric}
                          size="small"
                          variant="outlined"
                          sx={{ fontSize: '0.7rem' }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>

              <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                <Button
                  size="small"
                  startIcon={device.status === 'active' ? <StopIcon /> : <PlayIcon />}
                  onClick={() => handleDeviceAction(device.id, device.status === 'active' ? 'stop' : 'start')}
                  color={device.status === 'active' ? 'secondary' : 'primary'}
                >
                  {device.status === 'active' ? 'Stop' : 'Start'}
                </Button>
                
                <Button
                  size="small"
                  startIcon={<SettingsIcon />}
                  onClick={() => handleDeviceAction(device.id, 'settings')}
                >
                  Settings
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {devices.length === 0 && !loading && (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No devices found
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Add your first BCI device to get started
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAddDialogOpen(true)}
          >
            Add Your First Device
          </Button>
        </Box>
      )}

      {/* Add Device Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Device</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Device Name"
                  value={newDevice.name}
                  onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })}
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Device Type</InputLabel>
                  <Select
                    value={newDevice.type}
                    onChange={(e) => setNewDevice({ 
                      ...newDevice, 
                      type: e.target.value,
                      manufacturer: '',
                      model: ''
                    })}
                  >
                    <MenuItem value="eeg">EEG</MenuItem>
                    <MenuItem value="ecg">ECG</MenuItem>
                    <MenuItem value="emg">EMG</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Manufacturer</InputLabel>
                  <Select
                    value={newDevice.manufacturer}
                    onChange={(e) => setNewDevice({ 
                      ...newDevice, 
                      manufacturer: e.target.value,
                      model: ''
                    })}
                  >
                    {supportedDevices[newDevice.type]?.map((device, index) => (
                      <MenuItem key={index} value={device.manufacturer}>
                        {device.manufacturer}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Model</InputLabel>
                  <Select
                    value={newDevice.model}
                    onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })}
                  >
                    {supportedDevices[newDevice.type]
                      ?.filter(device => device.manufacturer === newDevice.manufacturer)
                      .map((device, index) => (
                        <MenuItem key={index} value={device.model}>
                          {device.model} ({device.channels} channels, {device.samplingRate} Hz)
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {newDevice.manufacturer && newDevice.model && (
              <Alert severity="info" sx={{ mt: 2 }}>
                This device supports: {' '}
                {supportedDevices[newDevice.type]
                  ?.find(d => d.manufacturer === newDevice.manufacturer && d.model === newDevice.model)
                  ?.supportedMetrics?.join(', ') || 'Basic metrics'}
              </Alert>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleAddDevice} 
            variant="contained"
            disabled={!newDevice.name || !newDevice.manufacturer || !newDevice.model}
          >
            Add Device
          </Button>
        </DialogActions>
      </Dialog>

      {/* Device Menu */}
      <Menu
        anchorEl={deviceMenuAnchor}
        open={Boolean(deviceMenuAnchor)}
        onClose={() => setDeviceMenuAnchor(null)}
      >
        <MenuItem onClick={() => {
          handleDeviceAction(selectedDevice?.id, 'settings');
          setDeviceMenuAnchor(null);
        }}>
          <SettingsIcon sx={{ mr: 1 }} />
          Settings
        </MenuItem>
        <MenuItem onClick={() => {
          handleDeviceAction(selectedDevice?.id, 'delete');
          setDeviceMenuAnchor(null);
        }} sx={{ color: 'error.main' }}>
          <DeleteIcon sx={{ mr: 1 }} />
          Delete Device
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default Devices;