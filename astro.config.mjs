import { defineConfig } from 'astro/config'
const { CF_PAGES_BRANCH, CF_PAGES_URL, CF_PAGES } = process.env
const productionPages =
  CF_PAGES === '1' &&
  CF_PAGES_BRANCH === 'main' &&
  /^https:\/\/(?:[a-z0-9-]+\.)?yardcalckit\.pages\.dev\/?$/i.test(CF_PAGES_URL || '')
const {
  SITE_URL = productionPages ? 'https://yardcalckit.com' : undefined,
  CONTACT_EMAIL = productionPages ? 'contact@yardcalckit.com' : undefined,
  RELEASE = productionPages ? 'production' : undefined,
  PVUV_ENABLED = productionPages ? 'true' : 'false',
} = process.env
const live = RELEASE === 'production' && (!CF_PAGES_BRANCH || CF_PAGES_BRANCH === 'main')
const usePVUV = PVUV_ENABLED === 'true'
// Public embed ID, restricted to the registered production origin.
const registeredSiteId = 'AkdWNCM7'
const onRegisteredHost = /^https:\/\/yardcalckit\.com\/?$/i.test(SITE_URL || '')
const pvuvId = process.env.PVUV_SITE_ID?.trim() ?? (onRegisteredHost ? registeredSiteId : '')
const pvuv =
  live &&
  usePVUV &&
  (pvuvId !== registeredSiteId || onRegisteredHost) &&
  /^[a-zA-Z0-9_-]{4,64}$/.test(pvuvId) &&
  pvuvId !== 'YOUR_SITE_ID'
    ? pvuvId
    : ''
const ga4 =
  live &&
  !usePVUV &&
  process.env.GA4_ENABLED === 'true' &&
  /^G-[A-Z0-9]{10}$/.test(process.env.GA4_MEASUREMENT_ID || '')
    ? process.env.GA4_MEASUREMENT_ID
    : ''
if (
  live &&
  (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/?$/i.test(SITE_URL || '') ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(CONTACT_EMAIL || ''))
) {
  throw new Error('Production requires an HTTPS SITE_URL and CONTACT_EMAIL.')
}
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  site: live ? SITE_URL : undefined,
  devToolbar: { enabled: false },
  vite: {
    define: {
      'import.meta.env.YARD_AFFILIATES': JSON.stringify(live && process.env.AFFILIATES_ENABLED === 'true' ? 'on' : ''),
      'import.meta.env.FEEDBACK': JSON.stringify(live ? CONTACT_EMAIL : ''),
      'import.meta.env.YARD_GA4': JSON.stringify(ga4),
      'import.meta.env.YARD_PVUV': JSON.stringify(pvuv),
    },
  },
})
