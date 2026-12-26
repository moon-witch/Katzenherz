import { z } from 'zod'
import { donationAmount, minimum, maxRappen } from '../../contribution'
export { donationAmount }

export function selectedMonthly(q: URLSearchParams) {
  const amount = donationAmount(q.get('monthly') ?? '')
  return amount && amount >= minimum ? amount : null
}
export const monthly = z
  .object({
    method: z.enum(['PayPal', 'TWINT']),
    rappen: z.number().int().min(minimum).max(maxRappen),
  })
  .strict()
