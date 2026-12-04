const path = require('path');
const express = require('express');

process.env.LOG_DIR = process.env.LOG_DIR || path.join(__dirname, '../logs');
process.env.SERVICE_NAME = process.env.SERVICE_NAME || 'hr-service';

const { createServiceAuth } = require('../shared/auth-logger');
const audit = require('../../Bodoi-portal/middleware/audit');

const app = express();
const PORT = process.env.HR_SERVICE_PORT || 3001;

app.use(express.json());

const hrAuth = createServiceAuth({
  targetService: 'hr-service',
  requiredRole: 'hr'
});

app.get('/health', (req, res) => {
  res.json({ service: 'hr-service', status: 'ok', port: PORT });
});

app.get(
  '/api/data',
  hrAuth,
  audit('accessed hr-service data', 'HR_SERVICE_ACCESS'),
  (req, res) => {
    res.json({
      service: 'hr-service',
      user: req.lateralUser.username,
      sub: req.lateralUser.sub,
      jti: req.lateralUser.jti,
      items: [
        'EMP-101 | Alice Nguyen | Engineering',
        'EMP-102 | Bob Tran | Operations'
      ]
    });
  }
);

app.listen(PORT, () => {
  console.log(`[hr-service] listening on http://localhost:${PORT}`);
});
