const session = require('express-session');
const Keycloak = require('keycloak-connect');

const memoryStore = new session.MemoryStore();

const sessionConfig = session({
    secret: process.env.SESSION_SECRET || 'Bodoi-secret',
    resave: false,
    saveUninitialized: true,
    store: memoryStore
});

const keycloakConfig = {
    realm: process.env.KEYCLOAK_REALM,
    "auth-server-url":
        process.env.KEYCLOAK_AUTH_SERVER_URL,
    resource: process.env.KEYCLOAK_CLIENT_ID,
    credentials: {
        secret: process.env.KEYCLOAK_CLIENT_SECRET
    },
    "confidential-port": 0
};

const keycloak = new Keycloak({ store: memoryStore }, keycloakConfig);

module.exports = {
    sessionConfig,
    keycloak
};
