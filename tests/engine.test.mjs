import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, format, dollars } from '../src/engine.ts'
import { materials } from '../src/materials.ts'

{
  const check = (id, fn) => test('Shared engine ' + id, fn)
  const sample = { ...materials[0].example }
  const area = { mode: 'area', areaFt2: '27', depthIn: '12', stepYd3: '.5' }
  const run = (changes = {}) => calculate({ ...sample, ...changes })
  check('T01', () => {
    const r = run()
    assert.deepEqual(
      [r.area, r.base, r.volume, r.yards].map((x) => format(x)),
      ['200.00', '50.00', '55.00', '2.04'],
    )
  })
  check('T02', () => {
    assert.equal(run().bags, 37n)
    assert.equal(dollars(run().bag.total), '$129.50')
  })
  check('T03', () => {
    const r = run()
    assert.equal(format(r.order, 4, true), '2.5')
    assert.deepEqual([r.bulk.sub, r.bulk.total, r.difference], [11250n, 13750n, 800n])
  })
  check('T04', () => {
    const r = run({ bulkDelivery: ' ' })
    assert.deepEqual([r.bulk.sub, r.bulk.total, r.difference], [11250n, null, null])
  })
  check('T05', () => assert.equal(run({ bulkDelivery: '0' }).difference, -1700n))
  check('T06', () => {
    const r = calculate({ ...area, bagFt3: '.1' })
    assert.equal(r.bags, 270n)
    assert.equal(format(r.order), '1.00')
  })
  check('T07', () => {
    const r = calculate({ ...area, areaFt2: '27.0001' })
    assert.equal(format(r.yards), '1.00')
    assert.equal(format(r.order), '1.50')
  })
  check('T08', () => assert.equal(format(calculate({ ...area, minYd3: '2.1' }).order), '2.50'))
  check('T09', () => {
    const r = calculate({ ...area, bagFt3: '0' })
    assert.ok(r.errors.bagFt3)
    assert.equal(format(r.order), '1.00')
    assert.equal(r.bulk.total, null)
  })
  check('T10', () => {
    const r = run({ depthIn: '-1' })
    assert.ok(r.errors.depthIn)
    assert.equal(r.volume, null)
    assert.equal(r.difference, null)
    assert.equal(calculate({}).volume, null)
  })
}
const mulch = materials[1].example
test('M01', () => {
  const r = calculate(mulch)
  assert.deepEqual([format(r.capacity), format(r.volume), r.bags], ['2.00', '25.00', 13n])
})
test('M02', () => {
  const r = calculate({ ...mulch, labelDepthIn: '' })
  assert.equal(r.errors.labelDepthIn, 'Enter the depth printed on the bag.')
  assert.equal(format(r.volume), '25.00')
  assert.equal(r.bags, null)
})
test('M03', () =>
  assert.equal(
    calculate({ ...mulch, source: 'direct', bagFt3: '2.5', labelDepthIn: '' }).bags,
    10n,
  ))
test('validation and isolation', () => {
  const run = (changes) => calculate({ ...materials[0].example, ...changes })
  for (const s of ['1e2', '-1', '1,000', 'Infinity', 'NaN', '.00001', '+2'])
    assert.equal(run({ extraPct: s }).volume, null)
  assert.equal(run({ stepYd3: '0' }).order, null)
  assert.equal(run({ stepYd3: '0' }).bags, 37n)
  assert.equal(run({ bagPrice: '1.001' }).bag.total, null)
  assert.equal(run({ bagPrice: '0', bulkPrice: '0', bulkDelivery: '0' }).difference, 0n)
  assert.equal(run({ extraPct: '101' }).volume, null)
  assert.equal(format(run({ depthIn: ' .0001 ' }).volume), '<0.01')
  assert.equal(run({ bulkPrice: '.01', bulkDelivery: '0' }).bulk.total, 3n)
})

const example = materials[0].example
for (const key of [
  'lengthFt',
  'widthFt',
  'depthIn',
  'areaFt2',
  'extraPct',
  'bagFt3',
  'stepYd3',
  'minYd3',
  'bagPrice',
  'bulkPrice',
  'bagDelivery',
  'bulkDelivery',
]) {
  test('Reject invalid ' + key + ' without leaking stale results', () => {
    const mode = key === 'areaFt2' ? 'area' : 'dimensions'
    const money = /Price|Delivery/.test(key)
    for (const value of [
      '1,000',
      '-1',
      '+1',
      '1e3',
      '0x10',
      'NaN',
      'Infinity',
      '1.2.3',
      '.',
      money ? '1.000' : '1.00000',
    ]) {
      const r = calculate({ ...example, mode, [key]: value })
      assert.ok(r.errors[key], key + ' ' + value)
      assert.equal(r.difference, null)
      if (money) {
        assert.equal(r.bags, 37n)
        assert.equal(format(r.order), '2.50')
        const side = key.startsWith('bag') ? r.bag : r.bulk
        assert.equal(side.total, null)
        if (key.endsWith('Delivery')) assert.ok(side.sub !== null)
      } else if (key === 'minYd3' || key === 'stepYd3') {
        assert.equal(r.order, null)
        assert.equal(r.bag.total, 12950n)
      } else if (key === 'bagFt3') {
        assert.equal(r.bags, null)
        assert.equal(r.bulk.total, 13750n)
      } else {
        assert.deepEqual(
          [r.area, r.base, r.volume, r.yards, r.bags, r.order],
          [null, null, null, null, null, null],
        )
      }
    }
  })
}
test('Large integer boundary and smallest step remain exact', () => {
  const r = calculate({
    mode: 'area',
    areaFt2: '270000000000000000.0001',
    depthIn: '12',
    stepYd3: '.0001',
    bagFt3: '.0001',
  })
  assert.equal(format(r.order, 4, true), '10,000,000,000,000,000.0001')
  assert.equal(r.bags, 2700000000000000000001n)
})
test('Continuous order uses unrounded volume, subtotal rounds half up before adding delivery', () => {
  const r = calculate({
    mode: 'area',
    areaFt2: '13.5',
    depthIn: '12',
    bulkPrice: ' .01 ',
    bulkDelivery: '.50',
  })
  assert.equal(r.bulk.sub, 1n)
  assert.equal(r.bulk.total, 51n)
  const recurring = calculate({ ...example, stepYd3: '', bulkPrice: '45' })
  assert.equal(recurring.bulk.sub, 9167n)
  assert.equal(recurring.bulk.total, 11667n)
})
test('Minimum applies before rounding and never reduces demand', () => {
  for (const [minYd3, expected] of [
    ['', '2.5'],
    ['0', '2.5'],
    ['2.5', '2.5'],
    ['2.5001', '3'],
  ]) {
    assert.equal(format(calculate({ ...example, minYd3 }).order, 4, true), expected)
  }
})
test('Extra range and whitespace defaults', () => {
  for (const [extraPct, v] of [
    [' ', '50.00'],
    ['0', '50.00'],
    [' .5 ', '50.25'],
    ['100', '100.00'],
  ]) {
    assert.equal(format(calculate({ ...example, extraPct }).volume), v)
  }
})
test('Bag coverage and label depth invalidate only bag quotes', () => {
  for (const key of ['coverageFt2', 'labelDepthIn']) {
    for (const value of ['', '0', '-2', '1e3']) {
      const r = calculate({ ...example, ...mulch, extraPct: '0', [key]: value })
      assert.ok(r.errors[key])
      assert.equal(r.bags, null)
      assert.equal(r.bulk.total, 7000n)
      assert.equal(r.difference, null)
    }
  }
})
