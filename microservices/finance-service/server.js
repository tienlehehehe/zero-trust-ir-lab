const path = require('path');
const express = require('express');

process.env.LOG_DIR = process.env.LOG_DIR || path.join(__dirname, '../logs');
process.env.SERVICE_NAME = process.env.SERVICE_NAME || 'finance-service';

const { createServiceAuth } = require('../shared/auth-logger');
const audit = require('../../Bodoi-portal/middleware/audit');

const app = express();
const PORT = process.env.FINANCE_SERVICE_PORT || 3002;

app.use(express.json());

const financeAuth = createServiceAuth({
  targetService: 'finance-service',
  requiredRole: 'finance'
});

app.get('/health', (req, res) => {
  res.json({ service: 'finance-service', status: 'ok', port: PORT });
});

app.get(
  '/api/data',
  financeAuth,
  audit('accessed finance-service data', 'FINANCE_SERVICE_ACCESS'),
  (req, res) => {
    res.json({
      service: 'finance-service',
      user: req.lateralUser.username,
      sub: req.lateralUser.sub,
      jti: req.lateralUser.jti,
      items: [
        'BUDGET-2026 | Cyber-Ops | $250,000',
        'BUDGET-2026 | Infra-Cloud | $410,000'
      ]
    });
  }
);

app.listen(PORT, () => {
  console.log(`[finance-service] listening on http://localhost:${PORT}`);
});
