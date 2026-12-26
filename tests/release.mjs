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
  for (const key of ['SITE_URL', 'CONTACT_EMAIL', 'RELEASE', 'PVUV_ENABLED']) delete process.env[key]
  process.env.CF_PAGES = '1'
  delete process.env.AFFILIATES_ENABLED
  process.env.CF_PAGES_URL = 'https://abcd1234.yardcalckit.pages.dev'
  const deployed = (await config('pages')).default
  const affiliateFlag = cfg => JSON.parse(cfg.vite.define['import.meta.env.YARD_AFFILIATES'])
  assert.equal(affiliateFlag(deployed), '')
  process.env.AFFILIATES_ENABLED = 'true'
  assert.equal(affiliateFlag((await config('partners')).default), 'on')
  assert.equal(deployed.site, 'https://yardcalckit.com')
  assert.equal(JSON.parse(deployed.vite.define['import.meta.env.FEEDBACK']), 'contact@yardcalckit.com')
  assert.equal(JSON.parse(deployed.vite.define['import.meta.env.YARD_PVUV']), 'AkdWNCM7')
  process.env.CF_PAGES_BRANCH = 'feature'
  assert.equal(affiliateFlag((await config('preview-partners')).default), '')
  delete process.env.AFFILIATES_ENABLED
  assert.equal((await config('feature')).default.site, undefined)
  process.env.CF_PAGES_BRANCH = 'main'
  process.env.CF_PAGES_URL = 'https://another.pages.dev'
  assert.equal((await config('fork')).default.site, undefined)
  process.env.RELEASE = 'production'
  process.env.CONTACT_EMAIL = ''
  process.env.SITE_URL = ''
  await assert.rejects(config('missing'), /Production requires/)
  process.env.SITE_URL = 'https://yard.test'
  await assert.rejects(config('missing-mail'), /Production requires/)
  process.env.CONTACT_EMAIL = 'feedback@yard.test'
  process.env.SITE_URL = 'http://yard.test'
  await assert.rejects(config('no-tls'), /Production requires/)
  process.env.SITE_URL = 'https://yard.test'
  process.env.CF_PAGES_BRANCH = 'feature'
  process.env.GA4_ENABLED = 'true'
  process.env.GA4_MEASUREMENT_ID = 'G-TEST123456'
  process.env.PVUV_ENABLED = 'false'
  assert.equal((await config('preview')).default.site, undefined)
  const setting = async (name) =>
    JSON.parse((await config(name)).default.vite.define['import.meta.env.YARD_GA4'])
  assert.equal(await setting('branch'), '')
  process.env.CF_PAGES_BRANCH = 'main'
  process.env.RELEASE = 'preview'
  assert.equal(await setting('no-release'), '')
  process.env.RELEASE = 'production'
  process.env.GA4_MEASUREMENT_ID = 'bad-id'
  assert.equal(await setting('invalid'), '')
  process.env.GA4_MEASUREMENT_ID = 'G-TEST123456'
  const pvuv = async (name) =>
    JSON.parse((await config(name)).default.vite.define['import.meta.env.YARD_PVUV'])
  process.env.PVUV_SITE_ID = 'Site1234'
  assert.equal(await pvuv('disabled-pvuv'), '')
  process.env.PVUV_ENABLED = 'true'
  assert.equal(await setting('no-dual-tracking'), '')
  assert.equal(await pvuv('active-pvuv'), 'Site1234')
  process.env.CF_PAGES_BRANCH = 'feature'
  assert.equal(await pvuv('preview-pvuv'), '')
  process.env.CF_PAGES_BRANCH = 'main'
  delete process.env.PVUV_SITE_ID
  assert.equal(await pvuv('other-domain'), '')
  process.env.PVUV_SITE_ID = 'AkdWNCM7'
  assert.equal(await pvuv('wrong-domain-with-id'), '')
  delete process.env.PVUV_SITE_ID
  process.env.SITE_URL = 'https://yardcalckit.com/'
  assert.equal(await pvuv('registered-domain'), 'AkdWNCM7')
  process.env.RELEASE = 'preview'
  assert.equal(await pvuv('preview-with-domain'), '')
  process.env.RELEASE = 'production'
  process.env.PVUV_ENABLED = 'false'
  assert.equal(await pvuv('switch-off'), '')
  process.env.PVUV_ENABLED = 'true'
  for (const value of ['', 'YOUR_SITE_ID', '<script>']) {
    process.env.PVUV_SITE_ID = value
    assert.equal(await pvuv('invalid-pvuv-' + value.length), '')
    assert.equal(await setting('no-fallback-' + value.length), '')
  }
  delete process.env.GA4_ENABLED
  assert.equal(await setting('disabled'), '')
  Object.assign(process.env, {
    RELEASE: 'production',
    CF_PAGES_BRANCH: 'main',
    SITE_URL: 'https://yard.test',
    CONTACT_EMAIL: 'feedback@yard.test',
  })
  await build({ outDir: output, logLevel: 'error' })
  const map = read('sitemap.xml')
  const key = 'd16dd3f3e62e48ab90bf62f85f3aa51b'
  assert.equal(read(key+'.txt'), key)
  assert.equal(map.match(/<loc>/g)?.length, 8)
  for (const [file,w,h] of [['share.png',1200,630],['apple-touch-icon.png',180,180],['icon-96.png',96,96],['icon-192.png',192,192]]) {
    const data = readFileSync(join(output,file))
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[w,h])
  }
  const ico = readFileSync(join(output,'favicon.ico'))
  assert.deepEqual([ico[6],ico[22],ico[38]],[16,32,48])
  for (const route of [
    '',
    ...materials.map((m) => m.slug + '/'),
    'about/',
    'privacy/',
    'contact/',
    'methodology/',
    'terms/',
  ]) {
    const url = process.env.SITE_URL + '/' + route
    const html = read(route + 'index.html')
    assert.doesNotMatch(html, /data-affiliate|affiliate_click|ui\.awin\.com|partnerstack\.com|sponsored|track\.test/)
    assert.ok(!html.includes('G-TEST123456'))
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), url)
    assert.ok(!html.includes('noindex'))
    assert.ok(map.includes('<loc>' + url + '</loc>'))
    if(route) assert.ok(read('llms.txt').includes('('+url+')'))
    assert.ok(html.includes('property="og:url" content="'+url+'"'))
    assert.ok(html.includes('property="og:image" content="https://yard.test/share.png"'))
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'))
    const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph']
    assert.equal(graph[0]['@type'],route?'BreadcrumbList':'WebSite')
    const m=materials.find(item=>route===item.slug+'/')
    if(m){
      assert.equal(graph[1]['@type'],'WebApplication')
      assert.equal(graph[2]['@type'],'FAQPage')
      assert.deepEqual(graph[2].mainEntity.map(q=>[q.name,q.acceptedAnswer.text]),m.faq)
    }
  }
  assert.match(read('contact/index.html'), /mailto:feedback@yard.test/)
  assert.match(read('robots.txt'), /Sitemap: https:\/\/yard.test\/sitemap.xml/)
  assert.match(read('404.html'), /noindex/)
  console.log('Production SEO and email configuration passed')
} finally {
  rmSync(output, { recursive: true, force: true })
}
