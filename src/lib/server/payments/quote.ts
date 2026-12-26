import { z } from 'zod'
import { minimum, maxRappen } from '../../contribution'
export { donationAmount } from '../../contribution'
export const monthly = z
  .object({
    method: z.enum(['PayPal', 'TWINT']),
    rappen: z.number().int().min(minimum).max(maxRappen),
  })
  .strict()
