const crypto = require('crypto');
const getRequestContext = require('./logContext');

const SECRET = process.env.INTERNAL_SECRET || 'bodoi-lateral-secret';

function signToken(payload) {
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + 30_000
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', SECRET)
    .update(body)
    .digest('base64url');

  return `${body}.${sig}`;
}

async function fetchFromService(serviceUrl, req) {
  if (!serviceUrl) return null;

  const ctx = getRequestContext ? getRequestContext(req) : {};
  const kContent = req.kauth?.grant?.access_token?.content || {};

  const token = signToken({
    username: req.user?.username || kContent.preferred_username || 'anonymous',
    sub: ctx.sub || kContent.sub || null,
    jti: ctx.jti || kContent.jti || null,
    sessionId: ctx.sessionId || req.sessionID || null,
    roles: req.user?.roles || kContent.realm_access?.roles || [],
    sourceService: 'bodoi-portal'
  });

  const clientIp =
    req.header?.('x-client-ip') ||
    req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
    ctx.ip ||
    req.ip ||
    req.socket?.remoteAddress ||
    'unknown';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(`${serviceUrl.replace(/\/+$/, '')}/api/data`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-internal-token': token,
        'x-client-ip': clientIp
      }
    });

    if (!res.ok) {
      return null;
    }

    return await res.json();
  } catch (err) {
    console.error(`[lateralClient] Request failed to ${serviceUrl}:`, err.message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  signToken,
  fetchFromService
};
