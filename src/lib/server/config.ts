import { z } from 'zod'
export const workerConfig = z.object({ DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) })
export const webConfig = workerConfig.extend({
  ORIGIN: z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value),
  BETTER_AUTH_SECRET: z.string().min(32),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive().max(65535),
  S3_STAGED_KEY: z.string().min(1),
  S3_STAGED_SECRET: z.string().min(32),
  S3_PRIVATE_KEY: z.string().min(1),
  S3_PRIVATE_SECRET: z.string().min(32),
  S3_PUBLIC_KEY: z.string().min(1),
  S3_PUBLIC_SECRET: z.string().min(32),
  S3_ENDPOINT: z.url(),
})
