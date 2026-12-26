import type { EventName, Tool } from './session'

declare global {
  interface Window {
    dataLayer?: IArguments[]
    [key: `ga-disable-${string}`]: boolean
  }
}
function tag(..._args: unknown[]) {
  // The Google tag queue expects the arguments object, not an array.
  window.dataLayer ??= []
  window.dataLayer.push(arguments)
}
const denyAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }

export function createTag(id: string) {
  let started = false
  const disabled = `ga-disable-${id}` as const
  return {
    send(name: EventName, tool: Tool) {
      if (!started) {
        window[disabled] = false
        tag('consent', 'default', { ...denyAds, analytics_storage: 'denied' })
        tag('consent', 'update', { ...denyAds, analytics_storage: 'granted' })
        tag('js', new Date())
        tag('config', id, {
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          cookie_prefix: 'yck',
          cookie_domain: 'none',
          cookie_expires: 0,
          page_location: location.origin + '/' + tool + '-calculator/',
          page_title: tool,
          page_referrer: '',
        })
        const script = document.createElement('script')
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
        script.referrerPolicy = 'no-referrer'
        script.async = true
        document.head.append(script)
        started = true
      }
      tag('event', name, { tool })
    },
    disable() {
      window[disabled] = true
      if (started) tag('consent', 'update', { ...denyAds, analytics_storage: 'denied' })
      try {
        for (const item of document.cookie.split(';')) {
          const key = item.trim().split('=')[0]
          if (/^yck_+ga(?:_|$)/.test(key))
            document.cookie = key + '=; Max-Age=0; Path=/; Secure; SameSite=Lax'
        }
      } catch {
        /* Cookie access can be blocked independently of session storage. */
      }
    },
    resume() {
      if (started && window[disabled]) {
        window[disabled] = false
        tag('consent', 'update', { ...denyAds, analytics_storage: 'granted' })
      }
    },
  }
}
