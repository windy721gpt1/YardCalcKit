import { defineConfig } from 'astro/config'
const { SITE_URL, CONTACT_EMAIL, RELEASE, CF_PAGES_BRANCH } = process.env
const live = RELEASE === 'production' && (!CF_PAGES_BRANCH || CF_PAGES_BRANCH === 'main')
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
  vite: { define: { 'import.meta.env.FEEDBACK': JSON.stringify(live ? CONTACT_EMAIL : '') } },
})
