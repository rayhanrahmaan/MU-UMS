import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

// npm workspace scripts run inside server/. The second path covers a run from the repo root.
for (const file of [resolve('.env'), resolve('server/.env')]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

const optionalText = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z
    .string({ error: 'is missing. Add your MongoDB connection string' })
    .regex(/^mongodb(\+srv)?:\/\/.+/, 'must start with mongodb:// or mongodb+srv://'),
  JWT_ACCESS_SECRET: z
    .string({ error: 'is missing. Use a random value of 32 or more characters' })
    .min(32, 'must have at least 32 characters'),
  TRANSCRIPT_SECRET: z
    .string({ error: 'is missing. Use a random value of 32 or more characters' })
    .min(32, 'must have at least 32 characters'),
  ACCESS_TOKEN_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),
  // The address that phones open from the attendance QR code. Only the origin is used.
  PUBLIC_APP_URL: z
    .url({ protocol: /^https?$/, error: 'must be a full address, such as https://example.com' })
    .default('http://localhost:5173')
    .transform((value) => new URL(value).origin),
  // Number of proxies in front of the app. Keep 0 when the app is reached directly.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  CLIENT_DIST: z.string().default('../client/dist'),
  // The passwords of the five demo logins. Only the seed scripts need them, and they check them.
  DEMO_ADMIN_PASSWORD: optionalText,
  DEMO_REGISTRAR_PASSWORD: optionalText,
  DEMO_TEACHER_PASSWORD: optionalText,
  DEMO_STUDENT_PASSWORD: optionalText,
  // Demo accounts and the seed stay off in production until this is true.
  ALLOW_DEMO_ACCOUNTS: z
    .enum(['true', 'false', ''], 'must be true or false')
    .default('false')
    .transform((value) => value === 'true'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const envRules = envSchema
  .refine((value) => value.JWT_ACCESS_SECRET !== value.TRANSCRIPT_SECRET, {
    path: ['TRANSCRIPT_SECRET'],
    message: 'must differ from JWT_ACCESS_SECRET',
  })
  .refine((value) => value.NODE_ENV !== 'production' || value.PUBLIC_APP_URL.startsWith('https://'), {
    path: ['PUBLIC_APP_URL'],
    message: 'must be the https address of the app in production. The QR codes and the camera need it',
  });

const parsed = envRules.safeParse(process.env);
if (!parsed.success) {
  console.error('The server cannot start. Fix these settings in server/.env:');
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join('.')} ${issue.message}`);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
