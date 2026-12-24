import { z } from 'zod'
export const monthly = z
  .object({ method: z.enum(['PayPal', 'TWINT']), rappen: z.literal(1500) })
  .strict()
export function donationAmount(input: string) {
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(input)) return null
  const [whole, fraction = ''] = input.split(/[.,]/)
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return amount > 0 && amount <= 2147483647 ? amount : null
}
