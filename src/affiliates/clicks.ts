// Optional adapter. The caller owns consent and event delivery.
export function bindAffiliateClicks(root: ParentNode, allowed: () => boolean, send: () => void) {
  const links = root.querySelectorAll('a[data-affiliate]')
  const handle = (event: Event) => {
    try {
      if (event.isTrusted && !event.defaultPrevented && allowed()) send()
    } catch {
      // Blocked storage or analytics must never interrupt navigation.
    }
  }
  for (const link of links) link.addEventListener('click', handle)
  return () => {
    for (const link of links) link.removeEventListener('click', handle)
  }
}
