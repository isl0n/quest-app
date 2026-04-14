import 'dotenv/config';
import { z } from 'zod';

const nonEmpty = z.string().min(1);

export const envSchema = z.object({
  // Runtime
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  // DB
  DATABASE_URL: nonEmpty,
  DATABASE_URL_DOCKER: nonEmpty.optional(),

  // Docker postgres (не обязательны для runtime api, но ок держать)
  POSTGRES_DB: nonEmpty.optional(),
  POSTGRES_USER: nonEmpty.optional(),
  POSTGRES_PASSWORD: nonEmpty.optional(),
  POSTGRES_PORT: z.coerce.number().int().positive().optional(),

  // Prisma Studio
  PRISMA_STUDIO_PORT: z.coerce.number().int().positive().optional(),

  // API
  API_PORT: z.coerce.number().int().positive().default(3000),
  API_PREFIX: nonEmpty.default('api'),

  // JWT
  JWT_SECRET: nonEmpty,
  JWT_ISSUER: nonEmpty.default('quest-app.dev'),
  JWT_ALGORITHM: z.enum(['HS256', 'HS384', 'HS512']).default('HS256'),
  JWT_EXPIRESIN: nonEmpty.default('5D'),

  // AUTH RATE LIMIT
  AUTH_RATE_LIMIT_TTL: z.coerce.number().default(60_000),
  AUTH_RATE_LIMIT_GLOBAL: z.coerce.number().int().positive().default(200),
  AUTH_RATE_LIMIT_LOGIN: z.coerce.number().int().positive().default(10),

  // OUT_LIMIT
  OUT_LIMIT: z.coerce.number().int().positive().max(200).default(100),
  OUT_MY_TOTAL_RESULTS_LIMIT: z.coerce.number().int().positive().max(30).default(20),
});

export type Env = z.infer<typeof envSchema>;

export const env = (() => {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(
      'Invalid environment variables:',
      z.treeifyError(parsed.error),
    );
    throw new Error('Invalid environment variables');
  }
  return parsed.data;
})();
