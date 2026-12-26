import { mailpit } from './supporters/mail'
import { z } from 'zod'
export const database = z.object({ DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) })
export const webConfig = database.extend({
  KH_STAGE: z.enum(['production', 'staging']).optional(),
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
  S3_UPLOAD_ENDPOINT: z.url().optional(),
})
export const workerConfig = webConfig
  .extend({
    KH_STAGE: z.literal('staging').optional(),
    KH_INSTAGRAM_TOKEN: z.string().optional(),
    KH_RENEWAL_LEAD_HOURS: z.coerce
      .number()
      .int()
      .min(1)
      .max(28 * 24)
      .default(72),
  })
  .refine((value) => {
    try {
      mailpit(value)
      return true
    } catch {
      return false
    }
  }, 'Isolated worker mail destination required')
