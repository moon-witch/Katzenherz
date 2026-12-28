import { z } from 'zod'
import { alternatives } from '../profile'

const copy = z.object({
  title: z.string().trim().min(1).max(160),
  story: z.string().trim().max(8000).optional(),
  purpose: z.string().trim().min(1).max(4000),
  alt: z.string().trim().max(300),
})
export const campaignCopy = copy.extend({
  featured: z.boolean().optional(),
  source: z.string().trim().max(200).default(''),
  translations: z.partialRecord(z.enum(alternatives), copy),
})
export type CampaignCopy = z.infer<typeof campaignCopy>
