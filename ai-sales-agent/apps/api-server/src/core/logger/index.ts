import winston from 'winston';
import { env } from '../../config/env';

const isDev = env.NODE_ENV === 'development';

// Development: human-readable colorized output
// Production: structured JSON for container log collection (stdout)
const consoleFormat = isDev
  ? winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({ format: 'HH:mm:ss' }),
      winston.format.simple(),
    )
  : winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json(),
    );

const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

export const logger = winston.createLogger({
  level: isDev ? 'debug' : 'info',
  transports: [
    // Always log to stdout — required for container log collection
    new winston.transports.Console({ format: consoleFormat }),

    // File transports are supplementary (useful on bare-metal; silently skipped in containers)
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: fileFormat,
      maxsize: 5242880, // 5 MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: fileFormat,
      maxsize: 5242880,
      maxFiles: 5,
    }),
  ],
  // Pipe uncaught exceptions to stdout so they are never silently lost in containers
  exceptionHandlers: [
    new winston.transports.Console({ format: consoleFormat }),
    new winston.transports.File({ filename: 'logs/exceptions.log', format: fileFormat }),
  ],
  rejectionHandlers: [
    new winston.transports.Console({ format: consoleFormat }),
    new winston.transports.File({ filename: 'logs/rejections.log', format: fileFormat }),
  ],
});
