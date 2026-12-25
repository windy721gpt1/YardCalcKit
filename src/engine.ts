// Nonnegative rational numbers. Keep the denominator through every purchase decision.
type Ratio = { n: bigint; d: bigint }
const ratio = (n: bigint, d = 1n): Ratio => ({ n, d })
const zero = ratio(0n)
const times = (a: Ratio, b: Ratio) => ratio(a.n * b.n, a.d * b.d)
const divide = (a: Ratio, b: Ratio) => ratio(a.n * b.d, a.d * b.n)
const ceil = ({ n, d }: Ratio) => (n + d - 1n) / d
const round = ({ n, d }: Ratio) => (2n * n + d) / (2n * d)
const cubicFeet = (area: Ratio, depth: Ratio) => divide(times(area, depth), ratio(12n))

export function format(value: Ratio, digits = 2, trim = false) {
  const scale = 10n ** BigInt(digits)
  if (value.n > 0n && value.n * scale < value.d) return '<0.' + '0'.repeat(digits - 1) + '1'
  const scaled = round(times(value, ratio(scale)))
  const fraction = (scaled % scale).toString().padStart(digits, '0')
  const result = (scaled / scale).toLocaleString('en-US') + '.' + fraction
  return trim ? result.replace(/\.?0+$/, '') : result
}
export function dollars(cents: bigint) {
  return '$' + (cents / 100n).toLocaleString('en-US') + '.' + String(cents % 100n).padStart(2, '0')
}

function quote(amount: Ratio | null, price: Ratio | null, delivery: Ratio | null) {
  const sub = amount && price ? round(times(amount, price)) : null
  return {
    sub,
    delivery: delivery?.n ?? null,
    total: sub !== null && delivery ? sub + delivery.n : null,
  }
}

function purchase(yards: Ratio, minimum: Ratio, step: Ratio | null) {
  const need = minimum.n * yards.d > yards.n * minimum.d ? minimum : yards
  return step ? times(ratio(ceil(divide(need, step))), step) : need
}

export function calculate(data: Record<string, string>) {
  const errors: Record<string, string> = {}
  function read(
    key: string,
    kind: 'positive' | 'optional' | 'money' | 'extra' | 'minimum' = 'positive',
  ): Ratio | null {
    const raw = data[key]?.trim() ?? ''
    const money = kind === 'money'
    if (!raw) {
      if (kind === 'minimum' || kind === 'extra') return zero
      if (kind === 'positive')
        errors[key] =
          key === 'labelDepthIn'
            ? 'Enter the depth printed on the bag.'
            : 'Enter a value greater than zero.'
      return null
    }
    const [whole, part = ''] = raw.split('.')
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || part.length > (money ? 2 : 4)) {
      errors[key] = 'Use a nonnegative number with up to ' + (money ? 2 : 4) + ' decimal places.'
      return null
    }
    const v = money
      ? ratio(BigInt(whole + part.padEnd(2, '0')))
      : ratio(BigInt(whole + part), 10n ** BigInt(part.length))
    if ((kind === 'positive' || kind === 'optional') && !v.n)
      errors[key] = 'Enter a value greater than zero.'
    if (kind === 'extra' && v.n > 100n * v.d) errors[key] = 'Enter 0 to 100 percent.'
    return errors[key] ? null : v
  }
  const directArea = data.mode === 'area'
  const length = directArea ? null : read('lengthFt')
  const width = directArea ? null : read('widthFt')
  const measured = directArea ? read('areaFt2') : length && width && times(length, width)
  const depth = read('depthIn')
  const extra = read('extraPct', 'extra')
  const area = depth && extra && measured
  const base = area && depth && cubicFeet(area, depth)
  const volume = base && extra && times(base, ratio(100n * extra.d + extra.n, 100n * extra.d))
  const yards = volume && divide(volume, ratio(27n))
  let capacity: Ratio | null
  if (data.source === 'label') {
    const coverage = read('coverageFt2')
    const label = read('labelDepthIn')
    capacity = coverage && label && cubicFeet(coverage, label)
  } else capacity = read('bagFt3', 'optional')
  const bags = volume && capacity && ceil(divide(volume, capacity))
  const minimum = read('minYd3', 'minimum')
  const step = read('stepYd3', 'optional')
  const order = yards && minimum && !errors.stepYd3 ? purchase(yards, minimum, step) : null
  const bag = quote(
    bags === null ? null : ratio(bags),
    read('bagPrice', 'money'),
    read('bagDelivery', 'money'),
  )
  const bulk = quote(order, read('bulkPrice', 'money'), read('bulkDelivery', 'money'))
  const difference = bag.total !== null && bulk.total !== null ? bulk.total - bag.total : null
  return { errors, area, base, volume, yards, capacity, bags, order, step, bag, bulk, difference }
}
