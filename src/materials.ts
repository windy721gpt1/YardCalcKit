export interface Material {
  name: string
  slug: string
  label: boolean
  example: Record<string, string>
  intro: string
  method: string
  worked: string
  limit: string
  faq: [string, string][]
  reviewed: string
}
export const materials: Material[] = [
  {
    name: 'Topsoil',
    slug: 'topsoil-calculator',
    label: false,
    reviewed: '2026-12-25',
    example: {
      lengthFt: '20',
      widthFt: '10',
      depthIn: '3',
      extraPct: '10',
      bagFt3: '1.5',
      bagPrice: '3.50',
      bagDelivery: '0',
      stepYd3: '0.5',
      bulkPrice: '45',
      bulkDelivery: '25',
    },
    intro: 'Estimate soil for a garden bed and compare whole bags with a bulk delivery.',
    method:
      'Multiply the bed’s length by its width in feet. Multiply that area by the fill depth in inches and divide by 12 for cubic feet. Add your chosen extra percentage once, then divide by 27 for cubic yards.',
    worked:
      'A 20 × 10 ft bed filled 3 in deep takes 50 cu ft. With 10% extra, plan for 55 cu ft, or about 2.04 cu yd. At $3.50 each, 37 bags of 1.5 cu ft cost $129.50 with pickup. If the supplier sells in half-yard increments, round up to 2.5 cu yd. At $45 per yard plus $25 delivery, that costs $137.50. Bags save $8 before tax.',
    limit:
      'This estimate assumes an even fill. It does not predict soil settling or convert volume to weight.',
    faq: [
      [
        'Why is my soil order larger than my bed needs?',
        'A yard may require a minimum load. If you need 1 cu yd and the minimum is 2.1, a seller using half-yard multiples would supply 2.5 cu yd.',
      ],
      [
        'What if the bed already has soil?',
        'Measure the gap between the current surface and your target soil level. Use that gap as depth, excluding any space reserved for mulch.',
      ],
    ],
  },
  {
    name: 'Mulch',
    slug: 'mulch-calculator',
    label: true,
    reviewed: '2026-12-25',
    example: {
      mode: 'area',
      areaFt2: '100',
      depthIn: '3',
      source: 'label',
      coverageFt2: '12',
      labelDepthIn: '2',
    },
    intro: 'Turn bag coverage into cubic feet and estimate mulch at your chosen spreading depth.',
    method:
      'Multiply the area in square feet by your project depth in inches and divide by 12. Apply any extra percentage. For a coverage label, multiply the printed square feet by the printed inches and divide by 12 to find cubic feet per bag.',
    worked:
      'A bag covering 12 sq ft at 2 in holds 2 cu ft. A 100 sq ft bed at 3 in needs 25 cu ft. Divide by 2 and round 12.5 up to 13 bags.',
    limit:
      'Label coverage assumes an even layer. Uneven ground and differences in how tightly you spread mulch can change actual coverage.',
    faq: [
      [
        'Which depth goes in the bag section?',
        'Use the depth printed next to coverage. Keep the thickness you want to spread in the project section.',
      ],
      [
        'Can I use coverage without a label depth?',
        'Coverage alone cannot tell you the bag volume. Look for a cubic-foot size on the package or ask the seller for the missing depth.',
      ],
    ],
  },
]
