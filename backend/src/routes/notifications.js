module.exports = () => { const express = require('express'); const router = express.Router(); router.get('/', (req, res) => res.json({ message: 'notifications route' })); return router; };
