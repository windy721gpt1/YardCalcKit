import type { EventName as CalculatorEvent, Tool } from './session'
type EventName = CalculatorEvent | 'affiliate_click'

type Dispatch = (command: 'event', event: EventName, props: { tool: Tool }) => void

// The SDK collects pageviews and installs document listeners. Keep it in a separate
// same-origin document so its default listeners do not see calculator interactions.
// Removing that document stops listeners and timers without resetting the user's form.
export function createPVUV(site: string) {
  let frame: HTMLIFrameElement | undefined
  let dispatch: Dispatch | undefined
  const pending: [EventName, Tool][] = []

  function resume() {
    if (frame) return
    const child = document.createElement('iframe')
    frame = child
    child.hidden = true
    child.title = 'PVUV analytics'
    child.referrerPolicy = 'no-referrer'
    child.src = '/analytics/pvuv.html'
    child.addEventListener(
      'load',
      () => {
        const host = child.contentWindow as (Window & { pvuv?: Dispatch }) | null
        if (frame !== child || !host || host.location.origin !== location.origin) return
        // Use the public page path only. No search terms, hashes, campaign IDs or referrer.
        host.history.replaceState(null, '', location.pathname)
        const script = host.document.createElement('script')
        script.src = 'https://www.pvuv.ai/f.js'
        script.referrerPolicy = 'no-referrer'
        script.defer = true
        Object.assign(script.dataset, {
          api: 'https://in.pvuv.ai',
          site,
          spa: 'false',
          sensors: 'off',
          downloads: 'off',
          exitIntent: 'off',
          adguard: 'off',
        })
        script.onload = () => {
          if (frame !== child || typeof host.pvuv !== 'function') return
          dispatch = host.pvuv.bind(host)
          for (const [event, tool] of pending.splice(0)) dispatch('event', event, { tool })
        }
        host.document.head.append(script)
      },
      { once: true },
    )
    document.body.append(child)
  }

  function disable() {
    dispatch = undefined
    pending.length = 0
    frame?.remove()
    frame = undefined
    try {
      localStorage.removeItem('_pv_id')
      for (const key of ['_pv_id', '_pv_sid', '_pv_ft', '_pv_uid', '_pv_v', '_pv_c']) {
        document.cookie = key + '=; Max-Age=0; Path=/; Secure; SameSite=Lax'
      }
    } catch {
      /* Storage may be blocked. The tracker is already detached. */
    }
  }
  function send(event: EventName, tool: Tool) {
    if (dispatch) dispatch('event', event, { tool })
    else if (frame && pending.length < 4) pending.push([event, tool])
  }
  return { resume, disable, send }
}
