import { calculate, format, dollars } from './engine'
import { track } from './analytics'
const form = document.querySelector('form')!
const get = (id: string) => document.getElementById(id)!
const put = (id: string, value: string) => {
  get(id).textContent = value
}
const fallback = form.querySelector('textarea')!
const fields = Array.from(form.querySelectorAll<HTMLInputElement>('input[type=text]'))
const touched = new Set<string>()
let edited = false
let list = ''
let revision = 0

function render(edit?: 'edit' | 'switch') {
  revision++
  put('feedback', '')
  fallback.hidden = true
  fallback.value = ''
  const data = Object.fromEntries(new FormData(form)) as Record<string, string>
  const r = calculate(data)
  if (edit && get('sample').hidden) {
    track?.({ kind: edit, valid: r.volume !== null, compared: r.difference !== null })
  }
  for (const key of ['mode', 'source']) {
    form.querySelectorAll<HTMLElement>('[data-' + key + ']').forEach((el) => {
      el.toggleAttribute('hidden', el.dataset[key] !== (data[key] || 'direct'))
    })
  }
  for (const field of fields) {
    const key = field.name
    const message = touched.has(key) ? r.errors[key] || '' : ''
    put(key + 'Error', message)
    field.setAttribute('aria-invalid', String(!!message))
  }
  for (const [id, key, unit, label] of [
    ['length', 'lengthFt', ' ft', 'Length'],
    ['width', 'widthFt', ' ft', 'Width'],
    ['surface', 'areaFt2', ' sq ft', 'Area'],
    ['depth', 'depthIn', ' in', 'Depth'],
  ]) {
    const raw = data[key].trim()
    const value = !r.errors[key] && raw ? raw + unit : label
    const node = document.querySelector<SVGTextElement>('#' + id)!
    node.textContent = value
    node.removeAttribute('textLength')
    const maxWidth = id === 'depth' ? 68 : 125
    if (value.length > (id === 'depth' ? 7 : 14) && node.getComputedTextLength() > maxWidth) {
      node.setAttribute('textLength', String(maxWidth))
      node.setAttribute('lengthAdjust', 'spacingAndGlyphs')
    }
  }
  if (data.source) {
    let capacity = ''
    if (data.source === 'label') {
      if (r.capacity) capacity = format(r.capacity, 4, true) + ' cu ft per bag'
      else if (data.coverageFt2.trim() && !data.labelDepthIn.trim() && !touched.has('labelDepthIn'))
        capacity = r.errors.labelDepthIn
      else if (data.labelDepthIn.trim() && !data.coverageFt2.trim() && !touched.has('coverageFt2'))
        capacity = 'Enter the coverage printed on the bag.'
    }
    put('capacity', capacity)
  }
  const items = get('items')
  items.replaceChildren()
  list = ''
  get('saving').hidden = true
  put('saving', '')
  get('totals').hidden = !r.volume
  get('hint').hidden = !!r.volume
  form.querySelector<HTMLElement>('.list')!.hidden = !r.volume
  for (const id of ['yards', 'volume', 'base', 'exact']) put(id, '')
  if (!r.volume || !r.yards || !r.area || !r.base) return
  const area = format(r.area, 4, true) + ' sq ft'
  const yards = format(r.yards) + ' cu yd'
  const volume = format(r.volume) + ' cu ft'
  put('yards', format(r.yards))
  put('volume', format(r.volume))
  put('base', area + ' · ' + format(r.base) + ' cu ft before extra')
  function row(label: string, value: string) {
    const line = document.createElement('div')
    const title = document.createElement('span')
    const result = document.createElement('b')
    title.textContent = label
    result.textContent = value
    line.append(title, result)
    items.append(line)
    list += label + ': ' + value + '\n'
  }
  row('Material', form.dataset.name!)
  row('Area', area)
  row('Depth', data.depthIn.trim() + ' in')
  row('Extra', (data.extraPct.trim() || '0') + '%')
  row('Total needed', volume + ' / ' + yards)
  row(
    'Whole bags',
    r.bags !== null
      ? r.bags.toLocaleString('en-US')
      : data.source === 'label'
        ? 'Check bag label details'
        : 'Enter a valid bag size',
  )
  row(
    'Bulk order',
    r.order
      ? (r.step ? format(r.order, 4, true) : '≈ ' + format(r.order)) + ' cu yd'
      : 'Check minimum and increment',
  )
  get('precision').hidden = !!r.step || !r.order
  if (r.order && !r.step) {
    row('Ordering', 'Confirm order increments with your supplier.')
    put('exact', 'Bulk order ≈ ' + format(r.order, 10, true) + ' cu yd')
  }
  for (const [label, cost, key] of [
    ['Bags', r.bag, 'bag'],
    ['Bulk', r.bulk, 'bulk'],
  ] as const) {
    row(
      label + ' subtotal',
      cost.sub !== null
        ? dollars(cost.sub)
        : r.errors[key + 'Price']
          ? 'Check price'
          : !data[key + 'Price'].trim()
            ? 'Price unknown'
            : 'Quantity needed',
    )
    row(
      label + ' delivery',
      cost.delivery !== null
        ? dollars(cost.delivery)
        : r.errors[key + 'Delivery']
          ? 'Check delivery fee'
          : 'Delivery unknown',
    )
    if (cost.total !== null) row(label + ' before tax', dollars(cost.total))
  }
  const diff = r.difference
  if (diff !== null) {
    const basis = r.step ? 'Before tax' : 'Estimate before tax'
    const saving =
      diff === 0n
        ? 'Same estimated cost'
        : diff > 0n
          ? 'Bags save ' + dollars(diff)
          : 'Bulk saves ' + dollars(-diff)
    row(basis, saving)
    get('saving').hidden = false
    put('saving', saving + ' · ' + basis)
  }
  if (!get('sample').hidden) list += 'Example prices only.\n'
}

form.addEventListener('submit', (e) => e.preventDefault())
form.addEventListener('input', (event) => {
  edited = true
  const input = event.target
  render(
    event.isTrusted && input instanceof HTMLInputElement
      ? input.type === 'radio'
        ? 'switch'
        : 'edit'
      : undefined,
  )
})
for (const field of fields)
  field.addEventListener('blur', () => {
    touched.add(field.name)
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    const message = calculate(data).errors[field.name] || ''
    put(field.name + 'Error', message)
    field.setAttribute('aria-invalid', String(!!message))
    if (message && (field.name === 'labelDepthIn' || field.name === 'coverageFt2'))
      put('capacity', '')
  })
function reset(example = false) {
  form.reset()
  touched.clear()
  edited = false
  get('sample').hidden = !example
  for (const id of ['bag', 'bulk', 'precision'])
    get(id).toggleAttribute('open', example && id !== 'precision')
  if (example) {
    const values: Record<string, string> = JSON.parse(form.dataset.example!)
    for (const [key, value] of Object.entries(values)) {
      const control = form.elements.namedItem(key) as HTMLInputElement | RadioNodeList
      control.value = value
    }
  }
  render()
}
get('load').onclick = () => {
  if (!edited || confirm('Replace your entries with the example?')) reset(true)
}
get('reset').onclick = () => reset()
get('copy').onclick = async (event) => {
  const current = revision
  const manual = event.isTrusted && get('sample').hidden && list.length > 0
  try {
    await navigator.clipboard.writeText(list.trim())
    if (current === revision) {
      fallback.hidden = true
      fallback.value = ''
      put('feedback', 'Copied')
      if (manual) track?.({ kind: 'copy' })
    }
  } catch {
    if (current !== revision) return
    put('feedback', 'Select and copy the text below.')
    fallback.hidden = false
    fallback.value = list.trim()
    fallback.select()
  }
}
reset()
