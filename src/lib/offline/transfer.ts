export const partSize = 5 * 1024 * 1024
export type Part = { number: number; etag: string }
export type Ticket = { done: Part[]; urls: { number: number; url: string }[] }
export type Reply =
  { tickets: Ticket[] } | { draft: string; status: 'ready' | 'processing' | 'rejected' }
