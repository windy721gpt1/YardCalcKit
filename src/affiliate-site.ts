import { selectOffer, type SitePolicy } from './affiliates/select'
import { materials } from './materials'

// Only explicitly placed, relevant offers can be published. No garden partners yet.
const policy: SitePolicy = {
  origin: 'https://yardcalckit.com',
  enabled: false,
  topics: ['gardening'],
  placements: {},
  links: {},
}

export const offerFor = (origin: string | undefined, path: string) =>
  import.meta.env.YARD_AFFILIATES === 'on' ? selectOffer(policy, origin, path) : undefined
export const hasOffers = (origin: string | undefined) =>
  materials.some(m => !!offerFor(origin, '/' + m.slug + '/'))
