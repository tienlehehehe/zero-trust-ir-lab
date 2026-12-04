function getRequestContext(req) {
    const tokenContent =
        req.kauth?.grant?.access_token?.content ||
        req.user?.token?.content ||
        {};

    const ip =
        req.headers['x-mock-ip'] ||
        req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        req.ip ||
        req.connection?.remoteAddress ||
        'unknown';

    return {
        ip,
        userAgent: req.get('user-agent') || req.headers['user-agent'] || 'unknown',
        sessionId: req.sessionID || req.session?.id || null,
        sub: tokenContent.sub || req.user?.sub || req.user?.id || null,
        jti: tokenContent.jti || null
    };
}

module.exports = getRequestContext ;
