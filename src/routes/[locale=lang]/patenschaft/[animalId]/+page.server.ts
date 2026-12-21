import { offers, pay } from '$lib/server/giving'
export const load = offers
export const actions = { default: pay }
