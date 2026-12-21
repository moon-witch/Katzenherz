import { z } from 'zod'
export const workerConfig = z.object({ DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) })
export const webConfig = workerConfig.extend({
  ORIGIN: z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value),
  BETTER_AUTH_SECRET: z.string().min(32),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive().max(65535),
  S3_ENDPOINT: z.url(),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(32),
})
