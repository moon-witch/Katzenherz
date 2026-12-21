import { z } from 'zod'
export const monthly = z
  .object({ method: z.enum(['PayPal', 'TWINT']), rappen: z.literal(1500) })
  .strict()
