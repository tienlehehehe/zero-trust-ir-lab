const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/auth');
const { filterRoles } = require('../middleware/auth');

const audit = require('../middleware/audit');

router.get(
    '/',
    protect(),
    audit(
        'accessed profile',
        'PROFILE_ACCESS'
    ),
    (req, res) => {

        const token =
            req.kauth.grant.access_token.content;

        res.render('profile', {

            username:
                token.preferred_username,

            email:
                token.email,

            roles: filterRoles(
                token.realm_access?.roles || []
            )

        });

    }
);

module.exports = router;
