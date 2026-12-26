import { cataloguePage } from '$lib/server/cataloguePage'
import { toggle } from '$lib/server/catalogue'
export const load = cataloguePage
export const actions = { default: toggle }
