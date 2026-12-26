type Network = { name: string; dashboard: string; platform?: string; status?: 'approved' | 'paused' }
export const networks: Record<'awin' | 'cj' | 'partnerstack' | 'crosslist' | 'zik' | 'everbee', Network> = {
  awin: { name: 'Awin', dashboard: 'https://ui.awin.com/' },
  cj: { name: 'CJ Affiliate', dashboard: 'https://members.cj.com/' },
  partnerstack: { name: 'PartnerStack', dashboard: 'https://dash.partnerstack.com/' },
  crosslist: { name: 'Crosslist', platform: 'FirstPromoter', dashboard: 'https://affiliate.crosslist.com/' },
  zik: { name: 'ZIK Analytics', dashboard: 'https://affiliate.zikanalytics.com/' },
  everbee: { name: 'EverBee', platform: 'Rewardful', dashboard: 'https://everbee.getrewardful.com/' },
}

export type Program = {
  network: keyof typeof networks
  name: string
  status: 'approved' | 'pending' | 'paused'
  topics: readonly string[]
  description: string
}

export type ProgramId = string
export const programs: Record<ProgramId, Program> = {}
