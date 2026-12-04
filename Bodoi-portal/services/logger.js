const fs = require('fs');
const os = require('os');
const path = require('path');
const winston = require('winston');

const logDir = process.env.LOG_DIR
    ? path.resolve(process.env.LOG_DIR)
    : path.join(__dirname, '../logs');

if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

const commonMeta = {
    appService: process.env.SERVICE_NAME || 'bodoi-portal',
    appHost: os.hostname(),
    environment: process.env.NODE_ENV || 'development'
};

// console
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message }) => {
        return `[${timestamp}] ${level}: ${message}`;
    })
);

// json
const jsonFormat = winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

const logger = winston.createLogger({
    level: 'info',
    defaultMeta: commonMeta,
    transports: [
        new winston.transports.Console({ format: consoleFormat }),
        new winston.transports.File({
            filename: path.join(logDir, 'audit.json'),
            format: jsonFormat
        })
    ],
    // Bắt lỗi đồng bộ chưa được xử lý (uncaughtException)
    exceptionHandlers: [
        new winston.transports.File({
            filename: path.join(logDir, 'exceptions.log'),
            format: jsonFormat
        }),
        new winston.transports.Console({ format: consoleFormat })
    ],
    // Bắt Promise bị từ chối nhưng không có .catch() (unhandledRejection)
    rejectionHandlers: [
        new winston.transports.File({
            filename: path.join(logDir, 'exceptions.log'),
            format: jsonFormat
        }),
        new winston.transports.Console({ format: consoleFormat })
    ]
});

// http
const httpLogger = winston.createLogger({
    level: 'info',
    defaultMeta: { ...commonMeta, logType: 'http' },
    transports: [
        new winston.transports.File({
            filename: path.join(logDir, 'http.log'),
            format: jsonFormat
        })
    ]
});

logger.httpLogger = httpLogger;
module.exports = logger;
