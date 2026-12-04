//console.log('APP VERSION 999');
const express = require('express');
const path = require('path');

const {
    sessionConfig,
    keycloak
} = require('./config/keycloak');

const app = express();

app.use(sessionConfig);
app.use(keycloak.middleware());

const { attachUser } = require('./middleware/auth');

const audit = require('./middleware/audit');

const logger = require('./services/logger');

const getRequestContext  = require('./services/logContext');

const baseline = require('./services/userBaseline');

app.use(attachUser);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static('public'));

app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        if (res.statusCode === 304) return;

        const ctx = getRequestContext(req);
        const outcome = res.statusCode < 400 ? 'success' : 'failure';

        logger.httpLogger.info(`${req.method} ${req.originalUrl} [${outcome}]`, {
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            outcome,
            user:
                req.user?.username ||
                req.kauth?.grant?.access_token?.content?.preferred_username ||
                'anonymous',
            ip: ctx.ip,
            userAgent: ctx.userAgent,
            sessionId: ctx.sessionId,
            sub: ctx.sub,
            jti: ctx.jti,
        durationMs: Date.now() - start
        });
    });
    next();
});

app.use('/', require('./routes/public'));
app.use('/public', require('./routes/public'));
app.use('/profile', require('./routes/profile'));
app.use('/admin', require('./routes/admin'));
app.use('/documents', require('./routes/documents'));
app.use('/hr', require('./routes/hr'));
app.use('/finance', require('./routes/finance'));
app.use('/it', require('./routes/it'));

app.get(
    '/login',
    keycloak.protect(),
    audit(
        'logged in'
    ),
    (req, res) => {

        baseline.checkLogin(req, res);
        res.redirect('/public');
    }
);

app.get(
    '/signout',
    audit(
        'logged out'
    ),
    (req, res) => {

        if (req.session) {

            req.session.destroy((err) => {

                if (err) {
                    console.error(err);
                }

                res.redirect('/logout');
            });

        } else {

            res.redirect('/logout');
        }
    }
);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Running on ${PORT}`);
});
