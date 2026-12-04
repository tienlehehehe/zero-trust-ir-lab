const { keycloak } = require('../config/keycloak');
const audit = require('./audit');
const baseline = require('../services/userBaseline');

// loc role
function filterRoles(roles = []) {
    return roles.filter(role =>
        role !== 'offline_access' &&
        role !== 'uma_authorization' &&
        !role.startsWith('default-roles-')
    );
}

function recordAccessDenied(req, res, userRoles, requiredRoles, reason = 'forbidden') {
    const isPrivilegeRoute = /^\/(hr|finance|it|admin)(\/|$)/i.test(req.originalUrl);
    const eventType =
        reason === 'unauthorized'
            ? 'UNAUTHORIZED_ACCESS_ATTEMPT'
            : (isPrivilegeRoute ? 'PRIVILEGE_ESCALATION_ATTEMPT' : 'ACCESS_DENIED');

    audit(
        `denied access to ${req.originalUrl}`,
        eventType,
        'warn',
        null,
        {
            roles: userRoles,
            requiredRoles,
            reason,
            outcome: 'denied'
        }
    )(req, res, () => {});
}

// 1. Yêu cầu đăng nhập (tự động refresh token nếu hết hạn)
function protect() {
    return keycloak.protect();
}

// 2. Hàm helper lấy danh sách Realm Roles an toàn (tránh crash khi chưa login)
function getUserRoles(req) {
    const token = req.kauth?.grant?.access_token;

    if (!token || token.isExpired()) {
        return [];
    }

    const roles = token.content?.realm_access?.roles || [];
    return filterRoles(roles);
}

/// 3. Kiểm tra có đúng 1 role cụ thể
function hasRole(role) {
    return (req, res, next) => {
        const token = req.kauth?.grant?.access_token;
        if (!token || token.isExpired()) {
            recordAccessDenied(req, res, [], [role], 'unauthorized');
            return res.status(401).send('Unauthorized');
        }

        const userRoles = getUserRoles(req);
        if (userRoles.includes(role)) {
            return next();
        }

        recordAccessDenied(req, res, userRoles, [role], 'forbidden');
        return res.status(403).send('Forbidden');
    };
}

// 4. Kiểm tra có ít nhất 1 role trong danh sách cho phép (VD: ['admin', 'manager'])
function hasAnyRole(roles = []) {
    return (req, res, next) => {
        const token = req.kauth?.grant?.access_token;
        if (!token || token.isExpired()) {
            recordAccessDenied(req, res, [], roles, 'unauthorized');
            return res.status(401).send('Unauthorized');
        }

        const userRoles = getUserRoles(req);
        const allowed = userRoles.some(role => roles.includes(role));

        if (allowed) {
            return next();
        }

        recordAccessDenied(req, res, userRoles, roles, 'forbidden');
        return res.status(403).send('Forbidden');
    };
}

// 5. Gắn thông tin user vào req.user và res.locals.user để dùng chung cho mọi file EJS
function attachUser(req, res, next) {
    res.locals.user = null;

    if (req.kauth?.grant?.access_token) {
        const token = req.kauth.grant.access_token.content;

        res.locals.user = {
            username: token.preferred_username,
            email: token.email,
            roles: filterRoles(
                token.realm_access?.roles || []
            )
        };
    }

    res.locals.hasRole = (role) =>
        res.locals.user?.roles?.includes(role);

    res.locals.hasAnyRole = (roles) =>
        roles.some(role =>
            res.locals.user?.roles?.includes(role)
        );

    req.user = res.locals.user;

    if (req.user?.username) {
        res.on('finish', () => {
            const ev = req.auditEvent || null;
            baseline.recordActivity(req, { event: ev });
        });
    }

    next();
}

module.exports = {
    protect,
    getUserRoles,
    hasRole,
    hasAnyRole,
    attachUser,
    filterRoles
};
