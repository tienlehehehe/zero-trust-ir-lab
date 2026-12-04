const express = require('express');
const router = express.Router();
const { protect, hasAnyRole } = require('../middleware/auth');
const audit = require('../middleware/audit');
const { fetchFromService } = require('../services/lateralClient');

router.get(
  '/',
  protect(),
  hasAnyRole(['finance', 'admin']),
  audit('accessed finance', 'FINANCE_ACCESS'),
  async (req, res) => {
    let remoteData = null;
    try {
      remoteData = await fetchFromService(
        process.env.FINANCE_SERVICE_URL || 'http://localhost:3002',
        req
      );
    } catch (err) {
      console.error('[routes/finance] fetchFromService error:', err.message);
    }

    res.render('finance', { remoteData });
  }
);

module.exports = router;
