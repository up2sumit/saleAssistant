import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  API_PREFIX: z.string().default('/api'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  COOKIE_SECRET: z.string().min(16, 'COOKIE_SECRET must be at least 16 characters'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  ADMIN_EMAIL: z.string().email().default('admin@salesagent.demo'),
  ADMIN_PASSWORD: z.string().min(8, 'ADMIN_PASSWORD must be at least 8 characters'),
  ADMIN_NAME: z.string().default('Demo Admin'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(100),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().default(10),
  FB_PAGE_ACCESS_TOKEN: z.string().optional(),
  FB_VERIFY_TOKEN: z.string().optional(),
  FB_APP_SECRET: z.string().optional(),
  AI_PROVIDER: z.enum(['mock', 'openai']).default('mock'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4-turbo'),
  SENTRY_DSN: z.string().url().optional(),
});

function validateEnv() {
  // Use process.stdout/stderr directly — logger is not initialized yet at this point
  process.stdout.write('[env] Validating environment variables...\n');
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    process.stderr.write('[env] ❌ Invalid environment variables:\n');
    process.stderr.write(JSON.stringify(result.error.flatten().fieldErrors, null, 2) + '\n');
    process.exit(1);
  }
  process.stdout.write('[env] ✅ Environment validation successful\n');
  return result.data;
}

export const env = validateEnv();
export type Env = z.infer<typeof envSchema>;
