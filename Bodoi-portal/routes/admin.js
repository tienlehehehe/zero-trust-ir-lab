const express = require('express');
const router = express.Router();

const {
    protect,
    hasRole
} = require('../middleware/auth');

const audit =
    require('../middleware/audit');

router.get(
    '/',
    protect(),
    hasRole('admin'),
    audit(
        'accessed admin',
        'ADMIN_ACCESS'
    ),
    (req, res) => {

        res.render('admin');
    }
);

module.exports = router;
