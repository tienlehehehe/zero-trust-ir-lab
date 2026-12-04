const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const audit = require('../middleware/audit');
const getRequestContext = require('./logContext');

const STORE = process.env.USER_BASELINE_FILE
  ? path.resolve(process.env.USER_BASELINE_FILE)
  : path.join(__dirname, '../logs/user_baseline.json');

const ACCEPT_AFTER = parseInt(process.env.BASELINE_ACCEPT_AFTER || '3', 10);
const SKIP_EVENTS = new Set(['USER_LOGIN', 'LOGIN_CONTEXT_CHANGED']);

let store = {};
try {
  store = JSON.parse(fs.readFileSync(STORE, 'utf8'));
} catch {
  store = {};
}

function persist() {
  try {
    fs.mkdirSync(path.dirname(STORE), { recursive: true });
    const tmp = STORE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store));
    fs.renameSync(tmp, STORE);
  } catch (err) {
    console.error('[userBaseline] persist error:', err.message);
  }
}

let asnReader = null;
if (process.env.GEOIP_ASN_DB) {
  try {
    require('maxmind')
      .open(process.env.GEOIP_ASN_DB)
      .then((r) => { asnReader = r; })
      .catch((e) => console.error('[userBaseline] ASN db error:', e.message));
  } catch (e) {
    console.error('[userBaseline] maxmind not installed:', e.message);
  }
}

const normalizeIp = (ip) => String(ip || 'unknown').replace(/^::ffff:/, '');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);

function lookupAsn(req, ip) {
  const headerAsn = req.get?.('x-client-asn');
  if (headerAsn) return { asn: String(headerAsn).replace(/^AS/i, ''), asnOrg: null };
  try {
    const r = asnReader && asnReader.get(ip);
    if (r) {
      return {
        asn: String(r.autonomous_system_number),
        asnOrg: r.autonomous_system_organization || null
      };
    }
  } catch {
    /* IP private hoặc không hợp lệ */
  }
  return { asn: null, asnOrg: null };
}

function deviceFingerprint(req) {
  const fromClient = req.get?.('x-device-fp');
  if (fromClient) return 'c:' + sha(fromClient);
  const parts = ['user-agent', 'accept-language', 'sec-ch-ua', 'sec-ch-ua-platform']
    .map((h) => req.get?.(h) || '')
    .join('|');
  return 's:' + sha(parts);
}

function snapshot(req, reason, lastEvent = null) {
  const ctx = getRequestContext ? getRequestContext(req) : {};
  const ip = normalizeIp(req.header?.('x-client-ip') || ctx.ip || req.ip);
  const { asn, asnOrg } = lookupAsn(req, ip);
  return {
    ip,
    asn,
    asnOrg,
    deviceFp: deviceFingerprint(req),
    userAgent: ctx.userAgent || null,
    appHost: os.hostname(),
    seenAt: new Date().toISOString(),
    lastEvent,
    reason
  };
}

function usernameOf(req) {
  const k = req.kauth?.grant?.access_token?.content || {};
  return (req.lateralUser?.username || req.user?.username || k.preferred_username || '').toLowerCase();
}

// Ghi nhận ngữ cảnh từ log cuối cùng của user
function recordActivity(req, meta = {}) {
  const ev = meta.event || null;
  if (ev && SKIP_EVENTS.has(ev)) return;

  const key = usernameOf(req);
  if (!key || key === 'anonymous') return;

  const cur = snapshot(req, 'last_log', ev);
  const prev = store[key];

  if (prev && prev.candidate) {
    // Đang có bất thường chưa được chấp nhận: giữ baseline cũ, chỉ cập nhật thời điểm log cuối
    prev.seenAt = cur.seenAt;
    if (ev) prev.lastEvent = ev;
  } else {
    store[key] = cur;
  }
  persist();
}

// Gọi ngay sau khi ghi USER_LOGIN: đối chiếu với log cuối cùng trước đó của user
function checkLogin(req, res) {
  const key = usernameOf(req);
  if (!key || key === 'anonymous') return null;

  const cur = snapshot(req, 'login', 'USER_LOGIN');
  const prev = store[key];

  if (!prev) {
    store[key] = cur;
    persist();
    return null;
  }

  const ipChanged = prev.ip !== cur.ip;
  const asnChanged = Boolean(prev.asn && cur.asn && prev.asn !== cur.asn);
  const deviceChanged = prev.deviceFp !== cur.deviceFp;

  if (!(ipChanged || asnChanged || deviceChanged)) {
    store[key] = { ...cur, reason: prev.reason, lastEvent: prev.lastEvent };
    persist();
    return null;
  }

  const changed = [ipChanged && 'ip', asnChanged && 'asn', deviceChanged && 'device']
    .filter(Boolean)
    .join(',');

  audit(
    `login context changed (${changed})`,
    'LOGIN_CONTEXT_CHANGED',
    'warn',
    null,
    {
      username: key,
      ip: cur.ip,
      changed,
      ipChanged,
      asnChanged,
      deviceChanged,
      asn: cur.asn,
      asnOrg: cur.asnOrg,
      deviceFp: cur.deviceFp,
      prevIp: prev.ip,
      prevAsn: prev.asn,
      prevDeviceFp: prev.deviceFp,
      prevUserAgent: prev.userAgent,
      prevAppHost: prev.appHost,
      prevSeenAt: prev.seenAt,
      prevLastEvent: prev.lastEvent,
      prevSeenReason: prev.reason,
      outcome: 'anomaly'
    }
  )(req, res, () => {});

  const same =
    prev.candidate &&
    prev.candidate.deviceFp === cur.deviceFp &&
    prev.candidate.asn === cur.asn;
  const candidate = same ? prev.candidate : { deviceFp: cur.deviceFp, asn: cur.asn, count: 0 };
  candidate.count += 1;

  store[key] = candidate.count >= ACCEPT_AFTER ? cur : { ...prev, candidate };
  persist();
  return { changed };
}

module.exports = { checkLogin, recordActivity, snapshot };
