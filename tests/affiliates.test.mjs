import { test } from 'node:test'
import assert from 'node:assert/strict'
import { networks, programs } from '../src/affiliates/catalog.ts'
import { selectOffer } from '../src/affiliates/select.ts'

const origin = 'https://seller.test'
const path = '/fees/'
const link = { host: 'track.test', url: 'https://track.test/ref?a=1&b=2' }
const policy = {
  enabled: true, origin, topics: ['reselling'],
  placements: { [path]: ['demo', 'second'] },
  links: { demo: link },
}

test('directory contains no account data or campaigns', () => {
  assert.equal(Object.keys(networks).length, 6)
  for (const n of Object.values(networks)) assert.ok(Object.keys(n).every(k => ['name', 'dashboard', 'platform'].includes(k)))
  assert.deepEqual(programs, {})
})

function setup(t) {
  networks.demo = { name: 'Demo', dashboard: 'https://admin.test/', status: 'approved' }
  programs.demo = { network: 'demo', name: 'Demo', status: 'approved', topics: ['reselling'], description: 'Example tool.' }
  programs.second = { ...programs.demo }
  programs.blocked = { ...programs.demo, network: 'awin' }
  t.after(() => {
    delete networks.demo
    delete programs.demo
    delete programs.second
    delete programs.blocked
  })
}

test('unregistered networks cannot serve offers', t => {
  setup(t)
  assert.equal(selectOffer({ ...policy, placements: { [path]: ['blocked'] }, links: { blocked: link } }, origin, path), undefined)
})

test('origin, page, site, topic and individual partner must all match', t => {
  setup(t)
  assert.equal(selectOffer(policy, origin, path).href, link.url)
  for (const patch of [{ enabled: false }, { topics: ['gardening'] }, { placements: {} }, { links: {} }])
    assert.equal(selectOffer({ ...policy, ...patch }, origin, path), undefined)
  for (const host of [undefined, 'https://preview.pages.dev', origin + '.example'])
    assert.equal(selectOffer(policy, host, path), undefined)
  assert.equal(selectOffer(policy, origin, '/privacy/'), undefined)
})

test('ignore unsafe, missing, dashboard and wrong-host links', t => {
  setup(t)
  for (const url of ['', 'https://', 'javascript:alert(1)', 'https://track.test/', 'http://track.test/a',
    'https://track.test.evil.test/a', 'https://x@track.test/a', 'https://track.test:8443/foo',
    'https://track.test/a b', 'https://track.test/<bad>']) {
    const site = { ...policy, links: { demo: { ...link, url } } }
    assert.equal(selectOffer(site, origin, path), undefined, url)
  }
  for (const network of Object.values(networks)) {
    const url = network.dashboard + 'login'
    const site = { ...policy, links: { demo: { url, host: new URL(url).hostname } } }
    assert.equal(selectOffer(site, origin, path), undefined)
  }
})

test('priority chooses only the first eligible partner', t => {
  setup(t)
  const site = { ...policy, links: { second: link } }
  assert.equal(selectOffer(site, origin, path).id, 'second')
  assert.equal(selectOffer({ ...site, links: { ...policy.links, ...site.links } }, origin, path).id, 'demo')
})
