import { z } from 'zod'
import { locales } from '../../i18n'
import { donationAmount } from '../payments/quote'
export const day = z.iso.date().refine((d) => d >= '1900-01-01')
export const amount = z.string().transform(donationAmount).pipe(z.number().positive())
export const contact = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  phone: z.string().trim().max(45),
  address: z.string().trim().max(500),
  language: z.enum(locales),
  terms: z
    .array(
      z.object({
        animal: z.uuid(),
        starts: day,
        ends: z
          .literal('')
          .transform(() => null)
          .or(day),
        amount,
      }),
    )
    .max(100),
  history: z.array(z.object({ date: day, amount, purpose: z.string().trim().max(150) })).max(1000),
})
