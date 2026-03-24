import * as Sentry from '@sentry/node';
import { env } from './config/env';
import { createApp } from './app';
import { logger } from './core/logger';
import { prisma } from './database/prisma/client';

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: env.NODE_ENV === 'production' ? 0.1 : 1.0,
  });
  logger.info('Sentry error monitoring initialized');
}

async function main() {
  // Validate database connection
  try {
    logger.info('🔌 Connecting to database...');
    await prisma.$connect();
    logger.info('✅ Database connected successfully');
  } catch (error) {
    logger.error('❌ Database connection failed:', error);
    process.exit(1);
  }

  const app = createApp();

  app.listen(env.PORT, () => {
    logger.info(`🚀 API Server running on port ${env.PORT}`);
    logger.info(`📍 Environment: ${env.NODE_ENV}`);
    logger.info(`🤖 AI Provider: ${env.AI_PROVIDER}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
