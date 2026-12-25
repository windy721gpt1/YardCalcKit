import { build } from 'astro'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { materials } from '../src/materials.ts'

// Reserved test values are confined to this process and a disposable build.
const output = mkdtempSync(join(tmpdir(), 'yardcalc-test-'))
const read = (path) => readFileSync(join(output, path), 'utf8')
try {
  Object.assign(process.env, {
    RELEASE: 'production',
    CF_PAGES_BRANCH: 'main',
    SITE_URL: '',
    CONTACT_EMAIL: '',
  })
  const config = (name) => import('../astro.config.mjs?case=' + name)
  await assert.rejects(config('missing'), /Production requires/)
  process.env.SITE_URL = 'https://yard.test'
  await assert.rejects(config('missing-mail'), /Production requires/)
  process.env.CONTACT_EMAIL = 'feedback@yard.test'
  process.env.SITE_URL = 'http://yard.test'
  await assert.rejects(config('no-tls'), /Production requires/)
  process.env.SITE_URL = 'https://yard.test'
  process.env.CF_PAGES_BRANCH = 'feature'
  assert.equal((await config('preview')).default.site, undefined)
  Object.assign(process.env, {
    RELEASE: 'production',
    CF_PAGES_BRANCH: 'main',
    SITE_URL: 'https://yard.test',
    CONTACT_EMAIL: 'feedback@yard.test',
  })
  await build({ outDir: output, logLevel: 'error' })
  const map = read('sitemap.xml')
  assert.equal(map.match(/<loc>/g)?.length, 7)
  for (const route of [
    '',
    ...materials.map((m) => m.slug + '/'),
    'about/',
    'privacy/',
    'contact/',
    'methodology/',
  ]) {
    const url = process.env.SITE_URL + '/' + route
    const html = read(route + 'index.html')
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), url)
    assert.ok(!html.includes('noindex'))
    assert.ok(map.includes('<loc>' + url + '</loc>'))
  }
  assert.match(read('contact/index.html'), /mailto:feedback@yard.test/)
  assert.match(read('robots.txt'), /Sitemap: https:\/\/yard.test\/sitemap.xml/)
  assert.match(read('404.html'), /noindex/)
  console.log('Production SEO and email configuration passed')
} finally {
  rmSync(output, { recursive: true, force: true })
}
