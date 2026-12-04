const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SECRET = process.env.INTERNAL_SECRET || 'bodoi-lateral-secret';

function resolveDefaultLateralLogPath() {
  if (process.env.LATERAL_LOG_FILE) {
    return path.resolve(process.env.LATERAL_LOG_FILE);
  }
  const baseLogDir = process.env.LOG_DIR
    ? path.resolve(process.env.LOG_DIR)
    : path.join(__dirname, '../../logs');
  return path.join(baseLogDir, 'lateral.json');
}

function verifyInternalToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;

  const [payloadB64, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function createLateralLogger(logFilePath, targetService) {
  fs.mkdirSync(path.dirname(logFilePath), { recursive: true });

  return function writeLateralLog(entry) {
    const record = {
      timestamp: new Date().toISOString(),
      event: 'LATERAL_SERVICE_ACCESS',
      targetService,
      sourceService: entry.sourceService || 'bodoi-portal',
      username: entry.username || 'anonymous',
      sub: entry.sub || null,
      jti: entry.jti || null,
      sessionId: entry.sessionId || null,
      roles: entry.roles || [],
      ip: entry.ip || 'unknown',
      method: entry.method,
      path: entry.path,
      allowed: Boolean(entry.allowed),
      statusCode: entry.statusCode,
      reason: entry.reason || null
    };

    fs.appendFile(logFilePath, JSON.stringify(record) + '\n', (err) => {
      if (err) {
        console.error(`[${targetService}] Log write error:`, err.message);
      }
    });
  };
}

function createServiceAuth({ targetService, requiredRole, logFilePath }) {
  const resolvedLogPath = logFilePath || resolveDefaultLateralLogPath();
  const writeLog = createLateralLogger(resolvedLogPath, targetService);

  return function lateralAuth(req, res, next) {
    const tokenPayload = verifyInternalToken(req.header('x-internal-token'));
    let authMode = 'signed_token';

    let identity = tokenPayload;

    // Fallback cho kịch bản test mô phỏng bằng curl / script
    if (!identity && req.header('x-username')) {
      authMode = 'header_simulation';
      identity = {
        username: req.header('x-username'),
        sub: req.header('x-sub') || `sim-${req.header('x-username')}`,
        jti: req.header('x-jti') || `jti-sim-${Date.now()}`,
        sessionId: req.header('x-session-id') || null,
        roles: (req.header('x-roles') || '')
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean),
        sourceService: req.header('x-source-service') || 'bodoi-portal'
      };
    }

    const ip =
      req.header('x-client-ip') ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    if (!identity || !identity.username) {
      writeLog({
        sourceService: req.header('x-source-service') || 'bodoi-portal',
        username: 'anonymous',
        ip,
        method: req.method,
        path: req.originalUrl,
        allowed: false,
        statusCode: 401,
        reason: 'missing_or_invalid_token'
      });
      return res.status(401).json({ error: 'Unauthorized: invalid or missing internal token' });
    }

    const roles = Array.isArray(identity.roles) ? identity.roles : [];
    const hasRole = !requiredRole || roles.includes(requiredRole) || roles.includes('admin');

    if (!hasRole) {
      writeLog({
        ...identity,
        ip,
        method: req.method,
        path: req.originalUrl,
        allowed: false,
        statusCode: 403,
        reason: `missing_role:${requiredRole}`
      });
      return res.status(403).json({
        error: `Forbidden: requires role '${requiredRole}'`,
        authMode
      });
    }

    writeLog({
      ...identity,
      ip,
      method: req.method,
      path: req.originalUrl,
      allowed: true,
      statusCode: 200,
      reason: `granted_${authMode}`
    });

    // Gắn vào req.lateralUser để middleware/audit.js của Bodoi-portal dùng trực tiếp
    req.lateralUser = {
      username: identity.username,
      sub: identity.sub || null,
      jti: identity.jti || null,
      sessionId: identity.sessionId || null,
      roles,
      userAgent: req.get('user-agent') || null,
      sourceService: identity.sourceService || 'bodoi-portal'
    };

    next();
  };
}

module.exports = {
  createServiceAuth,
  createLateralLogger,
  resolveDefaultLateralLogPath
};
