const express = require('express');
const router = express.Router();
const { protect, hasAnyRole } = require('../middleware/auth');
const audit = require('../middleware/audit');
const { fetchFromService } = require('../services/lateralClient');

router.get(
  '/',
  protect(),
  hasAnyRole(['it', 'admin']),
  audit('accessed it', 'IT_ACCESS'),
  async (req, res) => {
    let remoteData = null;
    try {
      remoteData = await fetchFromService(
        process.env.IT_SERVICE_URL || 'http://localhost:3003',
        req
      );
    } catch (err) {
      console.error('[routes/IT] fetchFromService error:', err.message);
    }

    res.render('it', { remoteData });
  }
);

module.exports = router;
