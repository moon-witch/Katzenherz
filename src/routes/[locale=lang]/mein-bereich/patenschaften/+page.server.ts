import { updateSponsorship } from '$lib/server/payments/sponsorship'
export const actions = { update: updateSponsorship }
export { account as load } from '$lib/server/payments/giving'
