import { mailpit, contactMail } from './supporters/mail'
import { z } from 'zod'
export const database = z.object({ DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) })
const service = database.extend({
  KH_STAGE: z.enum(['production', 'staging']).optional(),
  ORIGIN: z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value),
  BETTER_AUTH_SECRET: z.string().min(32),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().max(65535).optional(),
  KH_MAIL_HOST: z.string().optional(),
  KH_MAIL_USER: z.string().optional(),
  KH_MAIL_FROM: z.string().optional(),
  KH_MAIL_PASSWORD: z.string().optional(),
  KH_CONTACT_INBOX: z.string().optional(),
  KH_PAUSED_CHECKOUTS: z.string().optional(),
  KH_MAIL_APPROVED: z.string().optional(),
  S3_STAGED_KEY: z.string().min(1),
  S3_STAGED_SECRET: z.string().min(32),
  S3_PRIVATE_KEY: z.string().min(1),
  S3_PRIVATE_SECRET: z.string().min(32),
  S3_PUBLIC_KEY: z.string().min(1),
  S3_PUBLIC_SECRET: z.string().min(32),
  S3_ENDPOINT: z.url(),
  S3_UPLOAD_ENDPOINT: z.url().optional(),
})
function configured(value: z.infer<typeof service>) {
  try {
    if (value.KH_MAIL_APPROVED === 'rehearsal') {
      return (
        value.KH_STAGE === 'production' &&
        value.KH_PAUSED_CHECKOUTS === 'all' &&
        ['https://katzenherz.ch', 'https://www.katzenherz.ch'].includes(value.ORIGIN) &&
        ![
          value.SMTP_HOST,
          value.SMTP_PORT,
          value.KH_MAIL_HOST,
          value.KH_MAIL_USER,
          value.KH_MAIL_PASSWORD,
          value.KH_CONTACT_INBOX,
          value.KH_MAIL_FROM,
        ].some(Boolean)
      )
    }
    if (value.KH_STAGE === 'production') {
      const { SMTP_PORT, ...env } = value
      contactMail({ ...env, SMTP_PORT: SMTP_PORT?.toString() })
    } else mailpit(value)
    return true
  } catch {
    return false
  }
}
export const webConfig = service.refine(configured, 'Invalid mail destination')
export const workerConfig = service
  .extend({
    KH_INSTAGRAM_TOKEN: z.string().optional(),
    KH_RENEWAL_LEAD_HOURS: z.coerce
      .number()
      .int()
      .min(1)
      .max(28 * 24)
      .default(72),
  })
  .refine(configured, 'Invalid mail destination')
