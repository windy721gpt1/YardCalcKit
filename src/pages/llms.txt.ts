import type { APIRoute } from 'astro'
import { materials } from '../materials'

export const GET: APIRoute = ({ site }) => {
  if (!site) return new Response('Preview only.')
  const links = [
    ...materials.map(m => [m.name + ' Calculator', m.slug, m.intro]),
    ['Methodology', 'methodology', 'Volume, order rounding and price comparisons.'],
    ['About', 'about', 'Who maintains YardCalcKit.'],
    ['Privacy', 'privacy', 'Local calculations and optional analytics.'],
    ['Terms', 'terms', 'Scope and limitations of estimates.'],
    ['Contact', 'contact', 'Report an issue or suggest an improvement.'],
  ]
  return new Response([
    '# YardCalcKit', '',
    '> Free browser calculators for US garden beds. Estimate cubic feet, cubic yards and whole bags. Compare pre-tax USD costs using your own quotes and delivery fees.',
    '', '## Tools and references', '',
    ...links.map(([name, slug, summary]) => '- ['+name+']('+new URL(slug+'/',site)+'): '+summary),
    ''
  ].join('\n'))
}
