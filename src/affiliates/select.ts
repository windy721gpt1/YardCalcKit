import { networks, programs, type ProgramId, type Program } from './catalog.ts'

export interface SitePolicy {
  origin: string
  enabled: boolean
  topics: readonly string[]
  placements: Partial<Record<string, readonly ProgramId[]>>
  links: Partial<Record<ProgramId, { url: string; host: string }>>
}

export type Offer = Pick<Program, 'name' | 'description'> & { id: ProgramId; href: string }

function safeLink(link: SitePolicy['links'][ProgramId]) {
  if (!link || !link.host || !/^https:\/\//i.test(link.url) || /[\s\\<>]/.test(link.url)) return false
  try {
    const url = new URL(link.url)
    return url.hostname === link.host && !Object.values(networks).some(n => new URL(n.dashboard).hostname === url.hostname) &&
      !url.username && !url.password && !url.port && (url.pathname !== '/' || !!url.search || !!url.hash)
  } catch {
    return false
  }
}

// One offer per slot. Priority is explicit, never based on commission.
export function selectOffer(site: SitePolicy, origin: string | undefined, path: string): Offer | undefined {
  if (site.enabled !== true || !origin?.startsWith('https://') || origin !== site.origin ||
      !path.startsWith('/') || !Object.hasOwn(site.placements, path)) return
  for (const id of site.placements[path] ?? []) {
    const program: Program = programs[id]
    if (program?.status !== 'approved' || !program.description.trim()) continue
    if (networks[program.network]?.status !== 'approved') continue
    if (!program.topics.some(topic => site.topics.includes(topic))) continue
    const link = site.links[id]
    if (link && safeLink(link)) return { id, href: link.url, name: program.name, description: program.description }
  }
}
