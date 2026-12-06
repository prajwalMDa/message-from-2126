// Declassified 2026 Charter clauses, scoring, tiers, and Archivist closing transmissions.

export const CHARTER_TITLE = 'DECLASSIFIED 2026 CHARTER'
export const CHARTER_INTRO =
  'The room is not in the past. It is here. Choose carefully.'

export const CHARTER_CLAUSES = [
  {
    id: 'energy',
    code: 'CLAUSE 01 // ENERGY',
    title: 'Baseload Power & Peak Demand',
    prompt:
      'Seventy-day summers threaten regional blackout cascades. Which grid mandate leaves the 2026 chamber?',
    options: [
      {
        id: 'energy-conv',
        tier: 'Convenience',
        score: 0,
        label: 'Keep fossil peaker plants online to shield prices now.',
        consequence:
          'Lights stay cheap this quarter while atmospheric heat debt locks in for 2045.',
      },
      {
        id: 'energy-bal',
        tier: 'Balanced',
        score: 1,
        label: 'Phase down coal over 12 years while fast-tracking grid storage.',
        consequence:
          'Regional brownouts force rationing early, trimming peak emissions mid-century.',
      },
      {
        id: 'energy-sac',
        tier: 'Sacrifice',
        score: 2,
        label: 'Enforce strict industrial demand caps until zero-carbon baseload holds.',
        consequence:
          'Factories slow immediately, sparing the deep ocean from runaway thermal absorption.',
      },
    ],
  },
  {
    id: 'oceans',
    code: 'CLAUSE 02 // OCEANS',
    title: 'Deep-Current Thermal & Carbon Sink',
    prompt:
      'Deep ocean buoys report saturation faster than any 2020s model predicted. What policy governs the coastlines?',
    options: [
      {
        id: 'oceans-conv',
        tier: 'Convenience',
        score: 0,
        label: 'Build localized seawalls and license offshore extraction lanes.',
        consequence:
          'Port commerce continues undisturbed until outer reefs collapse in the 2040s.',
      },
      {
        id: 'oceans-bal',
        tier: 'Balanced',
        score: 1,
        label: 'Protect 40% of pelagic shelves and fund staged managed retreat.',
        consequence:
          'Fisheries stabilize slowly while low-lying districts brace for tidal surge.',
      },
      {
        id: 'oceans-sac',
        tier: 'Sacrifice',
        score: 2,
        label: 'Halt deep-sea dredging and impose binding marine carbon sinks.',
        consequence:
          'Coastal shipping tolls triple, yet Atlantic overturning stabilizes before 2060.',
      },
    ],
  },
  {
    id: 'food',
    code: 'CLAUSE 03 // FOOD',
    title: 'Arable Belts & Protein Supply',
    prompt:
      'Multi-year droughts strike two grain corridors simultaneously. How does 2026 restructure agriculture?',
    options: [
      {
        id: 'food-conv',
        tier: 'Convenience',
        score: 0,
        label: 'Subsidize water-intensive mega-feedlots and aquifer pumping.',
        consequence:
          'Supermarket shelves look normal for a decade as fossil water tables drop dry.',
      },
      {
        id: 'food-bal',
        tier: 'Balanced',
        score: 1,
        label: 'Shift half of subsidies toward regenerative crops and drip water.',
        consequence:
          'Food prices climb modestly as soil moisture begins recovering across temperate basins.',
      },
      {
        id: 'food-sac',
        tier: 'Sacrifice',
        score: 2,
        label: 'Mandate water-budget rationing and direct plant-staple reserves.',
        consequence:
          'Everyday diets narrow sharply, keeping aquifers intact through the 2070 heat peak.',
      },
    ],
  },
  {
    id: 'cities',
    code: 'CLAUSE 04 // CITIES',
    title: 'Urban Heat & Coastal Footprint',
    prompt:
      'Concrete heat islands cross wet-bulb danger thresholds for outdoor labor. What urban charter passes?',
    options: [
      {
        id: 'cities-conv',
        tier: 'Convenience',
        score: 0,
        label: 'Expand private air-conditioning rebates and highway suburbs.',
        consequence:
          'Indoor comfort rises briefly while waste heat and sprawl strain nocturnal cooling.',
      },
      {
        id: 'cities-bal',
        tier: 'Balanced',
        score: 1,
        label: 'Mandate reflective roofs, urban tree corridors, and transit infill.',
        consequence:
          'Streets cool by two degrees, though high-tide flood zones remain exposed.',
      },
      {
        id: 'cities-sac',
        tier: 'Sacrifice',
        score: 2,
        label: 'Freeze flood-zone permits and convert asphalt corridors into shade canals.',
        consequence:
          'Property values reset painfully now, sparing millions from chaotic inland flight.',
      },
    ],
  },
  {
    id: 'transport',
    code: 'CLAUSE 05 // TRANSPORT',
    title: 'Global Freight & High-Altitude Corridors',
    prompt:
      'Overnight logistics and short-haul aviation continue doubling decade over decade. What final signature goes on paper?',
    options: [
      {
        id: 'transport-conv',
        tier: 'Convenience',
        score: 0,
        label: 'Guarantee duty-free aviation fuel and next-day freight priority.',
        consequence:
          'High-altitude contrail haze thickens until twilight turns permanently amber.',
      },
      {
        id: 'transport-bal',
        tier: 'Balanced',
        score: 1,
        label: 'Replace short-haul flights with electrified rail and slow-steaming hulls.',
        consequence:
          'Delivery windows stretch to days while upper-troposphere soot clears.',
      },
      {
        id: 'transport-sac',
        tier: 'Sacrifice',
        score: 2,
        label: 'Cap non-essential aviation and reserve clean corridors for essential freight.',
        consequence:
          'Borderless weekend travel ends in 2026—giving 2126 back an unbroken night sky.',
      },
    ],
  },
]

export function computeSkyScore(choices) {
  let sum = 0
  let count = 0
  for (const clause of CHARTER_CLAUSES) {
    const pickedId = choices[clause.id]
    if (!pickedId) continue
    const found = clause.options.find((o) => o.id === pickedId)
    if (found) {
      sum += found.score
      count += 1
    }
  }
  if (count === 0) return 35
  return Math.round((sum / (count * 2)) * 100)
}

export function getSkyTierInfo(skyScore) {
  if (skyScore >= 75) {
    return {
      tier: 'Clear Sky',
      accent: '#00f0b5',
      closing:
        'Signal clear above Sector Zero-Nine. Because your delegates accepted immediate limits across grids, aquifers, and corridors in 2026, deep ocean circulation held and the upper aerosol veil thinned before 2060. Last night, a child stood outside the archive vault and counted stars without needing an audio file to imagine them. Keep your ink on this course.',
    }
  }
  if (skyScore >= 40) {
    return {
      tier: 'Hazy Sky',
      accent: '#ffd23f',
      closing:
        'Your signatures bought half a century of breathing room—enough to keep inland grids standing and preserve partial coral corridors, though tarnished dusk still settles over the equatorial belt each summer. Stars appear weakly on cold winter nights. You spared us collapse, but left 2126 carrying the margin of every compromise you delayed.',
    }
  }
  return {
    tier: 'Brass Sky',
    accent: '#ff8e6b',
    closing:
      'Every box checked comfort over restraint, and the curve behaved exactly as the buoys warned. By 2060 the upper atmosphere locked into tarnished brass, second-floor streets submerged beneath warm rising tides, and the stars vanished behind eighty years of convenience. Remember this transcript before anyone in your room calls tomorrow "later."',
  }
}
