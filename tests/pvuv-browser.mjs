import assert from 'node:assert/strict'
import { build } from 'astro'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { chromium } from 'playwright-core'

// All HTTP requests are intercepted, including requests for the registered domain.
const origin = 'https://yardcalckit.com'
const id = 'AkdWNCM7'
const affiliateTest = process.argv.includes('--affiliates')
const referral = 'https://track.test/click?campaign=demo&ref=example'
// Inject an isolated seller policy into this disposable build only.
const sellerFixture = {
  name: 'seller-fixture',
  enforce: 'pre',
  transform(code, file) {
    if (file.endsWith('/affiliates/catalog.ts')) return code + ";networks.demo = { name: 'Demo', dashboard: 'https://admin.test/', status: 'approved' }\nprograms.demo = { network: 'demo', name: 'Demo', status: 'approved', topics: ['reselling'], description: 'Example tool.' }"
    if (!file.endsWith('/affiliate-site.ts')) return
    const site = {
      enabled: true,
      topics: ['reselling'],
      placements: { '/topsoil-calculator/': ['demo'] },
      links: { demo: { url: referral, host: 'track.test' } },
    }
    return code + '\nObject.assign(policy,' + JSON.stringify(site) + ')'
  },
}
const out = mkdtempSync(join(tmpdir(), 'yard-pvuv-'))
const mock = `
  window.events=[]
  window.pvuv=(...args)=>window.events.push(args)
  localStorage.setItem('_pv_id','mock')
  document.cookie='_pv_sid=mock; Path=/; Secure'
`
let browser
try {
  delete process.env.PVUV_SITE_ID
  Object.assign(process.env, {
    RELEASE: 'production',
    CF_PAGES_BRANCH: 'main',
    SITE_URL: origin,
    CONTACT_EMAIL: 'test@yard.test',
    PVUV_ENABLED: 'true',
    AFFILIATES_ENABLED: 'true',
    GA4_ENABLED: 'true',
    GA4_MEASUREMENT_ID: 'G-TEST123456',
  })
  await build({ outDir: out, logLevel: 'error', vite: { plugins: affiliateTest ? [sellerFixture] : [] } })
  const files = new Map(
    readdirSync(out, { recursive: true }).map((name) => [
      '/' + name.split(sep).join('/'),
      join(out, name),
    ]),
  )
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  browser = await chromium.launch({
    channel: 'chrome',
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  })
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width: 320, height: 760 },
  })
  const scripts = [],
    unexpected = [],
    errors = []
  const referrals = []
  let resolveScript
  const gate = new Promise((r) => (resolveScript = r))
  context.on('weberror', (e) => errors.push(e.error().message))
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (affiliateTest && url.href === referral) {
      referrals.push(route.request().headers().referer)
      return route.fulfill({ contentType: 'text/html', body: '<title>Test destination</title>' })
    }
    if ([origin, 'https://preview.pages.dev'].includes(url.origin)) {
      const file = files.get(url.pathname.replace(/\/$/, '/index.html'))
      if (file) return route.fulfill({ path: file })
    }
    if (url.href === 'https://www.pvuv.ai/f.js') {
      scripts.push(route.request().headers().referer)
      await gate
      return route.fulfill({ contentType: 'application/javascript', body: mock })
    }
    unexpected.push(url.href)
    return route.abort()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(4000)
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          if (window.fail) throw Error()
        },
      },
    }),
  )
  const go = (path) => page.goto(origin + path)
  const fill = async (data) => {
    for (const [name, value] of Object.entries(data))
      await page.fill('input[name="' + name + '"]', value)
  }
  const tracker = async () => {
    await page.waitForFunction(() => document.querySelector('iframe')?.contentWindow?.pvuv)
    return page.evaluate(() => {
      const win = document.querySelector('iframe').contentWindow
      return {
        url: win.location.href,
        source: win.document.referrer,
        fields: win.document.forms.length,
        options: { ...win.document.querySelector('script').dataset },
        events: win.events,
      }
    })
  }
  const check = async (tool, ...events) =>
    assert.deepEqual(
      (await tracker()).events,
      events.map((e) => ['event', e, { tool }]),
    )
  const top = '/topsoil-calculator/',
    mulch = '/mulch-calculator/'
  const allow = '[data-allow]',
    deny = '[data-deny]'
  await page.goto('https://preview.pages.dev' + top)
  assert.ok(await page.locator(allow).isHidden())
  await go(top + '?private=CLIENT-42#secret')
  await page.evaluate(() => sessionStorage.setItem('yck:analytics', 'yes'))
  await page.reload()
  assert.match(await page.innerText('#analytics-choice'), /PVUV.ai/)
  await page.click(deny)
  const card = page.locator('a[data-affiliate]')
  assert.equal(await card.count(), affiliateTest ? 1 : 0)
  const visit = async () => {
    const popup = page.waitForEvent('popup')
    await card.click()
    const destination = await popup
    await destination.waitForLoadState()
    assert.equal(destination.url(), referral)
    assert.equal(await destination.evaluate(() => window.opener), null)
    await destination.close()
  }
  if (affiliateTest) {
    assert.match(await page.innerText('aside'), /may earn a commission/)
    assert.match(await page.innerText('#analytics-choice'), /affiliate links/)
    assert.equal(await card.getAttribute('rel'), 'sponsored nofollow noopener noreferrer')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.deepEqual(referrals, [])
    await visit()
  }
  await page.click('#load')
  await page.click('#reset')
  assert.deepEqual(scripts, [])
  await page.click(allow)
  await fill({ lengthFt: '12.1234', widthFt: '8', depthIn: '6' })
  resolveScript()
  const first = await tracker()
  assert.deepEqual(first.options, {
    api: 'https://in.pvuv.ai',
    site: id,
    spa: 'false',
    sensors: 'off',
    downloads: 'off',
    exitIntent: 'off',
    adguard: 'off',
  })
  assert.equal(first.url, origin + top)
  assert.equal(first.source, '')
  assert.equal(first.fields, 0)
  await check('topsoil', 'start', 'complete')
  await page.click('#bag summary')
  await fill({ bagFt3: '1', bagPrice: '4', bagDelivery: '0' })
  await page.click('#bulk summary')
  await fill({ bulkPrice: '19.99' })
  await check('topsoil', 'start', 'complete')
  await fill({ bulkDelivery: '0' })
  await page.evaluate(() => (window.fail = true))
  await page.click('#copy')
  await check('topsoil', 'start', 'complete', 'compare')
  await page.evaluate(() => (window.fail = false))
  await page.click('#copy')
  await page.click('#copy')
  await check('topsoil', 'start', 'complete', 'compare', 'copy')
  if (affiliateTest) {
    await card.evaluate(link => link.dispatchEvent(new Event('click')))
    await check('topsoil', 'start', 'complete', 'compare', 'copy')
    await visit()
    await check('topsoil', 'start', 'complete', 'compare', 'copy', 'affiliate_click')
  }
  await page.click(deny)
  if (affiliateTest) {
    await visit()
    assert.deepEqual(referrals, [undefined, undefined, undefined])
  }
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(await page.inputValue('[name=lengthFt]'), '12.1234')
  assert.equal(await page.evaluate(() => localStorage.getItem('_pv_id')), null)
  assert.equal(await page.evaluate(() => document.cookie), '')
  await page.click(allow)
  await fill({ lengthFt: '20' })
  await check('topsoil')
  await go(mulch)
  assert.equal(await card.count(), 0)
  await page.click('#load')
  await fill({ depthIn: '4' })
  await page.click('#copy')
  await check('mulch')
  await page.click('#reset')
  await fill({ lengthFt: '20', widthFt: '10', depthIn: '3' })
  await page.click('#copy')
  await check('mulch', 'start', 'complete', 'copy')
  for (const path of ['/', '/methodology/', '/about/', '/contact/', '/terms/', '/privacy/']) {
    await go(path)
    assert.equal(await page.locator('head meta[name="msvalidate.01"]').count(), path === '/' ? 1 : 0)
    assert.equal((await tracker()).url, origin + path)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.match(await page.innerText('article'), /PVUV.ai privacy policy/)
  assert.equal((await page.innerText('article')).includes('Affiliate links'), affiliateTest)
  assert.doesNotMatch(await page.innerText('article'), /Google Analytics/)
  assert.equal(scripts.length, 9)
  assert.ok(scripts.every((x) => !x))
  await go('/?selftest=1')
  await go(top)
  if (affiliateTest) await visit()
  await page.click('#load')
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(scripts.length, 9)
  assert.deepEqual(unexpected, [])
  assert.deepEqual(errors, [])
  if (affiliateTest) console.log('Affiliate card passed: navigation, disclosure, consent, withdrawal, payload and self-test.')
  console.log(
    'PVUV passed: eight pages, provider isolation, consent, delayed load, four events, samples, self-test, withdrawal. All external requests intercepted.',
  )
} finally {
  await browser?.close()
  rmSync(out, { recursive: true, force: true })
}
