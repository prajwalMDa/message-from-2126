// Pre-written silent radio-terminal consultation script for Stage 2.

export const CONSULT_OPENING_LINE =
  '2126 ARCHIVE RELAY OPEN. BANDWIDTH STABLE FOR 90 SECONDS BEFORE SOLAR DRIFT COLLAPSE. SELECT TRANSMISSION.'

export const CONSULT_CUTOFF_LINES = [
  'WAIT — SOLAR PARITY IS SLIPPING. REMEMBER WHAT WE SENT WAS NOT A—',
  'CONNECTION LOST // COURSE LOCKED',
]

export const CONSULT_OPTIONS = [
  {
    id: 'who',
    prompt: 'Who are you?',
    reply:
      'No name left on the roster matters anymore. I am the last night-shift custodian inside Sector Zero-Nine—holding forty years of stored grid power to keep acoustic files of rain, forests, and blue sky alive for children who have never seen a horizon.',
  },
  {
    id: 'sky',
    prompt: 'What happened to the sky?',
    reply:
      'By 2060 the upper haze turned the colour of tarnished brass. The stars never went out—they were buried under eighty years of deferred trade-offs, seventy-day heatwaves, and coastal retreats that forced whole cities inland one floor at a time.',
  },
  {
    id: 'room',
    prompt: 'What was decided in that room?',
    reply:
      'Nothing dramatic. No villains—just ordinary delegates choosing convenience over restraint across energy, oceans, food, cities, and transport. Every deferral looked harmless on one calendar page. Put together, they sealed our century.',
  },
]
