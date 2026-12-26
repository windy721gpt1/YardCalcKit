export type Tool = 'topsoil' | 'mulch'
export type EventName = 'start' | 'complete' | 'compare' | 'copy'
export type Action =
  { kind: 'edit' | 'switch'; valid: boolean; compared: boolean } | { kind: 'copy' }
type Session = { last: number; sent: EventName[] }
const idle = 30 * 60 * 1000

// Only boolean outcomes cross the calculator boundary. The form and its values stay outside.
export function record(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  tool: Tool,
  action: Action,
  now: number,
  send: (event: EventName, tool: Tool) => void,
) {
  const key = 'yck:events:' + tool
  const pending: EventName[] = []
  try {
    const raw = storage.getItem(key)
    const previous: Session | null = raw && JSON.parse(raw)
    const sent =
      previous &&
      Number.isFinite(previous.last) &&
      now >= previous.last &&
      now - previous.last < idle &&
      Array.isArray(previous.sent)
        ? previous.sent
        : []
    function once(name: EventName) {
      if (!sent.includes(name)) {
        sent.push(name)
        pending.push(name)
      }
    }
    if (action.kind === 'copy') once('copy')
    else {
      if (action.kind === 'edit') once('start')
      if (!sent.includes('start')) return
      if (action.valid) once('complete')
      if (action.valid && action.compared) once('compare')
    }
    storage.setItem(key, JSON.stringify({ last: now, sent }))
  } catch {
    // Without tab storage we cannot guarantee deduplication.
    return
  }
  for (const event of pending) send(event, tool)
}
