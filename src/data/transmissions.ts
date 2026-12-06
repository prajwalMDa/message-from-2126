export type BotId = 'vector' | 'lyra'

export interface BotProfile {
  id: BotId
  callsign: string
  genderLabel: string
  personality: string
  domains: string[]
  accentHex: string
  logRange: string
  introSpeech: string
  hoverSpeech: string
  summary: string
}

export interface FollowUpQA {
  question: string
  answerSpeech: string
}

export interface TransmissionFile {
  id: string
  code: string
  title: string
  domain: 'TECHNOLOGY' | 'SPACE' | 'SCIENCE' | 'ENVIRONMENT' | 'HEALTH' | 'SOCIETY'
  botId: BotId
  yearMilestone: string
  integrity: number
  keyMetric: string
  speechScript: string
  dossierBody: string
  followUps: FollowUpQA[]
}

export const BOTS: Record<BotId, BotProfile> = {
  vector: {
    id: 'vector',
    callsign: 'VECTOR-2126',
    genderLabel: 'MALE // DIRECT & PRECISE',
    personality: 'Direct, analytical, zero fluff. Delivers hard technical telemetry from 2126.',
    domains: ['Technology', 'Space', 'Science'],
    accentHex: '#00F0B5',
    logRange: 'FILES 01–10',
    introSpeech:
      'Carrier locked. I am Vector, archival relay node in 2126. Open any technology, space, or science folder above and I will transmit the exact breakthrough.',
    hoverSpeech:
      "Hello. My name is Vector. I'm a technology and space specialist from 2126. I'll show you how the machines, energy and space travel of your future were built.",
    summary:
      'Covers solid-state batteries, instant translation, light compute, compact fusion, robotic homes, explainable AI, orbital rings, Mars colonies, interstellar probes, and this signal.',
  },
  lyra: {
    id: 'lyra',
    callsign: 'LYRA-2126',
    genderLabel: 'FEMALE // CALM & WARM',
    personality: 'Calm, empathetic, human-centered. Explains how life, health, and Earth recovered.',
    domains: ['Environment', 'Health', 'Society'],
    accentHex: '#FF9F43',
    logRange: 'FILES 11–20',
    introSpeech:
      'Hello, 2026. I am Lyra. I know the future can look heavy from where you are standing. Select any environment, health, or society file and let me show you what survived.',
    hoverSpeech:
      "Hi. My name is Lyra. I'm a nature, health and society specialist from 2126. I'll tell you how the planet healed and how people learned to live together.",
    summary:
      'Covers peak pollution, the four-day week, restored coral reefs, early cancer screening, breathing cities, tailored medicine, shared rivers, healthy aging, open democracy, and why 2026 matters.',
  },
}

export const TRANSMISSION_FILES: TransmissionFile[] = [
  {
    id: 'vector-01',
    code: '2126-01',
    title: 'Solid-State Batteries',
    domain: 'TECHNOLOGY',
    botId: 'vector',
    yearMilestone: '2034',
    integrity: 98,
    keyMetric: '10X ENERGY DENSITY',
    speechScript:
      'File 2126-01 verified. In 2034, batteries jumped tenfold across everything—phones, electric vehicles, tools, and home storage. Charging became an occasional habit instead of a daily chore.',
    dossierBody:
      'Solid-state high-density anodes scaled into consumer cells in 2034, collapsing daily charging anxiety and cutting electric-vehicle manufacturing costs below combustion vehicles.',
    followUps: [
      {
        question: 'Why tell 2026 now?',
        answerSpeech: "Because you're close. Better batteries are your biggest early win.",
      },
      {
        question: 'What else did it change?',
        answerSpeech: 'Electric cars got cheap, and the air in cities got cleaner.',
      },
    ],
  },
  {
    id: 'vector-02',
    code: '2126-02',
    title: 'Every Language, Instantly',
    domain: 'TECHNOLOGY',
    botId: 'vector',
    yearMilestone: '2041',
    integrity: 97,
    keyMetric: 'ZERO-LAG SPEECH BRIDGE',
    speechScript:
      'File 2126-02 verified. By 2041, small earpieces translated speech as people talked. A farmer in India could joke with a shopkeeper in Brazil. Language stopped being a wall.',
    dossierBody:
      'Low-power acoustic translation earbuds preserved tone, idiom, and humor in live conversation across every human dialect.',
    followUps: [
      {
        question: 'Did people stop learning languages?',
        answerSpeech: 'No. They learned them for love, not for need.',
      },
      {
        question: 'Did it fix misunderstandings?',
        answerSpeech: 'Most of them. Not all. People are still people.',
      },
    ],
  },
  {
    id: 'vector-03',
    code: '2126-03',
    title: 'Computers Powered by Light',
    domain: 'TECHNOLOGY',
    botId: 'vector',
    yearMilestone: '2049',
    integrity: 96,
    keyMetric: '99% LESS CHIP HEAT',
    speechScript:
      'File 2126-03 verified. In 2049, computers got too hot to get faster. So we changed how they think. Light carries the data now, not electricity. Same power, almost no heat.',
    dossierBody:
      'Photonic crystal logic replaced copper interconnects when thermal density stalled silicon scaling, reclaiming vast regional cooling energy.',
    followUps: [
      {
        question: 'Why does heat matter?',
        answerSpeech: 'Cooling computers used a huge share of your power. We stopped wasting it.',
      },
      {
        question: 'What can you do now?',
        answerSpeech: 'Back research into light-based chips early.',
      },
    ],
  },
  {
    id: 'vector-04',
    code: '2126-04',
    title: 'A Tiny Sun for Every City',
    domain: 'SCIENCE',
    botId: 'vector',
    yearMilestone: '2054',
    integrity: 95,
    keyMetric: 'LAST COAL PLANT: 2058',
    speechScript:
      'File 2126-04 verified. In 2054, we built a machine that copies how the Sun makes energy. One machine, the size of a truck, powers a whole town. No smoke. Almost no waste.',
    dossierBody:
      'Compact modular fusion reactors delivered clean municipal baseload power at neighborhood scale, ending coal and gas generation by 2058.',
    followUps: [
      {
        question: 'Why did it take so long?',
        answerSpeech: 'The idea worked early. Building it strong enough took decades.',
      },
      {
        question: 'Did it end coal and gas?',
        answerSpeech: 'Yes. The last coal plant closed in 2058.',
      },
    ],
  },
  {
    id: 'vector-05',
    code: '2126-05',
    title: 'Robots That Build Homes',
    domain: 'TECHNOLOGY',
    botId: 'vector',
    yearMilestone: '2063',
    integrity: 94,
    keyMetric: '72-HOUR HOME ASSEMBLY',
    speechScript:
      'File 2126-05 verified. By 2063, robot crews could build a house in three days. Homes became cheap and strong. Fewer families had to choose between rent and food.',
    dossierBody:
      'Autonomous structural fabrication teams eliminated hazardous site labor and slashed housing timelines while public policy ensured broad affordability.',
    followUps: [
      {
        question: 'Did robots take all the jobs?',
        answerSpeech: 'They took the dangerous ones. People moved to design and care work.',
      },
      {
        question: 'What was the hard part?',
        answerSpeech: 'Making sure the savings reached everyone, not just a few.',
      },
    ],
  },
  {
    id: 'vector-06',
    code: '2126-06',
    title: 'Machines That Explain Themselves',
    domain: 'SCIENCE',
    botId: 'vector',
    yearMilestone: '2071',
    integrity: 93,
    keyMetric: '100% AUDITABLE LOGIC',
    speechScript:
      "File 2126-06 verified. In 2071, we made a rule: any smart machine must explain its choices in plain words. If it can't explain, it can't decide. This rule kept us safe.",
    dossierBody:
      'Universal interpretability mandates forced critical autonomous systems to surface plain-language reasoning chains before executing high-stakes decisions.',
    followUps: [
      {
        question: 'Why is this urgent for 2026?',
        answerSpeech: 'Your rules are being written now. Write them early.',
      },
      {
        question: 'Did machines ever go wrong?',
        answerSpeech: 'Yes. But we could see why, so we fixed it fast.',
      },
    ],
  },
  {
    id: 'vector-07',
    code: '2126-07',
    title: 'The Cable to Space',
    domain: 'SPACE',
    botId: 'vector',
    yearMilestone: '2078',
    integrity: 92,
    keyMetric: '40,000 ORBITAL RESIDENTS',
    speechScript:
      'File 2126-07 verified. In 2078, we finished a giant ring around Earth, with cables to the ground. Sending goods to space now costs less than a train ticket. Space became ordinary.',
    dossierBody:
      'An equatorial orbital ring linked by tethered climbers made low Earth orbit routine for zero-gravity medicine and ultra-pure materials manufacturing.',
    followUps: [
      {
        question: 'Do people live in space?',
        answerSpeech: 'About 40,000 do. Most still prefer Earth.',
      },
      {
        question: 'What do we make up there?',
        answerSpeech: "Perfect materials and medicines that can't be made on the ground.",
      },
    ],
  },
  {
    id: 'vector-08',
    code: '2126-08',
    title: 'Homes on Mars',
    domain: 'SPACE',
    botId: 'vector',
    yearMilestone: '2094',
    integrity: 91,
    keyMetric: 'SUB-SURFACE MARS CITIES',
    speechScript:
      "File 2126-08 verified. In 2094, the first families moved to Mars for good. Their kids were born there. They have never felt rain, and they're curious about it. We sent them a rain video.",
    dossierBody:
      'Radiation-shielded lava-tube settlements transitioned Mars outposts into permanent multi-generational communities—sharpening humanity’s gratitude for Earth.',
    followUps: [
      {
        question: 'Is it safe?',
        answerSpeech: 'Safer every year. Their homes are built under the surface.',
      },
      {
        question: 'What did we learn?',
        answerSpeech: 'That Earth is easy to take for granted.',
      },
    ],
  },
  {
    id: 'vector-09',
    code: '2126-09',
    title: 'A Picture From Another Star',
    domain: 'SPACE',
    botId: 'vector',
    yearMilestone: '2114',
    integrity: 89,
    keyMetric: '4-YEAR LIGHT RETURN',
    speechScript:
      'File 2126-09 verified. Our tiny light-sail ships reached the nearest star in 2110. The photo took four years to reach us. It shows clouds and a coastline. No city lights. We are still listening.',
    dossierBody:
      'Interstellar light-sail probes transmitted the first close-range exoplanet coastline image from four light-years away, confirming liquid oceans and clouds.',
    followUps: [
      {
        question: 'Is there life there?',
        answerSpeech: 'Maybe tiny life. Nothing that talks back. Yet.',
      },
      {
        question: 'Why does it matter?',
        answerSpeech: 'It shows the universe is bigger than our questions.',
      },
    ],
  },
  {
    id: 'vector-10',
    code: '2126-10',
    title: 'How This Message Reached You',
    domain: 'TECHNOLOGY',
    botId: 'vector',
    yearMilestone: '2126',
    integrity: 86,
    keyMetric: 'KEY FRAGMENT: CHRO · 86%',
    speechScript:
      "Final file verified. This is how we reached you. We opened a tiny gap between our years. It uses a city's power for one second per message. We chose each word carefully. Please do the same.",
    dossierBody:
      'Cross-century phase bridge transmission requiring gigawatt-scale city bursts per second. Carrier signal holds at 86% probability lock pending 2026 choices.',
    followUps: [
      {
        question: 'Can we reply?',
        answerSpeech: 'Not yet. Right now, your reply is what you build and choose.',
      },
      {
        question: 'Is this our future?',
        answerSpeech: "We can't be sure. That's why the signal is only 86%.",
      },
    ],
  },
  {
    id: 'lyra-01',
    code: '2126-11',
    title: 'The Year Pollution Peaked',
    domain: 'ENVIRONMENT',
    botId: 'lyra',
    yearMilestone: '2031',
    integrity: 98,
    keyMetric: '2031 GLOBAL EMISSIONS PEAK',
    speechScript:
      "File 2126-11 verified. In 2031, the world's pollution finally stopped growing. No single hero did it. Cheaper clean energy, better buses, and millions of small choices did. Small choices add up. Remember that.",
    dossierBody:
      'Clean solar, grid storage, and electric transit crossed cost parity in 2031, flattening cumulative emissions before planetary tipping thresholds.',
    followUps: [
      {
        question: 'What mattered most?',
        answerSpeech: 'Making the clean choice the cheaper choice.',
      },
      {
        question: 'Was it too late?',
        answerSpeech: 'Not for everything. It was just early enough.',
      },
    ],
  },
  {
    id: 'lyra-02',
    code: '2126-12',
    title: 'The Four-Day Week',
    domain: 'SOCIETY',
    botId: 'lyra',
    yearMilestone: '2038',
    integrity: 97,
    keyMetric: '32-HOUR FULL-PAY WEEK',
    speechScript:
      'File 2126-12 verified. In 2038, most countries moved to a four-day work week. People were happier and got just as much done. Families ate dinner together again. Rest was never the enemy of work.',
    dossierBody:
      'Productivity automation dividends funded a four-day civic standard across major economies, restoring household time and neighborhood life.',
    followUps: [
      {
        question: 'Did everyone get it?',
        answerSpeech: 'Not at first. It took years to reach every job.',
      },
      {
        question: 'What changed most?',
        answerSpeech: 'People had time to be neighbours again.',
      },
    ],
  },
  {
    id: 'lyra-03',
    code: '2126-13',
    title: 'Bringing Back the Reefs',
    domain: 'ENVIRONMENT',
    botId: 'lyra',
    yearMilestone: '2044',
    integrity: 96,
    keyMetric: 'THERMAL-RESILIENT REEF RESTORE',
    speechScript:
      "File 2126-13 verified. In 2044, we replanted coral reefs using corals that handle warm water. They're half their old size now, alive and growing. Some species are gone forever. We saved the rest. Both things are true.",
    dossierBody:
      'Assisted-evolution coral nurseries seeded coastal sanctuaries with heat-tolerant symbionts, preserving vital fisheries and shorelines.',
    followUps: [
      {
        question: 'Can you still save reefs in 2026?',
        answerSpeech: 'Yes. Protecting them now is easier than rebuilding later.',
      },
      {
        question: 'Why does it matter?',
        answerSpeech: 'Millions of people and sea animals depend on them.',
      },
    ],
  },
  {
    id: 'lyra-04',
    code: '2126-14',
    title: 'Cancer Caught Early',
    domain: 'HEALTH',
    botId: 'lyra',
    yearMilestone: '2052',
    integrity: 95,
    keyMetric: '94% STAGE-ONE DETECTION',
    speechScript:
      'File 2126-14 verified. By 2052, a simple blood test could spot cancer years before symptoms. Most cases are treated early now. The fear faded within one generation. Checking early did more than any miracle cure.',
    dossierBody:
      'Inexpensive liquid biopsies integrated into routine annual check-ups transformed late-stage oncology into rapid early intervention.',
    followUps: [
      {
        question: 'Is cancer gone?',
        answerSpeech: 'No. But it rarely takes people away now.',
      },
      {
        question: 'What started it?',
        answerSpeech: 'Cheap, routine check-ups that everyone could afford.',
      },
    ],
  },
  {
    id: 'lyra-05',
    code: '2126-15',
    title: 'Cities That Breathe',
    domain: 'ENVIRONMENT',
    botId: 'lyra',
    yearMilestone: '2059',
    integrity: 94,
    keyMetric: '-2.4°C URBAN COOLING',
    speechScript:
      "File 2126-15 verified. By 2059, cities were full of trees, rooftop gardens and quiet streets. Few cars. Cleaner air. Summers felt cooler. Children play outside again, and nobody thinks that's special anymore.",
    dossierBody:
      'Dense urban canopy corridors, shaded transit boulevards, and permeable green rooftops lowered respiratory illness and summer heat domes.',
    followUps: [
      {
        question: 'Did it cost a lot?',
        answerSpeech: 'Less than the hospital bills from dirty air.',
      },
      {
        question: 'Where did it begin?',
        answerSpeech: 'A few brave cities that tried it first.',
      },
    ],
  },
  {
    id: 'lyra-06',
    code: '2126-16',
    title: 'Medicine Made Just for You',
    domain: 'HEALTH',
    botId: 'lyra',
    yearMilestone: '2067',
    integrity: 93,
    keyMetric: 'INDIVIDUAL BIO-DOSING',
    speechScript:
      "File 2126-16 verified. In 2067, doctors began making medicine to fit each person's body. Fewer side effects. Fewer wrong guesses. Being treated as an individual stopped being a luxury and became normal.",
    dossierBody:
      'Encrypted personal metabolic profiles and modular pharmacy synthesis replaced trial-and-error prescribing with body-specific therapies.',
    followUps: [
      {
        question: 'Is it expensive?',
        answerSpeech: "It was at first. Now it's as common as a vaccine.",
      },
      {
        question: "What's the catch?",
        answerSpeech: 'Your health data must stay private. We learned to protect it.',
      },
    ],
  },
  {
    id: 'lyra-07',
    code: '2126-17',
    title: 'Shared Rivers, Shared Rules',
    domain: 'SOCIETY',
    botId: 'lyra',
    yearMilestone: '2075',
    integrity: 92,
    keyMetric: '100% WATERSHED TELEMETRY',
    speechScript:
      "File 2126-17 verified. After the water shortages of the 2040s, countries agreed to share rivers openly. Everyone could see how much water was used. Cooperation wasn't about being kind. It was cheaper than fighting.",
    dossierBody:
      'Real-time public satellite hydrology ledgers made cross-border basin quotas verifiable and ended decades of transboundary water disputes.',
    followUps: [
      {
        question: 'Did it end all conflict?',
        answerSpeech: 'No. But it ended the water fights.',
      },
      {
        question: 'What made it work?',
        answerSpeech: 'Open information. Nobody could hide.',
      },
    ],
  },
  {
    id: 'lyra-08',
    code: '2126-18',
    title: 'Healthy for Longer',
    domain: 'HEALTH',
    botId: 'lyra',
    yearMilestone: '2089',
    integrity: 91,
    keyMetric: '+10 ACTIVE HEALTHSPAN YRS',
    speechScript:
      'File 2126-18 verified. By 2089, people lived about ten years longer, and stayed healthy for most of it. Grandparents climb hills with their grandchildren. The goal was never just more years. It was better ones.',
    dossierBody:
      'Preventive diagnostics, cleaner urban air, and metabolic nutrition extended vigorous mobility well into the ninth and tenth decades of life.',
    followUps: [
      {
        question: 'Do people still get old?',
        answerSpeech: 'Yes. Just later, and more gently.',
      },
      {
        question: 'What helped most?',
        answerSpeech: 'Clean air, good food, and finding problems early.',
      },
    ],
  },
  {
    id: 'lyra-09',
    code: '2126-19',
    title: 'Everyone Has a Voice',
    domain: 'SOCIETY',
    botId: 'lyra',
    yearMilestone: '2104',
    integrity: 90,
    keyMetric: 'VERIFIED CIVIC DELIBERATION',
    speechScript:
      "File 2126-19 verified. By 2104, anyone could join big decisions through simple online voting and open talks. It's slower sometimes. It's not perfect. But people trust choices they helped make.",
    dossierBody:
      'Structured digital citizen assemblies and transparent local ballots rebuilt durable institutional legitimacy without stripping away human debate.',
    followUps: [
      {
        question: 'Did it fix politics?',
        answerSpeech: 'It made it harder to hide and easier to join.',
      },
      {
        question: 'What was hard?',
        answerSpeech: 'Teaching people to disagree kindly.',
      },
    ],
  },
  {
    id: 'lyra-10',
    code: '2126-20',
    title: 'Why We Called 2026',
    domain: 'SOCIETY',
    botId: 'lyra',
    yearMilestone: '2126',
    integrity: 89,
    keyMetric: 'KEY SUFFIX: NO26 · 89%',
    speechScript:
      'Final file verified. We chose 2026 because your future is still wide open. What you decide in the next few years changes everything for us. We are not asking you to be heroes. We are asking you to be early.',
    dossierBody:
      'Final message from the 2126 Coalition Observatory. Carrier passkey suffix: NO26 (Full decode key: CHRONO26).',
    followUps: [
      {
        question: 'Which choices matter most?',
        answerSpeech: 'Clean energy, protecting the oceans, and caring for each other.',
      },
      {
        question: 'Will it be okay?',
        answerSpeech: "In many versions of the future, yes. We're writing to make yours one of them.",
      },
    ],
  },
]
