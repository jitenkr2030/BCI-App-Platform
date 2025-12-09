import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    if (token && !socket) {
      const newSocket = io('http://localhost:3001', {
        auth: {
          token
        },
        transports: ['websocket', 'polling']
      });

      newSocket.on('connect', () => {
        console.log('Connected to server');
        setConnected(true);
      });

      newSocket.on('disconnect', () => {
        console.log('Disconnected from server');
        setConnected(false);
      });

      newSocket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
        setSocket(null);
        setConnected(false);
      };
    }
  }, [token]);

  const emitSignal = (signalData) => {
    if (socket && connected) {
      socket.emit('stream_signals', signalData);
    }
  };

  const joinSession = (sessionId) => {
    if (socket && connected) {
      socket.emit('join_session', sessionId);
    }
  };

  const leaveSession = (sessionId) => {
    if (socket && connected) {
      socket.emit('leave_session', sessionId);
    }
  };

  const getMetrics = () => {
    if (socket && connected) {
      socket.emit('get_metrics');
    }
  };

  const onSignalUpdate = (callback) => {
    if (socket) {
      socket.on('signal_update', callback);
      return () => socket.off('signal_update', callback);
    }
  };

  const onMetricsUpdate = (callback) => {
    if (socket) {
      socket.on('metrics_update', callback);
      return () => socket.off('metrics_update', callback);
    }
  };

  const onSessionUpdate = (callback) => {
    if (socket) {
      socket.on('session_update', callback);
      return () => socket.off('session_update', callback);
    }
  };

  const onError = (callback) => {
    if (socket) {
      socket.on('error', callback);
      return () => socket.off('error', callback);
    }
  };

  const value = {
    socket,
    connected,
    emitSignal,
    joinSession,
    leaveSession,
    getMetrics,
    onSignalUpdate,
    onMetricsUpdate,
    onSessionUpdate,
    onError
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};