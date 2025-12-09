module.exports = () => {
  const express = require('express');
  const router = express.Router();
  ['feedback', 'games', 'vrar', 'marketplace', 'notifications', 'compliance'].forEach(route => {
    router.get(`/${route}`, (req, res) => res.json({ message: `${route} route` }));
  });
  return router;
};