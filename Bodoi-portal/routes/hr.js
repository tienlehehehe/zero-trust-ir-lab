const express = require('express');
const router = express.Router();
const { protect, hasAnyRole } = require('../middleware/auth');
const audit = require('../middleware/audit');
const { fetchFromService } = require('../services/lateralClient');

router.get(
  '/',
  protect(),
  hasAnyRole(['hr', 'admin']),
  audit('accessed hr', 'HR_ACCESS'),
  async (req, res) => {
    let remoteData = null;
    try {
      remoteData = await fetchFromService(
        process.env.HR_SERVICE_URL || 'http://localhost:3001',
        req
      );
    } catch (err) {
      console.error('[routes/hr] fetchFromService error:', err.message);
    }

    res.render('hr', { remoteData });
  }
);

module.exports = router;
