import assert from 'node:assert/strict'
import { build } from 'astro'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { chromium } from 'playwright-core'

// Serve the compiled site entirely from intercepted requests. No live Google tag or property.
const origin = 'https://yard.test'
const id = 'G-TEST123456'
const out = mkdtempSync(join(tmpdir(), 'yard-ga4-'))
const external = []
const errors = []
let browser
try {
  Object.assign(process.env, {
    RELEASE: 'production',
    CF_PAGES_BRANCH: 'main',
    SITE_URL: origin,
    CONTACT_EMAIL: 'feedback@yard.test',
    GA4_ENABLED: 'true',
    PVUV_ENABLED: 'false',
    GA4_MEASUREMENT_ID: id,
  })
  await build({ outDir: out, logLevel: 'error' })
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
    viewport: { width: 320, height: 800 },
  })
  context.on('weberror', (error) => errors.push(error.error().message))
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === origin || url.origin === 'https://preview.pages.dev') {
      const file = files.get(url.pathname.replace(/\/$/, '/index.html'))
      if (file) return route.fulfill({ path: file })
    }
    external.push(url.href)
    if (url.href === 'https://www.googletagmanager.com/gtag/js?id=' + id)
      return route.fulfill({
        contentType: 'application/javascript',
        body: '/* intentionally inert */',
      })
    return route.abort()
  })
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          if (window.copyBlocked) throw Error('Denied')
        },
      },
    })
  })
  const page = await context.newPage()
  page.setDefaultTimeout(3700)
  const goto = (target) => page.goto(origin + target)
  const type = async (values) => {
    for (const [name, value] of Object.entries(values))
      await page.fill('[name="' + name + '"]', value)
  }
  const queue = () => page.evaluate(() => (window.dataLayer ?? []).map((args) => Array.from(args)))
  const check = async (tool, ...names) =>
    assert.deepEqual(
      (await queue()).filter((x) => x[0] === 'event'),
      names.map((name) => ['event', name, { tool }]),
    )
  const top = '/topsoil-calculator/'
  const mulch = '/mulch-calculator/'
  const optIn = '[data-allow]'
  const optOut = '[data-deny]'
  const valid = { lengthFt: '812.3456', widthFt: '27.007', depthIn: '2' }
  const fit = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto('https://preview.pages.dev' + top)
  assert.ok(await page.locator(optIn).isHidden())
  await type(valid)
  assert.deepEqual(await queue(), [])
  await goto(top + '?private=do-not-send#hidden')
  await type(valid)
  assert.deepEqual(await queue(), [])
  await page.click(optOut)
  await page.click('#copy')
  await page.click('#reset')
  assert.deepEqual(await queue(), [])
  await fit()
  await page.click(optIn)
  await page.click('#load')
  await type({ depthIn: '8' })
  await page.click('#copy')
  await page.click('#reset')
  await page.locator('[value=dimensions]').press('ArrowRight')
  await page.locator('[value=area]').press('ArrowLeft')
  assert.deepEqual(await queue(), [])
  assert.deepEqual(external, [])
  await type({ lengthFt: 'private-not-a-number' })
  await check('topsoil', 'start')
  await type(valid)
  await check('topsoil', 'start', 'complete')
  await page.click('#bag summary')
  await type({ bagFt3: '1.5', bagPrice: '213.73', bagDelivery: '0' })
  await page.click('#bulk summary')
  await type({ bulkPrice: '0', bulkDelivery: '-1' })
  await check('topsoil', 'start', 'complete')
  await type({ bulkDelivery: '0', bagPrice: '0' })
  await check('topsoil', 'start', 'complete', 'compare')
  await page.evaluate(() => (window.copyBlocked = true))
  await page.click('#copy')
  await check('topsoil', 'start', 'complete', 'compare')
  await page.evaluate(() => (window.copyBlocked = false))
  await page.click('#copy')
  await page.click('#copy')
  await page.click('#reset')
  await type(valid)
  await check('topsoil', 'start', 'complete', 'compare', 'copy')
  const messages = await queue()
  assert.deepEqual(
    messages.map((x) => x[0]),
    ['consent', 'consent', 'js', 'config', 'event', 'event', 'event', 'event'],
  )
  for (const [, mode, policy] of messages.slice(0, 2)) {
    assert.deepEqual(policy, {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: mode === 'default' ? 'denied' : 'granted',
    })
  }
  const [, measurement, config] = messages[3]
  assert.equal(measurement, id)
  assert.equal(config.send_page_view, false)
  assert.equal(config.allow_google_signals, false)
  assert.equal(config.allow_ad_personalization_signals, false)
  assert.equal(config.page_location, origin + top)
  assert.equal(config.page_referrer, '')
  const stored = await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))
  assert.doesNotMatch(
    JSON.stringify(messages) + stored,
    /812\.3456|27\.007|213\.73|private|do-not-send|hidden|Whole bags|cu ft/,
  )
  assert.deepEqual(external, ['https://www.googletagmanager.com/gtag/js?id=' + id])
  await page.reload()
  await type(valid)
  assert.deepEqual(await queue(), [])
  console.log('Topsoil: consent, isolation, payload allowlist, copy, reset and reload passed')

  await goto(mulch)
  await page.click('#load')
  await type({ labelDepthIn: '4' })
  await page.click('#copy')
  assert.deepEqual(await queue(), [])
  await page.click('#reset')
  await type(valid)
  await check('mulch', 'start', 'complete')
  await page.click('#bag summary')
  await page.locator('[value=direct]').press('ArrowRight')
  await type({ coverageFt2: '12', labelDepthIn: '2', bagPrice: '0', bagDelivery: '0' })
  await page.click('#bulk summary')
  await type({ bulkPrice: '0', bulkDelivery: '0' })
  assert.match(await page.innerText('#saving'), /Same estimated cost/)
  await check('mulch', 'start', 'complete', 'compare')
  await page.evaluate(() => (document.cookie = 'yck_ga=test; Path=/; Secure'))
  await page.click(optOut)
  assert.equal(await page.evaluate((id) => window['ga-disable-' + id], id), true)
  assert.equal(await page.evaluate(() => document.cookie), '')
  await page.click('#copy')
  await check('mulch', 'start', 'complete', 'compare')
  await page.click(optIn)
  await page.click('#copy')
  await check('mulch', 'start', 'complete', 'compare', 'copy')
  await goto('/privacy/')
  await fit()
  await page.click(optOut)
  await page.goBack()
  assert.equal(await page.getAttribute(optOut, 'aria-pressed'), 'true')
  await type(valid)
  assert.deepEqual(await queue(), [])
  console.log(
    'Mulch: tool isolation, zero-price comparison, withdrawal and privacy settings passed',
  )

  const other = await context.newPage()
  const initial = Date.UTC(2026, 11, 25)
  await other.clock.setFixedTime(initial)
  await other.goto(origin + top)
  assert.equal(await other.getAttribute(optIn, 'aria-pressed'), 'false')
  await other.click(optIn)
  await other.fill('[name="lengthFt"]', '4')
  assert.equal(
    await other.evaluate(() => window.dataLayer.filter((x) => x[0] === 'event').length),
    1,
  )
  await other.clock.setFixedTime(initial + 1799999)
  await other.fill('[name="widthFt"]', '5')
  assert.equal(
    await other.evaluate(() => window.dataLayer.filter((x) => x[0] === 'event').length),
    1,
  )
  await other.clock.setFixedTime(initial + 3599999)
  await other.fill('[name="depthIn"]', '2')
  assert.deepEqual(
    await other.evaluate(() => window.dataLayer.filter((x) => x[0] === 'event').map((x) => x[1])),
    ['start', 'start', 'complete'],
  )
  await other.close()
  const blockedTag = await context.newPage()
  await blockedTag.route('https://www.googletagmanager.com/**', (route) => route.abort())
  await blockedTag.goto(origin + top)
  await blockedTag.click(optIn)
  for (const [key, value] of Object.entries(valid))
    await blockedTag.fill('[name="' + key + '"]', value)
  assert.ok(await blockedTag.locator('.list').isVisible())
  await blockedTag.click('#copy')
  assert.equal(await blockedTag.innerText('#feedback'), 'Copied')
  await blockedTag.close()
  const before = external.length
  await page.click(optIn)
  await goto('/?selftest=1')
  await goto(mulch)
  await type(valid)
  assert.ok(await page.locator(optIn).isHidden())
  assert.deepEqual(await queue(), [])
  for (const setting of ['globalPrivacyControl', 'doNotTrack', 'storage']) {
    const p = await context.newPage()
    await p.addInitScript((key) => {
      if (key === 'storage')
        Object.defineProperty(window, 'sessionStorage', {
          get() {
            throw Error('Blocked')
          },
        })
      else Object.defineProperty(navigator, key, { value: key === 'doNotTrack' ? '1' : true })
    }, setting)
    await p.goto(origin + top)
    assert.ok(await p.locator(optIn).isHidden())
    await p.click('#load')
    assert.match(await p.innerText('#items'), /Bags save/)
    await p.close()
  }
  assert.equal(external.length, before)
  assert.deepEqual(errors, [])
  console.log(
    'Tab separation, self-test, privacy signals and blocked storage passed. No requests left the test harness.',
  )
} finally {
  await browser?.close()
  rmSync(out, { recursive: true, force: true })
}
