module.exports = (engines) => {
  const express = require('express');
  const router = express.Router();
  router.get('/', (req, res) => res.json({ message: 'Billing route' }));
  return router;
};