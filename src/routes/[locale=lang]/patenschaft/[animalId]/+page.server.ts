import { offers, pay } from '$lib/server/payments/giving'
export const load = offers
export const actions = { default: pay }
