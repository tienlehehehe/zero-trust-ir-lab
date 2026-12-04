const path = require('path');
const express = require('express');

process.env.LOG_DIR = process.env.LOG_DIR || path.join(__dirname, '../logs');
process.env.SERVICE_NAME = process.env.SERVICE_NAME || 'it-service';

const { createServiceAuth } = require('../shared/auth-logger');
const audit = require('../../Bodoi-portal/middleware/audit');

const app = express();
const PORT = process.env.IT_SERVICE_PORT || 3003;

app.use(express.json());

const itAuth = createServiceAuth({
  targetService: 'it-service',
  requiredRole: 'it'
});

app.get('/health', (req, res) => {
  res.json({ service: 'it-service', status: 'ok', port: PORT });
});

app.get(
  '/api/data',
  itAuth,
  audit('accessed it-service data', 'IT_SERVICE_ACCESS'),
  (req, res) => {
    res.json({
      service: 'it-service',
      user: req.lateralUser.username,
      sub: req.lateralUser.sub,
      jti: req.lateralUser.jti,
      items: [
        'HOST | srv-app-01 | 10.10.20.11',
        'HOST | db-core-01 | 10.10.30.10'
      ]
    });
  }
);

app.listen(PORT, () => {
  console.log(`[it-service] listening on http://localhost:${PORT}`);
});
