export type DiscoveryStageId =
  | 'battery'
  | 'translator'
  | 'lightChip'
  | 'tinySun'
  | 'robotHome'
  | 'earthRing'
  | 'marsHome'
  | 'portalGate'

export interface DiscoveryStage {
  id: DiscoveryStageId
  year: number
  title: string
  description: string
  specLabel: string
  specValue: string
  imageSrc: string
}

export const DISCOVERY_STAGES: DiscoveryStage[] = [
  {
    id: 'battery',
    year: 2034,
    title: 'Solid-state batteries',
    description:
      'In 2034, batteries leaped ahead across everything—phones, electric cars, tools, and home grids. Running out of charge became rare.',
    specLabel: 'CAPACITY',
    specValue: '10X ENERGY DENSITY',
    imageSrc: '/images/discoveries/2034-battery.jpg',
  },
  {
    id: 'earthRing',
    year: 2078,
    title: 'The ring around Earth',
    description:
      'In 2078, a giant ring around Earth made sending things to space cost less than a train ticket.',
    specLabel: 'CARGO COST',
    specValue: '$4 / KG TO ORBIT',
    imageSrc: '/images/discoveries/2078-earth-ring.jpg',
  },
  {
    id: 'tinySun',
    year: 2054,
    title: 'A tiny sun for every town',
    description:
      'In 2054, one machine the size of a truck began powering a whole town. No smoke.',
    specLabel: 'NET OUTPUT',
    specValue: '420 MW MUNICIPAL',
    imageSrc: '/images/discoveries/2054-tiny-sun.jpg',
  },
  {
    id: 'lightChip',
    year: 2049,
    title: 'Computers powered by light',
    description:
      'In 2049, computers got too hot to get faster. So light carries the data now, with almost no heat.',
    specLabel: 'THERMAL LOSS',
    specValue: '-99.4% COOLING DRAW',
    imageSrc: '/images/discoveries/2049-light-chip.jpg',
  },
  {
    id: 'robotHome',
    year: 2063,
    title: 'Robot-built homes',
    description:
      'By 2063, robot crews could build a house in three days. Homes became cheap and strong.',
    specLabel: 'BUILD TIME',
    specValue: '72 HOURS END-TO-END',
    imageSrc: '/images/discoveries/2063-robot-home.jpg',
  },
  {
    id: 'translator',
    year: 2041,
    title: 'Instant translator',
    description:
      'By 2041, small earpieces translated speech as people talked. Language stopped being a wall.',
    specLabel: 'LATENCY',
    specValue: '0.2 MS LIVE SPEECH',
    imageSrc: '/images/discoveries/2041-translator.jpg',
  },
  {
    id: 'marsHome',
    year: 2094,
    title: 'Homes on Mars',
    description:
      'In 2094, the first families moved to Mars for good. Their kids have never seen rain.',
    specLabel: 'SETTLEMENTS',
    specValue: '18 MARTIAN DOMES',
    imageSrc: '/images/discoveries/2094-mars-home.jpg',
  },
]
