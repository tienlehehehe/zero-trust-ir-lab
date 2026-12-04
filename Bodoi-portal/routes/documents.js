const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/auth');
const audit = require('../middleware/audit');
const documentService = require('../services/documentService');

router.get(
    '/',
    protect(),
    audit('accessed document list', 'DOCUMENT_LIST_ACCESS'),
    async (req, res, next) => {
        try {
            const docs = await documentService.getDocuments();
            res.render('documents', { docs });
        } catch (err) {
            audit(`document list error: ${err.message}`, 'DOCUMENT_LIST_ERROR', 'error')(req, res);
            next(err);
        }
    }
);

router.get(
    '/:id/download',
    protect(),
    async (req, res, next) => {
        try {
            const doc = await documentService.getDocumentById(req.params.id);

            if (!doc) {
                audit(
                    `attempted download of unknown document ID ${req.params.id}`,
                    'DOCUMENT_DOWNLOAD_NOT_FOUND',
                    'warn',
                    `document_id:${req.params.id}`
                )(req, res);

                return res.status(404).send('Document not found');
            }

            const userRoles =
                req.lateralUser?.roles ||
                req.user?.roles ||
                req.kauth?.grant?.access_token?.content?.realm_access?.roles ||
                [];
            const canDownload = userRoles.some(role => doc.allowedRoles.includes(role));

            if (!canDownload) {
                audit(
                    `denied download of document "${doc.name}"`,
                    'DOCUMENT_DOWNLOAD_DENIED',
                    'warn',
                    `document:${doc.name}`
                )(req, res);

                return res.status(403).send('Access denied');
            }

            const repeatCount = Math.min(Math.max(parseInt(req.query.repeat || '1', 10) || 1, 1), 5000);
            const contentText = `Document: ${doc.name} (ID: ${doc.id})\n---\n`
                + doc.content.trim().repeat(repeatCount)
                + '\n';
            const fileBuffer = Buffer.from(contentText, 'utf8');
            const safeFilename = `${doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'document-' + doc.id}.txt`;

            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
            res.setHeader('Content-Length', Buffer.byteLength(fileBuffer));

            res.on('finish', () => {
                const headerBytes = Number(res.getHeader('content-length') || 0);
                const responseBytes = headerBytes > 0 ? headerBytes : fileBuffer.length;

                audit(
                    `downloaded document "${doc.name}"`,
                    'DOCUMENT_DOWNLOAD',
                    'info',
                    `document:${doc.name}`,
                    {
                        documentId: doc.id,
                        documentName: doc.name,
                        statusCode: res.statusCode,
                        responseBytes
                    }
                )(req, res);
            });

            return res.status(200).send(fileBuffer);
        } catch (err) {
            audit(`document download error: ${err.message}`, 'DOCUMENT_DOWNLOAD_ERROR', 'error')(req, res);
            next(err);
        }
    }
);

router.get(
    '/:id',
    protect(),
    async (req, res, next) => {
        try {
            const doc = await documentService.getDocumentById(req.params.id);

            if (!doc) {
                audit(
                    `attempted access to unknown document ID ${req.params.id}`,
                    'DOCUMENT_NOT_FOUND',
                    'warn',
                    `document_id:${req.params.id}`
                )(req, res);

                return res.status(404).send('Document not found');
            }

            const userRoles = req.user?.roles || [];
            const canView = userRoles.some(role => doc.allowedRoles.includes(role));

            if (!canView) {
                audit(
                    `denied access to document "${doc.name}"`,
                    'DOCUMENT_ACCESS_DENIED',
                    'warn',
                    `document:${doc.name}`
                )(req, res);

                return res.status(403).send('Access denied');
            }

            audit(
                `viewed document "${doc.name}"`,
                'DOCUMENT_VIEW',
                'info',
                `document:${doc.name}`
            )(req, res, () => {
                res.render('document-detail', { document: doc });
            });
        } catch (err) {
            audit(`document error: ${err.message}`, 'DOCUMENT_ERROR', 'error')(req, res);
            next(err);
        }
    }
);

module.exports = router;
