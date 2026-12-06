export interface StoryScene {
  id: number
  code: string
  title: string
  timeRange: string
  durationMs: number
  imageNote: string
  soundNote: string
  glitchLevel: 'none' | 'light' | 'heavy'
  lines: string[]
}

export const STORY_LABEL = '03:14 UTC INTERCEPTION // THE ARCHIVIST'

export const STORY_SCENES: StoryScene[] = [
  {
    id: 1,
    code: 'scene1',
    title: 'Scene 1: The Sky',
    timeRange: '0:00 – 0:30',
    durationMs: 22000,
    imageNote: 'Earth from orbit, faded into dusty brown haze, dry riverbed, dead turbines.',
    soundNote: 'Low static hum. A single deep drone rises under the last line.',
    glitchLevel: 'none',
    lines: [
      'Humanity did not lose its sky in a single night.',
      'It traded it away, one convenient decade at a time.',
      'By 2029, the deep ocean stopped absorbing your mistakes.',
      'By 2032, entire power grids knelt beneath seventy-day summers.',
    ],
  },
  {
    id: 2,
    code: 'scene2',
    title: 'Scene 2: The Convenience',
    timeRange: '0:30 – 1:00',
    durationMs: 22000,
    imageNote: 'Glowing phone at night, red alert swiped away, faintly orange dusk skyline.',
    soundNote: 'A soft notification chime, repeated and slowed down into a bass tone.',
    glitchLevel: 'none',
    lines: [
      'No one was ever ambushed.',
      'Every warning arrived as a notification.',
      'Every notification was dismissed.',
      'You called it balance. You called it later.',
      'Later is the only country that no one gets to visit.',
    ],
  },
  {
    id: 3,
    code: 'scene3',
    title: 'Scene 3: The Drowning Decade',
    timeRange: '1:00 – 1:30',
    durationMs: 21000,
    imageNote: 'Flooded street with blinking green traffic light and silhouettes heading inland.',
    soundNote: 'Water lapping, distant sirens fading out, footsteps.',
    glitchLevel: 'none',
    lines: [
      'By 2041, the coastlines were redrawn without asking anyone.',
      'Whole cities learned to live on their second floors.',
      'Then their third.',
      'Then they learned to leave.',
    ],
  },
  {
    id: 4,
    code: 'scene4',
    title: 'Scene 4: The Brass Sky',
    timeRange: '1:30 – 2:00',
    durationMs: 22000,
    imageNote: 'Tarnished brass haze over silhouetted figure looking up at one faint smudged star.',
    soundNote: 'Wind, thin and high. A faint music-box melody breaking half-way.',
    glitchLevel: 'none',
    lines: [
      'By 2060, the sky had turned the colour of old brass.',
      'The stars did not go out. They were simply covered.',
      'My grandmother described them the way you describe a language you once spoke.',
      'She said they looked like someone had left the lights on, very far away.',
    ],
  },
  {
    id: 5,
    code: 'scene5',
    title: 'Scene 5: The Archivist',
    timeRange: '2:00 – 2:30',
    durationMs: 23000,
    imageNote: 'Underground cold-blue archive racks, gloved hand sliding drive, child face lit by screen.',
    soundNote: 'Server hall hum, then quietly the recorded sound of real rain.',
    glitchLevel: 'none',
    lines: [
      'My name does not matter. My work does.',
      'I keep what is left.',
      "The sound of rain. A mother's voice singing in a language no one speaks anymore.",
      'Ten thousand recordings of a sky that was blue.',
      'I keep them in the dark, and I play them for children who ask what a horizon is.',
    ],
  },
  {
    id: 6,
    code: 'scene6',
    title: 'Scene 6: The Cost of This Message',
    timeRange: '2:30 – 3:00',
    durationMs: 24000,
    imageNote: 'Power meter draining green to red, lone pulsing antenna over dead city, blurred calendar.',
    soundNote: 'Rising electrical whine, urgent yet controlled.',
    glitchLevel: 'none',
    lines: [
      'This transmission is costing us what we cannot afford.',
      'Forty years of stored power, for ninety seconds of signal.',
      'So listen carefully.',
      'I am not sending you a warning. You have had warnings.',
      'I am sending you the one thing we never had.',
      'A choice that still has a date on it.',
    ],
  },
  {
    id: 7,
    code: 'scene7',
    title: 'Scene 7: The Secret',
    timeRange: '3:00 – 3:30',
    durationMs: 24000,
    imageNote: 'Dim long conference table, shadow figures, hand signing an out-of-focus page.',
    soundNote: 'Music drops to heartbeat pulse and breath.',
    glitchLevel: 'light',
    lines: [
      'There is something we were never meant to tell you.',
      'Everything I have named, the oceans, the grids, the sky, those were symptoms.',
      'They were not the cause.',
      'The cause was decided in a single room.',
      'In your year. On a day that looks ordinary on every calendar you own.',
      'And the people in that room did not know...',
    ],
  },
  {
    id: 8,
    code: 'scene8',
    title: 'Scene 8: Signal Loss',
    timeRange: '3:30 – 4:00',
    durationMs: 19000,
    imageNote: 'Picture tears into horizontal bands; half-shadowed face dissolves into noise.',
    soundNote: 'Static spikes, then two seconds total silence and flatline tone.',
    glitchLevel: 'heavy',
    lines: [
      'The room is in... it was never in a... the place you would...',
      'Listen. The name on the... is the same name as...',
      '',
      'If you can still hear me, look for the... seven... four... nine...',
      'The key is in the...',
      '',
    ],
  },
]

export type CaptionTone = 'cyan' | 'amber' | 'danger' | 'muted'

export interface CaptionHighlight {
  phrase: string
  tone: CaptionTone
}

// Optional exact split prefix so long lines display as a framed two-tier theatrical title card
export const SCENE_LEAD_SPLITS: Record<string, string> = {
  '1-0': 'Humanity did not lose its sky',
  '1-1': 'It traded it away,',
  '1-2': 'By 2029, the deep ocean',
  '1-3': 'By 2032, entire power grids knelt',
  '2-1': 'Every warning arrived',
  '2-3': 'You called it balance.',
  '2-4': 'Later is the only country',
  '3-0': 'By 2041, the coastlines were redrawn',
  '3-1': 'Whole cities learned to live',
  '4-0': 'By 2060, the sky had turned',
  '4-1': 'The stars did not go out.',
  '4-2': 'My grandmother described them',
  '4-3': 'She said they looked like someone',
  '5-0': 'My name does not matter.',
  '5-2': 'The sound of rain.',
  '5-3': 'Ten thousand recordings',
  '5-4': 'I keep them in the dark,',
  '6-0': 'This transmission is costing us',
  '6-1': 'Forty years of stored power,',
  '6-3': 'I am not sending you a warning.',
  '6-4': 'I am sending you the one thing',
  '6-5': 'A choice that still has',
  '7-0': 'There is something',
  '7-1': 'Everything I have named, the oceans, the grids, the sky,',
  '7-3': 'The cause was decided',
  '7-4': 'In your year.',
  '7-5': 'And the people in that room',
  '8-0': 'The room is in... it was never in a...',
  '8-1': 'Listen. The name on the...',
  '8-3': 'If you can still hear me, look for the...',
}

export const SCENE_HIGHLIGHTS: Record<string, CaptionHighlight[]> = {
  '1-0': [
    { phrase: 'sky', tone: 'cyan' },
    { phrase: 'in a single night.', tone: 'cyan' },
  ],
  '1-1': [{ phrase: 'convenient decade', tone: 'amber' }],
  '1-2': [
    { phrase: '2029', tone: 'cyan' },
    { phrase: 'mistakes', tone: 'danger' },
  ],
  '1-3': [
    { phrase: '2032', tone: 'cyan' },
    { phrase: 'seventy-day summers', tone: 'danger' },
  ],
  '2-0': [{ phrase: 'ambushed', tone: 'danger' }],
  '2-1': [{ phrase: 'notification', tone: 'amber' }],
  '2-2': [{ phrase: 'dismissed', tone: 'danger' }],
  '2-3': [{ phrase: 'You called it later.', tone: 'cyan' }],
  '2-4': [{ phrase: 'no one gets to visit', tone: 'danger' }],
  '3-0': [{ phrase: 'without asking anyone.', tone: 'cyan' }],
  '3-1': [{ phrase: 'second floors', tone: 'cyan' }],
  '3-2': [{ phrase: 'third', tone: 'danger' }],
  '3-3': [{ phrase: 'learned to leave', tone: 'danger' }],
  '4-0': [
    { phrase: '2060', tone: 'amber' },
    { phrase: 'old brass', tone: 'amber' },
  ],
  '4-1': [{ phrase: 'simply covered', tone: 'amber' }],
  '4-2': [{ phrase: 'language you once spoke', tone: 'cyan' }],
  '4-3': [{ phrase: 'very far away', tone: 'amber' }],
  '5-0': [{ phrase: 'My work does.', tone: 'cyan' }],
  '5-1': [{ phrase: 'what is left', tone: 'cyan' }],
  '5-2': [{ phrase: 'no one speaks anymore', tone: 'amber' }],
  '5-3': [{ phrase: 'sky that was blue', tone: 'cyan' }],
  '5-4': [{ phrase: 'horizon', tone: 'cyan' }],
  '6-0': [{ phrase: 'what we cannot afford', tone: 'danger' }],
  '6-1': [
    { phrase: 'Forty years', tone: 'danger' },
    { phrase: 'ninety seconds of signal', tone: 'cyan' },
  ],
  '6-2': [{ phrase: 'listen carefully', tone: 'cyan' }],
  '6-3': [{ phrase: 'You have had warnings.', tone: 'amber' }],
  '6-4': [{ phrase: 'we never had.', tone: 'cyan' }],
  '6-5': [{ phrase: 'a date on it.', tone: 'cyan' }],
  '7-0': [{ phrase: 'never meant to tell you', tone: 'danger' }],
  '7-1': [{ phrase: 'symptoms', tone: 'amber' }],
  '7-2': [{ phrase: 'not the cause', tone: 'danger' }],
  '7-3': [{ phrase: 'in a single room.', tone: 'danger' }],
  '7-4': [{ phrase: 'ordinary', tone: 'amber' }],
  '7-5': [{ phrase: 'did not know...', tone: 'danger' }],
  '8-0': [{ phrase: 'never', tone: 'danger' }],
  '8-1': [{ phrase: 'same name', tone: 'danger' }],
  '8-3': [{ phrase: 'seven... four... nine...', tone: 'cyan' }],
  '8-4': [{ phrase: 'key', tone: 'cyan' }],
}

export const FINAL_SCREEN_LINES = [
  'SIGNAL LOST 03:17:42 UTC',
  'TRANSMISSION 1 OF 7 RECOVERED',
  'FRAGMENT SAVED: 7 / 4 / 9',
  'PROCEED TO DECODE',
]
