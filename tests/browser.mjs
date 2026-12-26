import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { preview } from 'astro'
import { chromium } from 'playwright-core'
import { verifyCalculator } from './flows.mjs'
const server = await preview({ server: { host: '127.0.0.1', port: 4371 } })
const origin = 'http://127.0.0.1:' + server.port
const routes = {
  '/': 'Yard Material Calculators',
  '/about/': 'About YardCalcKit',
  '/contact/': 'Contact',
  '/privacy/': 'Privacy',
  '/terms/': 'Terms of Use',
  '/methodology/': 'Calculation methodology',
  '/topsoil-calculator/': 'Topsoil Calculator',
  '/mulch-calculator/': 'Mulch Calculator',
}
let browser
try {
  for (const file of readdirSync('dist/_astro').filter((file) => file.endsWith('.js'))) {
    assert.doesNotMatch(
      readFileSync('dist/_astro/' + file, 'utf8'),
      /googletagmanager\.com|google-analytics\.com|pvuv\.ai|AkdWNCM7|yck:events:/,
    )
  }
  const systemChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  browser = await chromium.launch({
    channel: 'chrome',
    executablePath:
      process.env.CHROME_PATH || (existsSync(systemChrome) ? systemChrome : undefined),
    headless: true,
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(3500)
  const errors = []
  const requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (q) => requests.push(q.url()))
  const fit = async () =>
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      page.url() + ' overflows',
    )
  const input = (name) => page.locator('input[name="' + name + '"]')
  const items = () => page.locator('#items').innerText()
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          if (window.fail) throw Error()
          window.copied = text
        },
      },
    }),
  )
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 })
    for (const route of Object.keys(routes)) {
      const response = await page.goto(origin + route)
      assert.equal(response.status(), 200)
      assert.equal(await page.locator('h1').count(), 1)
      assert.equal(await page.innerText('h1'), routes[route])
      assert.match(await page.getAttribute('meta[name=robots]', 'content'), /noindex/)
      assert.equal(await page.locator('link[rel=canonical]').count(), 0)
      assert.equal(await page.locator('#analytics-choice').count(), 0)
      if (route === '/privacy/')
        assert.match(await page.innerText('article'), /Analytics are off on this build/)
      await fit()
      if (route === '/') {
        const cards = await page.locator('.material').evaluateAll(nodes =>
          nodes.map(node => node.getBoundingClientRect().bottom))
        assert.equal(cards.length, 2)
        assert.ok(cards.every(y => y <= page.viewportSize().height), width + ': ' + cards)
        console.log('Card bottom edges', width, cards)
      }
      if (process.env.SHOTS && width === 1280 && route === '/')
        await page.screenshot({ path: 'dist/home.png' })
      if (!route.includes('calculator')) continue
      const mulch = route.includes('mulch')
      assert.ok(await page.locator('#hint').isVisible())
      assert.equal(await page.locator('form [aria-live=polite]').count(), 2)
      assert.equal(await page.locator('[aria-invalid=true]').count(), 0)
      requests.length = 0
      if (width === 390) await verifyCalculator(page, mulch ? 'Mulch' : 'Topsoil', fit)
      assert.ok(await page.locator('.list').isHidden())
      await page.click('#load')
      await fit()
      if (process.env.SHOTS && !mulch) await page.screenshot({ path: 'dist/calc' + width + '.png' })
      assert.match(await items(), mulch ? /13/ : /Bags save \$8.00/)
      if (mulch) {
        await input('labelDepthIn').fill('')
        await input('labelDepthIn').blur()
        assert.match(await items(), /25.00 cu ft/)
        assert.match(await page.innerText('#labelDepthInError'), /depth printed/)
        await page.locator('[value=label]').press('ArrowLeft')
        await input('bagFt3').fill('2.5')
        assert.match(await items(), /Whole bags\s*10/)
      } else {
        await input('bulkDelivery').fill('')
        assert.ok(await page.locator('#saving').isHidden())
        assert.doesNotMatch(await items(), /save|137.50/)
        await input('bulkDelivery').fill('0')
        assert.match(await items(), /Bulk saves \$17.00/)
      }
      await page.click('#copy')
      assert.equal(await page.innerText('#feedback'), 'Copied')
      assert.match(await page.evaluate(() => window.copied), /Material:/)
      await page.evaluate(() => (window.fail = true))
      await page.click('#copy')
      assert.ok(await page.locator('textarea').isVisible())
      await fit()
      await input('depthIn').fill('-1')
      await input('depthIn').press('Tab')
      assert.ok(await page.locator('.list').isHidden())
      assert.equal(await input('depthIn').getAttribute('aria-invalid'), 'true')
      page.once('dialog', (d) => d.dismiss())
      await page.click('#load')
      assert.equal(await input('depthIn').inputValue(), '-1')
      await page.click('#reset')
      assert.equal(await input('extraPct').inputValue(), '0')
      assert.equal(await page.locator('[aria-invalid=true]').count(), 0)
      assert.ok(await page.locator('#sample').isHidden())
      await page.locator('[value=dimensions]').press('ArrowRight')
      await input('areaFt2').fill('27.0001')
      await input('depthIn').fill('12')
      await page.click('#bulk summary')
      await input('stepYd3').fill('.5')
      assert.match(await items(), /1.5 cu yd/)
      await input('areaFt2').fill('12345678901234567890.1234')
      await input('depthIn').fill('12345.1234')
      assert.equal(await page.textContent('#depth'), '12345.1234 in')
      assert.doesNotMatch(await items(), /NaN|Infinity/)
      assert.deepEqual(
        await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]),
        [0, 0, ''],
      )
      await fit()
      assert.deepEqual(requests, [])
      await page.reload()
      assert.ok(await page.locator('.list').isHidden())
    }
    console.log(width, 'px passed')
  }
  assert.deepEqual(errors, [])
  assert.ok(requests.every((url) => url.startsWith(origin + '/')))
  const plain = await browser.newPage({ javaScriptEnabled: false })
  const titles = new Set(),
    descriptions = new Set()
  for (const route of Object.keys(routes)) {
    await plain.goto(origin + route)
    const title = await plain.title()
    const description = await plain.getAttribute('meta[name=description]', 'content')
    assert.ok(title && description && !titles.has(title) && !descriptions.has(description))
    titles.add(title)
    descriptions.add(description)
    assert.equal(await plain.getAttribute('html', 'lang'), 'en-US')
    const links = await plain
      .locator('a[href]')
      .evaluateAll((nodes) => nodes.map((a) => a.getAttribute('href')))
    for (const link of links)
      assert.ok(
        link in routes ||
          link.startsWith('https://www.nist.gov/') ||
          link === 'https://policies.google.com/technologies/partner-sites',
        link,
      )
    if (route.includes('calculator')) {
      assert.match(await plain.innerText('body'), /Enable JavaScript/)
      assert.match(
        await plain.innerText('article'),
        route.includes('mulch') ? /13 bags/ : /37 bags/,
      )
      assert.ok((await plain.locator('article details').count()) >= 2)
      assert.ok(links.includes('/methodology/'))
    }
  }
  assert.match(await (await page.request.get(origin + '/robots.txt')).text(), /Disallow: \/\s*$/)
  assert.doesNotMatch(await (await page.request.get(origin + '/sitemap.xml')).text(), /<loc>/)
  assert.equal((await plain.goto(origin + '/unavailable/')).status(), 404)
  console.log('Preview SEO, internal links, no-JS content and 404 passed')
} finally {
  await browser?.close()
  await server.stop()
}
