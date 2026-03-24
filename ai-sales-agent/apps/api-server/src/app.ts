import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { prisma } from './database/prisma/client';
import { errorHandler } from './core/middleware/error.handler';
import { requestLogger } from './core/middleware/request.logger';
import { inputSanitizer } from './core/middleware/input.sanitizer';

// Module routes
import { authRoutes } from './modules/auth/auth.routes';
import { productRoutes } from './modules/products/product.routes';
import { customerRoutes } from './modules/customers/customer.routes';
import { conversationRoutes } from './modules/conversations/conversation.routes';
import { leadRoutes } from './modules/leads/lead.routes';
import { escalationRoutes } from './modules/escalations/escalation.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { notificationRoutes } from './modules/notifications/notification.routes';
import { auditLogRoutes } from './modules/audit-logs/audit-log.routes';
import { adminsRoutes } from './modules/auth/admins.routes';
import { webhookRoutes } from './modules/webhooks/webhook.routes';

export function createApp(): Application {
  const app = express();

  // ==========================================
  // Security Middleware
  // ==========================================

  // Helmet - sets various HTTP security headers
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: { maxAge: 31536000, includeSubDomains: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xContentTypeOptions: true, // nosniff
    xFrameOptions: true, // DENY - prevents clickjacking
    xXssProtection: true, // XSS filter
  }));

  // CORS - locked to specific origins
  app.use(cors({
    origin: env.CORS_ORIGIN.split(',').map(o => o.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  }));

  // Global rate limiter
  app.use(rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path.startsWith(`${env.API_PREFIX}/webhooks`), // Skip for simulations
    message: { success: false, error: 'Too many requests, please try again later' },
  }));

  // Raw body capture for the FB webhook route — required for signature verification
  app.use(
    `${env.API_PREFIX}/webhooks/fb`,
    express.raw({ type: 'application/json', limit: '10kb' }),
  );
  // For any route that received a raw Buffer (only the FB webhook above),
  // parse it into JSON before the route handler runs.
  app.use((req, _res, next) => {
    if (Buffer.isBuffer(req.body)) {
      try { req.body = JSON.parse(req.body.toString()); } catch { req.body = {}; }
    }
    next();
  });
  // Body parsers with size limits to prevent payload attacks
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  // Cookie parser with signed cookies
  app.use(cookieParser(env.COOKIE_SECRET));

  // Sanitize all input
  app.use(inputSanitizer);

  // Request logging
  app.use(requestLogger);

  // ==========================================
  // Health check
  // ==========================================
  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', timestamp: new Date().toISOString(), db: 'connected' });
    } catch {
      res.status(503).json({
        status: 'degraded',
        timestamp: new Date().toISOString(),
        db: 'disconnected',
      });
    }
  });

  // ==========================================
  // API Routes
  // ==========================================
  const prefix = env.API_PREFIX;

  app.use(`${prefix}/auth`, authRoutes);
  app.use(`${prefix}/products`, productRoutes);
  app.use(`${prefix}/customers`, customerRoutes);
  app.use(`${prefix}/conversations`, conversationRoutes);
  app.use(`${prefix}/leads`, leadRoutes);
  app.use(`${prefix}/escalations`, escalationRoutes);
  app.use(`${prefix}/dashboard`, dashboardRoutes);
  app.use(`${prefix}/notifications`, notificationRoutes);
  app.use(`${prefix}/audit-logs`, auditLogRoutes);
  app.use(`${prefix}/admins`, adminsRoutes);
  app.use(`${prefix}/webhooks`, webhookRoutes);

  // ==========================================
  // 404 handler
  // ==========================================
  app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Route not found' });
  });

  // ==========================================
  // Error handler (must be last)
  // ==========================================
  app.use(errorHandler);

  return app;
}
