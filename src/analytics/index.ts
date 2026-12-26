import { record, type Action } from './session'
import { createTag } from './ga4'
import { createPVUV } from './pvuv'

const preference = import.meta.env.YARD_PVUV ? 'yck:pvuv:consent' : 'yck:analytics'
const selfTest = 'yck:selftest'
const tools = { '/topsoil-calculator/': 'topsoil', '/mulch-calculator/': 'mulch' } as const
function initAnalytics(): ((action: Action) => void) | undefined {
  // Build-time constant. In disabled builds Vite can drop the entire adapter.
  const id = import.meta.env.YARD_PVUV || import.meta.env.YARD_GA4
  if (!id || import.meta.env.DEV) return
  const panel = document.getElementById('analytics-choice')
  if (
    !panel ||
    location.origin !== panel.dataset.origin ||
    !location.origin.startsWith('https://') ||
    location.hostname.endsWith('.pages.dev')
  )
    return
  const status = panel.querySelector('[role=status]')!
  const yes = panel.querySelector('button[data-allow]')!
  const no = panel.querySelector('button[data-deny]')!
  const tag = import.meta.env.YARD_PVUV ? createPVUV(id) : createTag(id)
  function blocked() {
    return (
      new URLSearchParams(location.search).get('selftest') === '1' ||
      sessionStorage.getItem(selfTest) === '1' ||
      navigator.doNotTrack === '1' ||
      ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true)
    )
  }
  let allowed = false
  function update(choice?: boolean) {
    const wasAllowed = allowed
    allowed = false
    try {
      panel!.hidden = blocked()
      if (panel!.hidden) return
      if (choice !== undefined) sessionStorage.setItem(preference, choice ? 'yes' : 'no')
      const saved = sessionStorage.getItem(preference)
      allowed = saved === 'yes'
      yes.setAttribute('aria-pressed', String(allowed))
      no.setAttribute('aria-pressed', String(saved === 'no'))
      status.textContent = allowed
        ? 'Analytics are on for this tab.'
        : 'Analytics are off for this tab.'
      if (allowed) tag.resume()
    } catch {
      allowed = false
      panel!.hidden = true
    } finally {
      if (!allowed && (wasAllowed || choice === false)) tag.disable()
    }
  }
  update()
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) update()
  })
  yes.addEventListener('click', () => update(true))
  no.addEventListener('click', () => update(false))
  const tool = tools[location.pathname as keyof typeof tools]
  if (!tool) return
  return (action) => {
    try {
      if (!allowed || blocked() || sessionStorage.getItem(preference) !== 'yes') return
      record(sessionStorage, tool, action, Date.now(), tag.send)
    } catch {
      // A blocked tag or unavailable storage must never disrupt calculation or copying.
    }
  }
}

export const track = initAnalytics()
