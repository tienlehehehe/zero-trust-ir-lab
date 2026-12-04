const logger = require('../services/logger');
const getRequestContext = require('../services/logContext');

function audit(
    action,
    eventType = 'AUDIT_ACTION',
    level = 'info',
    resource = null,
    extraMeta = {}
) {
    return (req, res, next) => {
        const ctx = getRequestContext ? getRequestContext(req) : {};
        const kContent = req.kauth?.grant?.access_token?.content || {};
        const lateralUser = req.lateralUser || null;

        const username =
            lateralUser?.username ||
            req.user?.username ||
            kContent.preferred_username ||
            'anonymous';

        const roles =
            lateralUser?.roles ||
            req.user?.roles ||
            kContent.realm_access?.roles ||
            [];

        const ip =
            req.header?.('x-client-ip') ||
            ctx.ip ||
            req.ip ||
            req.socket?.remoteAddress ||
            req.connection?.remoteAddress ||
            'unknown';

        let resolvedEvent = eventType;

        if (eventType === 'AUDIT_ACTION') {
            if (action.includes('logged in')) {
                resolvedEvent = 'USER_LOGIN';
            } else if (action.includes('logged out')) {
                resolvedEvent = 'USER_LOGOUT';
            } else if (action.includes('denied access')) {
                resolvedEvent = 'ACCESS_DENIED';
            }
        }

        const payload = {
            event: resolvedEvent,
            action,
            username,
            roles,
            ip,
            userAgent: lateralUser?.userAgent || ctx.userAgent || req.get?.('user-agent') || null,
            sessionId: lateralUser?.sessionId || ctx.sessionId || req.sessionID || null,
            sub: lateralUser?.sub || ctx.sub || kContent.sub || null,
            jti: lateralUser?.jti || ctx.jti || kContent.jti || null,
            ...(resource ? { resource } : {}),
            ...extraMeta,
            method: req.method,
            path: req.originalUrl
        };
        
        const logFn = typeof logger[level] === 'function'
            ? logger[level].bind(logger)
            : logger.info.bind(logger);

        logFn(`${username} ${action}`, payload);

        if (typeof next === 'function') {
            next();
        }
    };
}

module.exports = audit;
