const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

module.exports = (engines) => {
  const router = express.Router();

  // Mock user for demo purposes
  const mockUsers = [
    {
      id: 'user-1',
      email: 'demo@bci-platform.com',
      password: '$2a$10$rOtFJKO.5F.8W9Q6K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z7a8b9c0d1e', // demo123
      tenantId: 'tenant-1',
      role: 'admin'
    }
  ];

  // Login
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      // For demo, check against mock user
      const user = mockUsers.find(u => u.email === email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      // In production, compare password hash
      const isValidPassword = email === 'demo@bci-platform.com' && password === 'demo123';
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { userId: user.id, tenantId: user.tenantId, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.json({
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Register
  router.post('/register', async (req, res) => {
    try {
      const { email, password, name } = req.body;

      // Check if user already exists
      const existingUser = mockUsers.find(u => u.email === email);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create new user
      const newUser = {
        id: uuidv4(),
        email,
        password: hashedPassword,
        tenantId: uuidv4(),
        role: 'user',
        name
      };

      mockUsers.push(newUser);

      // Generate JWT token
      const token = jwt.sign(
        { userId: newUser.id, tenantId: newUser.tenantId, role: newUser.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.status(201).json({
        message: 'User created successfully',
        token,
        user: {
          id: newUser.id,
          email: newUser.email,
          role: newUser.role,
          tenantId: newUser.tenantId
        }
      });

    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Get current user
  router.get('/me', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.split(' ')[1];

      if (!token) {
        return res.status(401).json({ message: 'No token provided' });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = mockUsers.find(u => u.id === decoded.userId);

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId
        }
      });

    } catch (error) {
      console.error('Get user error:', error);
      res.status(403).json({ message: 'Invalid or expired token' });
    }
  });

  return router;
};