import { type DiscoveryStageId } from './discoveryStages'

export interface InventionTechItem {
  name: string
  mechanism: string
  metric: string
}

export interface InventionSpecItem {
  label: string
  value: string
}

export interface InventionStepItem {
  step: string
  title: string
  detail: string
}

export interface InventionComparisonItem {
  metric: string
  legacy2026: string
  breakthrough: string
  gain: string
}

export interface InventionAngleClip {
  viewLabel: string
  callout: string
  dimensions: string
  imageSrc?: string
  focusX: number
  focusY: number
  zoom: number
}

export interface InventionDoc {
  id: DiscoveryStageId
  docCode: string
  pdfPath: string
  fileName: string
  classification: string
  subtitle: string
  overview: string
  whyRequired: string
  operatingSteps: InventionStepItem[]
  legacyComparison: InventionComparisonItem[]
  technologies: InventionTechItem[]
  specs: InventionSpecItem[]
  materialsAndSafety: string
  societalImpact: string
  angles: InventionAngleClip[]
}

export const INVENTION_DOCS_BY_ID: Record<DiscoveryStageId, InventionDoc> = {
  battery: {
    id: 'battery',
    docCode: 'ARC-2034-01',
    pdfPath: '/docs/2034-solid-state-batteries.pdf',
    fileName: '2034-solid-state-batteries.pdf',
    classification: '2126 TECHNICAL ARCHIVE // ENERGY STORAGE',
    subtitle: 'Ten-fold solid-state energy cells across consumer electronics, vehicles, aviation, and home grids.',
    overview:
      'In 2034, solid-state sulfur-silicon cells replaced liquid lithium-ion electrolytes across everyday devices, electric vehicles, industrial tools, and neighborhood energy packs. Removing flammable liquid solvents let energy density jump roughly tenfold without increasing weight or thermal runaway risk.',
    whyRequired:
      'Early clean tech stalled on battery limits: phones required daily cords, EVs needed oversized heavy packs mined at steep environmental cost, and grids struggled to store solar power overnight. Cracking solid ceramic ion transport turned electricity into effortless portable infrastructure.',
    operatingSteps: [
      { step: '01 / CHARGE INJECTION', title: 'Fast Ion Migration', detail: 'High-voltage pulse drives lithium ions smoothly across the solid ceramic barrier in under 5 minutes without plating metal needles.' },
      { step: '02 / LATTICE STORAGE', title: '3D Silicon-Sulfur Bond', detail: 'Ions settle inside a sponge-like porous silicon-sulfur host lattice that expands inward into pre-engineered micro-voids.' },
      { step: '03 / THERMAL DELIVERY', title: 'Lossless Discharge', detail: 'Phase-change shell dissipates surge heat passively while optical sensors maintain steady voltage from -40°C to +85°C.' },
    ],
    legacyComparison: [
      { metric: 'Gravimetric Density', legacy2026: '260 Wh/kg (Li-Ion)', breakthrough: '1,450 Wh/kg (Solid)', gain: '5.6x Lighter Packs' },
      { metric: '10–80% Fast Charge', legacy2026: '28–45 Minutes', breakthrough: '4.5 Minutes Ambient', gain: '8x Quicker Refill' },
      { metric: 'Useful Lifespan', legacy2026: '1,000 Cycles (~3 yrs)', breakthrough: '12,000 Cycles (30+ yrs)', gain: '12x Durability' },
      { metric: 'Thermal Fire Risk', legacy2026: 'Flammable Liquid Solvent', breakthrough: 'Zero Combustion Ceramic', gain: '100% Non-Flammable' },
    ],
    technologies: [
      {
        name: 'Zero-Dendrite Ceramic Separator',
        mechanism: 'Sintered oxide glass-ceramic membrane blocks metallic lithium filaments even under extreme 8C rapid charging.',
        metric: '0 DENDRITE SHORTS // 12,000 CYCLES',
      },
      {
        name: '3D Porous Silicon-Sulfur Matrix',
        mechanism: 'Self-breathing nanostructured anode absorbs 300% volumetric strain internally without cracking or delamination.',
        metric: '1,450 WH/KG GRAVIMETRIC',
      },
      {
        name: 'Passive Phase-Change Ceramic Shell',
        mechanism: 'Micro-encapsulated thermal lattice absorbs surge energy evenly across the white outer sleeve without external fans.',
        metric: '-40°C TO +85°C SAFE WINDOW',
      },
      {
        name: 'Optical State-of-Charge Bus',
        mechanism: 'Solid-state photonic indicator monitors true internal impedance with zero parasitic standby battery drain.',
        metric: '<0.1% MONTHLY SELF-DISCHARGE',
      },
    ],
    specs: [
      { label: 'SPECIFIC ENERGY', value: '1,450 Wh/kg (Cell Level)' },
      { label: 'VOLUMETRIC DENSITY', value: '3,100 Wh/L Compact Form' },
      { label: 'CYCLE LIFETIME', value: '12,000 Full Cycles (<5% Loss)' },
      { label: 'FAST RECHARGE (10–80%)', value: '4.5 Minutes Ambient Air' },
      { label: 'ELECTROLYTE ARCHITECTURE', value: 'Non-Flammable Oxide Ceramic' },
      { label: 'CRITICAL MINERALS', value: 'Cobalt-Free / 0% Nickel Mining' },
      { label: 'RECYCLING RECOVERY', value: '99.2% Aqueous Reclamation' },
      { label: 'SELF-DISCHARGE RATE', value: '0.08% Per Month Standby' },
    ],
    materialsAndSafety:
      'Built entirely without cobalt or flammable organic carbonate solvents. Outer housing combines sintered alumina-zirconia ceramic with recyclable brushed aluminum terminals, passing puncture, crush, and 250°C furnace tests with zero ignition or toxic off-gassing.',
    societalImpact:
      'Electric passenger cars reached 1,200 km range at lower cost than gas vehicles by 2036, electric regional aircraft replaced short-haul jets, and millions of homes buffered solar rooftops cleanly without diesel generators.',
    angles: [
      { viewLabel: 'ANGLE 01 // 90° SIDE PROFILE', callout: 'Brushed fluted crown, ceramic wall & vertical mint telemetry strip profile', dimensions: 'H 92 mm SIDE', imageSrc: '/images/discoveries/angles/battery-side.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 02 // TOP OVERHEAD TERMINAL', callout: 'Zenithal brushed cap, pressure relief vents & concentric mint contact halo', dimensions: 'Ø 24 mm TOP', imageSrc: '/images/discoveries/angles/battery-top.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 03 // INTERNAL LAYERED CUTAWAY', callout: 'Sectioned oxide ceramic separator sheets, silicon-sulfur core & mint bus bar', dimensions: '84 LAYERS // CORE', imageSrc: '/images/discoveries/angles/battery-cutaway.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 04 // PRIMARY STUDIO ELEVATION', callout: 'Complete sealed solid-state unit on hydro-damped obsidian test surface', dimensions: 'H 92 × Ø 24 mm', imageSrc: '/images/discoveries/2034-battery.jpg', focusX: 50, focusY: 50, zoom: 1 },
    ],
  },
  earthRing: {
    id: 'earthRing',
    docCode: 'ARC-2078-06',
    pdfPath: '/docs/2078-the-ring-around-earth.pdf',
    fileName: '2078-the-ring-around-earth.pdf',
    classification: '2126 TECHNICAL ARCHIVE // ORBITAL INFRASTRUCTURE',
    subtitle: 'Active-equilibrium orbital launch ring cutting space cargo costs to $4 per kilogram.',
    overview:
      'Completed in 2078, the equatorial orbital ring uses a superconducting rotor spinning faster than orbital velocity inside an evacuated sheath to hold a stationary highway 120 km above Earth. Elevator tethers and electric maglev carriages ride it straight into orbit cleanly.',
    whyRequired:
      'Chemical rockets discard 90% of launch mass hauling fuel against gravity and scar the upper atmosphere with soot. Moving heavy solar arrays, asteroid mining rigs, and Mars colony hardware into space required a reusable electric railway.',
    operatingSteps: [
      { step: '01 / DYNAMIC SUPPORT', title: 'Super-Orbital Rotor Loop', detail: 'Inside an evacuated tube, a continuous metallic rotor spins at 9.4 km/s; magnetic downward deflection holds the outer track aloft.' },
      { step: '02 / SKY ELEVATOR', title: 'Tether Climb to 120 km', detail: 'Cargo pods climb vertical carbon-nanotube tethers powered cleanly by ground solar and fusion grids up to stationary docking stations.' },
      { step: '03 / MAGLEV LAUNCH', title: '2.8G Track Acceleration', detail: 'Linear induction motors accelerate capsules smoothly along the ring to orbital or escape speed before magnetic release.' },
    ],
    legacyComparison: [
      { metric: 'Cost per kg to Orbit', legacy2026: '$1,500–$3,000 / kg', breakthrough: '$4 / kg Electric Tariff', gain: '500x Cheaper Access' },
      { metric: 'Rocket Propellant Burn', legacy2026: '4,000+ Tons Fuel / Flight', breakthrough: '0 Tons Chemical Exhaust', gain: '100% Zero Emissions' },
      { metric: 'Cargo G-Load Stress', legacy2026: '4.5–6G Violent Vibration', breakthrough: '2.8G Smooth Maglev', gain: 'Fragile Optics Safe' },
      { metric: 'Annual Orbit Payload', legacy2026: '~2,500 Tons / Year', breakthrough: '17,500,000 Tons / Year', gain: '7,000x Throughput' },
    ],
    technologies: [
      {
        name: 'Counter-Rotating Maglev Rotor',
        mechanism: 'Dual superconducting iron-composite rings spin in opposite directions inside magnetic vacuum bearings for net-zero torque.',
        metric: '9.4 KM/S ROTOR VELOCITY',
      },
      {
        name: 'Linear Induction Acceleration Track',
        mechanism: 'Stationary outer deck accelerates freight pods smoothly using regenerative braking energy recovered from returning craft.',
        metric: '2.8G SMOOTH ACCELERATION',
      },
      {
        name: 'Dynamic Boron-Nitride Tethers',
        mechanism: 'High-tensile woven tethers drop from orbital stations to upper-stratosphere hubs without touching ground weather zones.',
        metric: '88% GRID-TO-ORBIT EFFICIENCY',
      },
      {
        name: 'Standardized Ceramic Transit Pods',
        mechanism: 'Pressurized modular capsules lock directly onto the mint optical guideway for seamless passenger or bulk freight routing.',
        metric: '420 PODS // 24-HOUR LOOP',
      },
    ],
    specs: [
      { label: 'ORBITAL DECK ALTITUDE', value: '120 km (Thermosphere Shelf)' },
      { label: 'CARGO DELIVERY TARIFF', value: '$4 / kg to Low Earth Orbit' },
      { label: 'DAILY FREIGHT CAPACITY', value: '48,000 Metric Tons / Day' },
      { label: 'ACCELERATION CORRIDOR', value: '2,400 km Linear Maglev' },
      { label: 'PASSENGER TRANSIT TIME', value: '18 Minutes Surface to Orbit' },
      { label: 'RECOVERED DESCENT ENERGY', value: '74% Regenerative Capture' },
      { label: 'PRIMARY CASING ALLOY', value: 'Boron-Nitride Carbon Composite' },
      { label: 'DEBRIS DEFLECTION', value: 'Active Phased Laser Sweepers' },
    ],
    materialsAndSafety:
      'Segmented vacuum bulkhead valves seal automatically within 4 milliseconds if a micrometeoroid pierces a bay, preventing pressure loss while ground stations rebalance rotor current seamlessly via optical telemetry.',
    societalImpact:
      'Turned space from a billion-dollar government project into everyday civil infrastructure—enabling space-based manufacturing, clean zero-gravity pharmaceuticals, orbital sun-shades during heatwaves, and permanent Mars supply fleets.',
    angles: [
      { viewLabel: 'ANGLE 01 // EYE-LEVEL SHUTTLE PROFILE', callout: 'Ceramic freight shuttle gliding cleanly over glowing mint linear maglev groove', dimensions: '2.8G TRACK', imageSrc: '/images/discoveries/angles/earthRing-side.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 02 // POLAR TOP-DOWN VIEW', callout: 'Full 360° planetary orbital ring and spaced transit nodes around North Pole', dimensions: 'R 6,498 km', imageSrc: '/images/discoveries/angles/earthRing-top.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 03 // RING DECK CUTAWAY SECTION', callout: 'Twin evacuated superconducting rotor tubes flanking central cargo maglev bay', dimensions: 'ROTOR + BAY', imageSrc: '/images/discoveries/angles/earthRing-cutaway.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 04 // EQUATORIAL ORBITAL HORIZON', callout: 'Tilted 14° brushed aluminum launch ring above sunlit dark planetary horizon', dimensions: 'ALT 120 km', imageSrc: '/images/discoveries/2078-earth-ring.jpg', focusX: 50, focusY: 50, zoom: 1 },
    ],
  },
  tinySun: {
    id: 'tinySun',
    docCode: 'ARC-2054-03',
    pdfPath: '/docs/2054-a-tiny-sun-for-every-town.pdf',
    fileName: '2054-a-tiny-sun-for-every-town.pdf',
    classification: '2126 TECHNICAL ARCHIVE // COMPACT FUSION POWER',
    subtitle: 'Truck-sized high-field fusion core generating 420 MW of clean 24/7 municipal electricity.',
    overview:
      'In 2054, ultra-dense superconducting tape shrank nuclear fusion from towering experimental labs into factory-built containerized units. One truck-sized core fuses hydrogen from ordinary water inside magnetic fields to power an entire town continuously with zero smoke.',
    whyRequired:
      'Solar panels pause at night and dip during winter storms, while clean desalination, vertical farming, and photonic compute centers demanded relentless 24/7 electricity without burning coal or leaving long-lived nuclear fission waste.',
    operatingSteps: [
      { step: '01 / FUEL INJECTION', title: 'Water-Derived Hydrogen', detail: 'Pellets of deuterium and helium-3 extracted from ocean water inject into the vacuum chamber at 100 Hz.' },
      { step: '02 / MAGNETIC SQUEEZE', title: '28-Tesla Stellar Core', detail: 'Superconducting octagonal coils compress plasma cleanly away from walls so atomic nuclei fuse like the core of the Sun.' },
      { step: '03 / DIRECT CAPTURE', title: 'Coil Power & Town Heat', detail: 'High-energy charged particles induce electric current directly in surrounding pickup windings with minimal moving turbines.' },
    ],
    legacyComparison: [
      { metric: 'Plant Physical Size', legacy2026: '2.5 km² Coal / Reactor Site', breakthrough: '12.4 m × 4.2 m Truck Unit', gain: '99% Less Land Used' },
      { metric: 'Annual Carbon & Smoke', legacy2026: '3.2 Million Tons CO₂/yr', breakthrough: 'Zero Carbon / Zero Smoke', gain: '100% Clean Exhaust' },
      { metric: 'Radioactive Waste', legacy2026: '10,000-Year Spent Rods', breakthrough: 'Inert Helium Gas Only', gain: 'Zero High-Level Waste' },
      { metric: 'Weather Dependency', legacy2026: 'Drops at Night / Clouds', breakthrough: '99.7% All-Weather Uptime', gain: 'True 24/7 Baseload' },
    ],
    technologies: [
      {
        name: 'High-Field REBCO Octagonal Gimbal',
        mechanism: 'Rare-earth barium copper oxide coils reach 28 Tesla field strength inside compact ceramic structural cages.',
        metric: '28 TESLA CONFINEMENT FIELD',
      },
      {
        name: 'Direct Inductive Energy Capture',
        mechanism: 'Charged fusion ions induce usable AC/DC grid current directly across nested copper-graphene pickup drums.',
        metric: '64% NET DIRECT EFFICIENCY',
      },
      {
        name: 'Radial Ceramic-Aluminum Heat Fins',
        mechanism: 'Side cooling drums capture residual warmth smoothly to power municipal district heating and water desalination.',
        metric: 'ZERO THERMAL POLLUTION',
      },
      {
        name: 'Optical Plasma Equilibrium Control',
        mechanism: 'Microsecond spectroscopy predicts and cancels plasma turbulence long before it can touch inner walls.',
        metric: '10 µS FEEDBACK LOOP',
      },
    ],
    specs: [
      { label: 'NET ELECTRIC OUTPUT', value: '420 MW Continuous Municipal' },
      { label: 'FOOTPRINT ENVELOPE', value: '12.4 m × 4.2 m Truck Skid' },
      { label: 'PRIMARY FUEL MIX', value: 'Deuterium + Helium-3 (Water)' },
      { label: 'ANNUAL FUEL CONSUMPTION', value: '180 Grams Per Year' },
      { label: 'BYPRODUCT EMISSIONS', value: 'Pure Breathable Helium Only' },
      { label: 'GRID RELIABILITY UPTIME', value: '99.7% Continuous Baseload' },
      { label: 'MELTDOWN PROBABILITY', value: 'Physically Impossible (Self-Quench)' },
      { label: 'HOUSING ARMOR', value: 'Stepped Matte Ceramic + Boron' },
    ],
    materialsAndSafety:
      'Fusion cannot run away or melt down: any power interruption or breach immediately expands and cools the tiny pinch of plasma below ignition temperature in under 3 milliseconds, leaving zero hazardous waste behind.',
    societalImpact:
      'Decarbonized heavy steelmaking, green fertilizer production, and ocean desalination globally while eliminating coal air pollution across millions of urban neighborhoods.',
    angles: [
      { viewLabel: 'ANGLE 01 // 90° SIDE PROFILE', callout: 'Side containment window exposing brushed radial turbine fins & gimbal ring', dimensions: 'DEPTH 12.4 m', imageSrc: '/images/discoveries/angles/tinySun-side.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'ANGLE 02 // TOP OVERHEAD CRYOSTAT PLAN', callout: 'Zenithal symmetry across dual ceramic cooling drums & octagonal cryostat cap', dimensions: 'TOP PLAN VIEW', imageSrc: '/images/discoveries/angles/tinySun-top.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'DETAIL 03 // MAGNETIC PLASMA CORE', callout: 'Suspended glowing deuterium plasma orb centered inside octagonal gimbal cage', dimensions: 'CORE Ø 1.4 m', focusX: 48, focusY: 53, zoom: 2.4 },
      { viewLabel: 'ANGLE 04 // FRONT DUAL-DRUM ELEVATION', callout: 'Complete factory-modular fusion unit mounted over dark studio plinth', dimensions: '420 MW UNIT', imageSrc: '/images/discoveries/2054-tiny-sun.jpg', focusX: 50, focusY: 50, zoom: 1 },
    ],
  },
  lightChip: {
    id: 'lightChip',
    docCode: 'ARC-2049-04',
    pdfPath: '/docs/2049-computers-powered-by-light.pdf',
    fileName: '2049-computers-powered-by-light.pdf',
    classification: '2126 TECHNICAL ARCHIVE // PHOTONIC COMPUTING',
    subtitle: 'Silicon-nitride optical processors guiding laser pulses instead of heat-producing copper wires.',
    overview:
      'By 2049, copper electron interconnects hit an impassable heat limit. Optical chips broke through by routing ultra-short laser pulses through nano-etched crystal waveguides, multiplying speed while cutting cooling power by 99.4%.',
    whyRequired:
      'Conventional AI and scientific simulation clusters consumed entire municipal grids and millions of liters of freshwater daily just to keep melting silicon racks from throttling.',
    operatingSteps: [
      { step: '01 / LASER COMB SOURCE', title: '256-Color Micro-Emitter', detail: 'A single solid-state crystal emitter splits laser light into 256 non-interfering wavelengths inside the chip border.' },
      { step: '02 / PASSIVE WAVE MATH', title: 'Optical Interference Matrix', detail: 'As light waves cross tiny etched phase gates, matrix multiplication completes passively at light speed with near-zero resistance.' },
      { step: '03 / PHOTONIC READOUT', title: 'High-Bandwidth Bus Output', detail: 'Clean aluminum perimeter pins and optical fibers stream decoded answers directly onto standard motherboard racks.' },
    ],
    legacyComparison: [
      { metric: 'Thermal Power Draw', legacy2026: '1,200 W Liquid-Cooled GPU', breakthrough: '7.2 W Passive Ambient Die', gain: '99.4% Cooler Operation' },
      { metric: 'Clock & Data Speed', legacy2026: '~5 GHz Copper Bus Limit', breakthrough: '240 GHz Optical Waveguide', gain: '48x Faster Switching' },
      { metric: 'Parallel Channels', legacy2026: '1 Voltage Signal / Wire', breakthrough: '256 Laser Colors / Channel', gain: '256x Wire Density' },
      { metric: 'Data Center Water Use', legacy2026: 'Millions of Gallons / Day', breakthrough: 'Zero Evaporative Cooling', gain: 'Waterless Compute' },
    ],
    technologies: [
      {
        name: 'Silicon-Nitride Crystal Waveguides',
        mechanism: 'Atomic-smooth light corridors guide photons around tight die corners with virtually zero absorption heat.',
        metric: '1.2 PHZ MULTIPLEX BUS',
      },
      {
        name: 'Mach-Zehnder Phase Interferometers',
        mechanism: 'Passive optical crossings compute massive AI tensor dot-products during wave propagation itself.',
        metric: '-99.4% COOLING DRAW',
      },
      {
        name: 'Integrated Quantum-Dot Comb',
        mechanism: 'Generates 256 tightly locked laser frequencies inside one solid chamfered package lid without external optics.',
        metric: '256 WAVELENGTH BANDS',
      },
      {
        name: 'Hybrid Electro-Optical Edge Pins',
        mechanism: 'Brushed aluminum perimeter pins drop directly into existing server sockets while routing high-speed optics.',
        metric: '0.8 PJ / FLOP EFFICIENCY',
      },
    ],
    specs: [
      { label: 'PEAK TENSOR THROUGHPUT', value: '48 PetaFLOPS / Package' },
      { label: 'THERMAL DISSIPATION DROP', value: '-99.4% vs Silicon Copper' },
      { label: 'OPTICAL CLOCK FREQUENCY', value: '240 GHz Effective Gate' },
      { label: 'CHIP FOOTPRINT', value: '64 mm × 64 mm Ceramic Cap' },
      { label: 'WAVEGUIDE MULTIPLEXING', value: '256 Simultaneous Wavelengths' },
      { label: 'PASSIVE DIE TEMPERATURE', value: '31°C Room-Air Stable' },
      { label: 'PERIMETER INTERCONNECTS', value: '256 Brushed Edge Pins (0.4 mm)' },
      { label: 'WATER COOLING NEEDED', value: '0.0 Liters (Fanless Rack)' },
    ],
    materialsAndSafety:
      'Etched from abundant ultra-pure silicon-nitride and quartz substrates without rare toxic dopants, allowing chips to run silently in medical, space, and edge environments with multi-decade MTBF.',
    societalImpact:
      'Eliminated AI data center water waste, placed supercomputer-class molecular and climate modeling inside handheld diagnostic hardware, and made global real-time environmental monitoring cheap.',
    angles: [
      { viewLabel: 'ANGLE 01 // TOP-DOWN ORTHOGRAPHIC PINOUT', callout: 'Zenithal die view of four-quadrant mint waveguide loops & 256 perimeter pins', dimensions: '64 × 64 mm TOP', imageSrc: '/images/discoveries/angles/lightChip-top.jpg', focusX: 50, focusY: 50, zoom: 1 },
      { viewLabel: 'DETAIL 02 // PRECISION PERIMETER PINS', callout: 'Brushed aluminum gull-wing contact array spaced at 0.4 mm lead pitch', dimensions: '64 PINS / EDGE', focusX: 36, focusY: 75, zoom: 2.7 },
      { viewLabel: 'DETAIL 03 // CHAMFERED DIE SPREADER', callout: 'Matte anodized silicon cap housing quantum-dot comb emitter core', dimensions: '31°C PASSIVE', focusX: 49, focusY: 36, zoom: 2.2 },
      { viewLabel: 'ANGLE 04 // 3/4 PERSPECTIVE PROFILE', callout: 'Angled substrate silhouette resting cleanly on glossy obsidian mirror glass', dimensions: '48 PETAFLOPS', imageSrc: '/images/discoveries/2049-light-chip.jpg', focusX: 50, focusY: 50, zoom: 1 },
    ],
  },
  robotHome: {
    id: 'robotHome',
    docCode: 'ARC-2063-05',
    pdfPath: '/docs/2063-robot-built-homes.pdf',
    fileName: '2063-robot-built-homes.pdf',
    classification: '2126 TECHNICAL ARCHIVE // AUTONOMOUS ARCHITECTURE',
    subtitle: '72-hour autonomous robotic assembly of fireproof, energy-positive basalt-ceramic residences.',
    overview:
      'By 2063, coordinated four-unit robotic builder crews turned housing construction from an 11-month manual bottleneck into a 72-hour precision process. Factory-finished ceramic panels interlock with pre-plumbed utility spines and solar-active aluminum roofs.',
    whyRequired:
      'Severe housing shortages, rising construction labor costs, and climate disasters burning timber neighborhoods forced humanity to industrialize safe, affordable, zero-waste architecture.',
    operatingSteps: [
      { step: '01 / SITE & PLINTH', title: 'Laser-Leveled Pad', detail: 'Automated crawlers lay a damped elastomer foundation ring and utility hookup spine within the first 8 hours.' },
      { step: '02 / PANEL LOCK', title: 'Basalt-Ceramic Cassette Fit', detail: 'Twin gantry arms snap factory-insulated wall modules together at ±0.2 mm tolerance with flush triple-pane glass.' },
      { step: '03 / ROOF & POWER', title: 'Solar Seam Energization', detail: 'Standing-seam photovoltaic aluminum roof seals weather-tight on Day 3 while linking directly into home battery walls.' },
    ],
    legacyComparison: [
      { metric: 'Total Build Time', legacy2026: '9–14 Months On-Site', breakthrough: '72 Hours End-to-End', gain: '100x Faster Delivery' },
      { metric: 'Delivered Home Cost', legacy2026: 'Median Multi-Decade Debt', breakthrough: '-78% Per Sq. Meter Cost', gain: '4.5x More Affordable' },
      { metric: 'Site Landfill Waste', legacy2026: '3.5–5 Tons Offcut Scrap', breakthrough: '<0.5% Closed-Loop Offcut', gain: '98% Less Waste' },
      { metric: 'Wildfire & Seismic Life', legacy2026: '40–60 Yr Timber Frame', breakthrough: '150+ Yr Class A1 Ceramic', gain: 'Zero Flame Spread' },
    ],
    technologies: [
      {
        name: 'Basalt-Ceramic Aerogel Monocoque',
        mechanism: 'Melted volcanic stone skins enclose silica aerogel cores for 4x structural rigidity and passive desert/arctic insulation.',
        metric: 'R-48 ENVELOPE // 4X TIMBER',
      },
      {
        name: 'Laser-Swarm Robotic Alignment',
        mechanism: 'Four optical-guided assembly units verify plumb and structural gasket compression in real time.',
        metric: '±0.2 MM ASSEMBLY PRECISION',
      },
      {
        name: 'Pre-Routed Utility Wall Spine',
        mechanism: 'Water loops, optical fiber, and solid-state power buses snap together inside wall joints—zero drywall cutting.',
        metric: 'PLUG-AND-LOCK UTILITIES',
      },
      {
        name: 'Standing-Seam Solar Aluminum Roof',
        mechanism: 'Flush dark matte roof metal integrates high-efficiency tandem photovoltaic cells invisibly across the pitch.',
        metric: '14 KW INTEGRATED ROOF',
      },
    ],
    specs: [
      { label: 'TOTAL ON-SITE ASSEMBLY', value: '72 Hours (3 Days)' },
      { label: 'STRUCTURAL SERVICE LIFE', value: '150+ Years Minimal Care' },
      { label: 'NET ENERGY BALANCE', value: '+32% Annual Solar Surplus' },
      { label: 'CONSTRUCTION WASTE', value: '<0.5% Factory Recycled' },
      { label: 'FIRE & EARTHQUAKE GRADE', value: 'Class A1 Non-Combustible' },
      { label: 'THERMAL INSULATION VALUE', value: 'R-48 Vacuum Aerogel Core' },
      { label: 'FLOORPLAN ENVELOPE', value: '107 m² Modular Expandable' },
      { label: 'FOUNDATION INTERFACE', value: 'Recycled Carbon-Elastomer Plinth' },
    ],
    materialsAndSafety:
      'Constructed primarily from abundant basalt volcanic rock, recycled aluminum, and silica aerogel. Immune to termites, rot, mold, and wildfires while resisting 280 km/h cyclone gusts without roof uplift.',
    societalImpact:
      'Ended generational housing scarcity across rapidly growing cities, rebuilt flood and fire-hit towns in weeks instead of years, and slashed household utility bills to near zero.',
    angles: [
      { viewLabel: 'CLIP 01 // MINT THRESHOLD PORTICO', callout: 'Recessed entry aperture framed cleanly with luminous weatherproof LED seal', dimensions: 'W 1.8 m ENTRY', focusX: 37, focusY: 70, zoom: 2.5 },
      { viewLabel: 'CLIP 02 // STANDING-SEAM SOLAR ROOF', callout: 'Anodized charcoal aluminum pitched ribs embedded with seamless solar skin', dimensions: '14 KW OUTPUT', focusX: 52, focusY: 31, zoom: 2.4 },
      { viewLabel: 'CLIP 03 // FRAMELESS TRIPLE GLAZING', callout: 'Flush structural window cassette bridging warm interior directly into basalt skin', dimensions: 'R-48 ENVELOPE', focusX: 55, focusY: 62, zoom: 2.3 },
      { viewLabel: 'CLIP 04 // GABLE & MODULAR PANEL SEAM', callout: 'Millimeter-accurate robotic wall joints and cantilevered weather eave line', dimensions: '±0.2 MM FIT', focusX: 76, focusY: 52, zoom: 2.1 },
    ],
  },
  translator: {
    id: 'translator',
    docCode: 'ARC-2041-02',
    pdfPath: '/docs/2041-instant-translator.pdf',
    fileName: '2041-instant-translator.pdf',
    classification: '2126 TECHNICAL ARCHIVE // ACOUSTIC NEURAL BRIDGE',
    subtitle: 'Offline 4.2-gram ceramic acoustic earpiece translating 410 languages in 0.2 milliseconds.',
    overview:
      'Released in 2041, tiny local neural earpieces dissolved language walls face-to-face without smartphones or cloud servers. Predictive acoustic chips translated idioms, humor, and emotion smoothly in real time using the speaker’s natural vocal timbre.',
    whyRequired:
      'Phone translation apps forced awkward pauses, broken eye contact, cloud lag, and privacy exposure, locking billions out of international science, healthcare, and everyday cross-cultural friendship.',
    operatingSteps: [
      { step: '01 / VOICE ISOLATION', title: 'Beamforming Lock', detail: 'Directional ceramic vents and bone-conduction vibration isolate the person you are looking at cleanly over crowd noise.' },
      { step: '02 / LOCAL INFERENCE', title: 'Predictive Meaning Core', detail: 'An ultra-low-power neuromorphic wafer inside the 4.2 g shell predicts sentence intent mid-clause with 0.2 ms streaming delay.' },
      { step: '03 / TIMBRE SYNTHESIS', title: 'Natural Ear Delivery', detail: 'Balanced dual drivers gently mask the original voice while rendering fluent translation matched to their tone and warmth.' },
    ],
    legacyComparison: [
      { metric: 'Speech-to-Speech Lag', legacy2026: '1,800–4,000 ms (Cloud App)', breakthrough: '0.2 ms Edge Predictive', gain: '9,000x Lower Latency' },
      { metric: 'Internet Dependency', legacy2026: 'Needs Cellular / Cloud GPU', breakthrough: '100% Offline On-Ear Chip', gain: 'Works Anywhere' },
      { metric: 'Supported Dialects', legacy2026: '~65 Major Commercial', breakthrough: '410 Languages + Dialects', gain: 'Endangered Tongues Saved' },
      { metric: 'Voice Privacy', legacy2026: 'Audio Uploaded to Servers', breakthrough: 'Zero Bytes Leave Earpiece', gain: 'True Confidential Speech' },
    ],
    technologies: [
      {
        name: 'On-Chip Neuromorphic Audio Core',
        mechanism: 'Sparse optical-inspired weights process acoustic phonemes directly on-silicon at microwatt power.',
        metric: '0.2 MS STREAMING LATENCY',
      },
      {
        name: 'Beamforming Micro-Array & Bone Sensor',
        mechanism: 'Captures directional sound waves cleanly even inside subways, markets, or hospital emergency rooms.',
        metric: '-42 DB NOISE ISOLATION',
      },
      {
        name: 'Emotion & Timbre Preservation',
        mechanism: 'Retains pitch contour, whisper subtlety, laugh cadence, and pauses rather than flat robotic speech.',
        metric: '410 LANGUAGES OFFLINE',
      },
      {
        name: 'Solid-State Titanium Stem Cell',
        mechanism: 'Brushed acoustic stem houses both high-sensitivity dipole antenna and 7-day solid micro-battery.',
        metric: '168 HOURS PER CHARGE',
      },
    ],
    specs: [
      { label: 'TRANSLATION LATENCY', value: '0.2 Milliseconds Predictive' },
      { label: 'LANGUAGE CORPUS', value: '410 Spoken + Regional Dialects' },
      { label: 'CONNECTIVITY NEEDED', value: 'None (100% Offline Local)' },
      { label: 'UNIT MASS', value: '4.2 Grams Alumina Ceramic' },
      { label: 'BATTERY ENDURANCE', value: '7 Days Active Listening' },
      { label: 'NOISE REJECTION FLOOR', value: '-42 dB Dynamic Crowd Gate' },
      { label: 'OVERALL DIMENSIONS', value: 'H 28.4 × W 19.2 mm Shell' },
      { label: 'AUDIO DATA TELEMETRY', value: 'Zero Cloud Transmission' },
    ],
    materialsAndSafety:
      'Biocompatible matte zirconia ceramic shell resists skin oils and perspiration cleanly, paired with hypoallergenic medical silicone tips and pass-through spatial audio so street traffic remains clearly audible.',
    societalImpact:
      'Preserved hundreds of endangered indigenous dialects in living conversation, unlocked seamless global medical aid and classrooms, and ended language hesitation across human society.',
    angles: [
      { viewLabel: 'CLIP 01 // BEAMFORMING PORT & MINT HALO', callout: 'Outer micro-perforated acoustic aperture ringed with status light loop', dimensions: 'PORT Ø 4.8 mm', focusX: 46, focusY: 39, zoom: 3.1 },
      { viewLabel: 'CLIP 02 // ERGONOMIC CANAL TIP SEAL', callout: 'Contoured ceramic neck meeting medical-grade passive isolation ear tip', dimensions: '-42 DB SEAL', focusX: 58, focusY: 53, zoom: 3.0 },
      { viewLabel: 'CLIP 03 // TITANIUM STEM ANTENNA CORE', callout: 'Brushed metallic lower barrel sealing internal neural wafer & micro cell', dimensions: '168H BATTERY', focusX: 44, focusY: 64, zoom: 3.0 },
      { viewLabel: 'CLIP 04 // FULL FLOATING UNIBODY PROFILE', callout: 'Complete 4.2-gram seamless shell balancing ear comfort with acoustic geometry', dimensions: 'H 28.4 mm', focusX: 49, focusY: 56, zoom: 1.5 },
    ],
  },
  marsHome: {
    id: 'marsHome',
    docCode: 'ARC-2094-07',
    pdfPath: '/docs/2094-homes-on-mars.pdf',
    fileName: '2094-homes-on-mars.pdf',
    classification: '2126 TECHNICAL ARCHIVE // PLANETARY HABITATION',
    subtitle: 'Self-sustaining ceramic-glass geodesic family neighborhoods built on sintered Martian regolith.',
    overview:
      'In 2094, permanent multi-generational families moved to Mars inside two-level geodesic habitats anchored directly onto fused iron-oxide bedrock. Circulating water-wall quartz domes block cosmic radiation invisibly while flooding sunlit wooden interiors with Earth pressure and greenery.',
    whyRequired:
      'Dark underground survival bunkers caused bone loss, seasonal depression, and crew burnout. Permanent off-world life needed spacious daylight neighborhoods safe enough for children to grow up healthy.',
    operatingSteps: [
      { step: '01 / BEDROCK SINTERING', title: 'Martian Basalt Pad', detail: 'Automated microwave rovers fuse loose rust-red Martian soil cleanly into a dense, airtight circular structural disk.' },
      { step: '02 / WATER-GLASS SHELL', title: 'Shielded Geodesic Dome', detail: 'White ceramic triangles support double-pane silicate glass filled with circulating pure water that absorbs 98.5% radiation.' },
      { step: '03 / BIOREGENERATIVE LOOP', title: 'Living Air & Water Cycle', detail: 'Sub-floor algae reactors scrub CO₂ cleanly, split water reserves from underground ice, and keep rooms at 21°C / 101.3 kPa.' },
    ],
    legacyComparison: [
      { metric: 'Cosmic Radiation Dose', legacy2026: '240+ mSv/yr Surface Metal', breakthrough: '<2 mSv/yr Water-Wall Glass', gain: '99% Radiation Blocked' },
      { metric: 'Water Recycling Loop', legacy2026: '~85% ISS Chemical Tanks', breakthrough: '99.1% Living Bio-Filter', gain: 'Self-Sustaining Years' },
      { metric: 'Habitat Livable Volume', legacy2026: 'Cramped 40 m² Tin Modules', breakthrough: '215 m² Warm Two-Story Dome', gain: 'Real Family Homes' },
      { metric: 'Earth Resupply Mass', legacy2026: '100% Rocket Cargo Dependent', breakthrough: 'In-Situ Sintered Foundation', gain: 'Local Martian Build' },
    ],
    technologies: [
      {
        name: 'Water-Wall Silicate Glazing',
        mechanism: 'Purified water circulates gently between double quartz panes, blocking solar flares without darkening daylight views.',
        metric: '98.5% RADIATION ATTENUATION',
      },
      {
        name: 'Microwave-Sintered Regolith Slab',
        mechanism: 'Robotic pavers melt iron-rich Martian surface dust into impermeable concrete-hard foundation disks.',
        metric: '100% IN-SITU FOUNDATION',
      },
      {
        name: 'Sub-Floor Bioreactor Hydroponics',
        mechanism: 'Algae bio-vats and micro-greens scrub exhaled CO₂ into crisp oxygen while supplying fresh daily harvests.',
        metric: '99.1% CLOSED WATER LOOP',
      },
      {
        name: 'Pressurized Aluminum Airlock Tubes',
        mechanism: 'Standardized cylindrical tunnel docks link adjacent domes into sheltered town clusters during dust storms.',
        metric: '101.3 KPA EARTH PRESSURE',
      },
    ],
    specs: [
      { label: 'GEODESIC DOME DIAMETER', value: '18.0 Meters (Two-Story)' },
      { label: 'INDOOR AIR PRESSURE', value: '101.3 kPa Earth Sea-Level' },
      { label: 'WATER RECOVERY EFFICIENCY', value: '99.1% Closed-Loop Bio' },
      { label: 'ANNUAL RADIATION DOSE', value: '<2 mSv / Year Safe Limit' },
      { label: 'FOUNDATION COMPOSITION', value: 'Fused Iron-Oxide Martian Basalt' },
      { label: 'ACTIVE SETTLEMENT CLUSTER', value: '18 Linked Family Domes' },
      { label: 'DEDICATED POWER SOURCE', value: '21 MW Sub-Surface Micro-Fusion' },
      { label: 'STRUCTURAL GLAZING', value: 'Self-Healing Double Silicate' },
    ],
    materialsAndSafety:
      'Every triangular ceramic pane bonds with self-sealing elastomer gaskets able to pinch off micrometer impact punctures instantaneously, while twin-door airlocks recycle 97% of chamber air before exterior depressurization.',
    societalImpact:
      'Established humanity’s first permanent second biosphere where children born off Earth experience sunlit homes, neighborhood schools, and gardens—creating shared deep gratitude for Earth’s rain and oceans.',
    angles: [
      { viewLabel: 'CLIP 01 // CERAMIC CROWN & APEX BEACON', callout: 'Interlocking alumina geodesic struts topped by mint optical beacon lock', dimensions: 'H 10.5 m APEX', focusX: 56, focusY: 38, zoom: 2.1 },
      { viewLabel: 'CLIP 02 // PRESSURIZED ALUMINUM AIRLOCK', callout: 'Cylindrical brushed airlock chamber & dust-mitigated twin viewport hatches', dimensions: 'LOCK Ø 3.2 m', focusX: 25, focusY: 62, zoom: 2.5 },
      { viewLabel: 'CLIP 03 // WARM TWO-LEVEL LIVING DECK', callout: 'Earth-pressure wood mezzanine & sunlit family lounge inside shielded glass', dimensions: '215 M² LIVING', focusX: 58, focusY: 60, zoom: 2.7 },
      { viewLabel: 'CLIP 04 // SINTERED MARTIAN REGOLITH PAD', callout: 'Fused rust-red iron-oxide terrain foundation sealing base ring to bedrock', dimensions: 'IN-SITU PAD', focusX: 58, focusY: 82, zoom: 2.3 },
    ],
  },
  portalGate: {
    id: 'portalGate',
    docCode: 'ARC-2126-08',
    pdfPath: '/docs/2126-the-message-gap.pdf',
    fileName: '2126-the-message-gap.pdf',
    classification: '2126 TECHNICAL ARCHIVE // TEMPORAL CAUSAL RELAY',
    subtitle: 'Three-petal causal interferometer stabilizing a 1.42 THz information thread from 2126 to 2026.',
    overview:
      'Constructed in 2126 at the Coalition Observatory, the Portal Gate never moves physical matter or people—it suspends a microscopic phase-locked optical aperture across spacetime harmonics just wide enough to stream verified history and blueprints back to 2026.',
    whyRequired:
      'Archives in 2126 proved the late 2020s were civilization’s narrow bottleneck: clean energy, photonic compute, and battery chemistry existed on the brink of discovery. Transmitting proof back saved decades of false starts.',
    operatingSteps: [
      { step: '01 / HARMONIC CONFINEMENT', title: 'Tri-Petal Wave Lock', detail: 'Three Reuleaux-profile titanium arms focus dedicated 410 MW fusion power into opposing causal standing waves.' },
      { step: '02 / APERTURE OPENING', title: '1.42 THz Phase Gap', detail: 'Where the three harmonics cancel noise cleanly, a calm 0.92-meter circular optical lens holds steady across a century.' },
      { step: '03 / PARITY STREAMING', title: '1.8 KB/s Text Packet Bridge', detail: 'Photonic parity encoders push compact text, hardware blueprints, and voice scripts into 2026 receivers without paradox.' },
    ],
    legacyComparison: [
      { metric: 'Signal Reach Across Time', legacy2026: '0 Seconds (One-Way Present)', breakthrough: '-100 Years (2126 → 2026)', gain: 'Century Bridge Open' },
      { metric: 'Causal Matter Transfer', legacy2026: 'Impossible Paradox Risk', breakthrough: '0 Grams (Read-Only Photons)', gain: 'Strict Causality Safe' },
      { metric: 'Packet Error Rate', legacy2026: 'Untestable Hypothesis', breakthrough: '99.9994% Parity Lock', gain: 'Clean Lossless Docs' },
      { metric: 'Isolation Noise Floor', legacy2026: 'LIGO ~10⁻¹⁸ m Bench', breakthrough: '10⁻¹⁹ m Hydro-Obsidian Basin', gain: 'Earthquake Immune' },
    ],
    technologies: [
      {
        name: 'Tri-Petal Phase Resonators',
        mechanism: 'Three 120°-symmetric titanium-iridium blades channel opposing phase gradients into the center focal ring.',
        metric: '1.42 THZ CARRIER LOCK',
      },
      {
        name: 'Zero-Mass Causal Aperture Ring',
        mechanism: 'Sustains an ultra-narrow photon corridor capable of transmitting kilobytes per second without mass energy divergence.',
        metric: '1.8 KB/S ONE-WAY BRIDGE',
      },
      {
        name: 'Hydro-Damped Obsidian Cradle',
        mechanism: 'Concentric standing-wave fluid isolation basin absorbs planetary seismic vibrations cleanly to sub-atomic scale.',
        metric: '10⁻¹⁹ M PHASE STABILITY',
      },
      {
        name: 'Archival Parity Reconstruction',
        mechanism: 'Forward error correction rebuilds complete diagrams, audio vectors, and manuscripts through quantum drift.',
        metric: '99.9994% PACKET INTEGRITY',
      },
    ],
    specs: [
      { label: 'CARRIER RESONANCE', value: '1.42 THz Phase-Locked' },
      { label: 'EFFECTIVE BANDWIDTH', value: '1.8 KB/s Telemetry Packets' },
      { label: 'TEMPORAL OFFSET', value: '-100 Years (2126 → 2026)' },
      { label: 'DEDICATED POWER FEED', value: '410 MW Municipal Fusion Line' },
      { label: 'RESONATOR ALLOY', value: 'Brushed Titanium-Iridium' },
      { label: 'SEISMIC NOISE FLOOR', value: '10⁻¹⁹ m Hydro-Obsidian' },
      { label: 'PHYSICAL ENVELOPE', value: '2.4 m × 2.3 m × 0.85 m' },
      { label: 'MATTER TRANSPORT', value: 'Prohibited (Information Only)' },
    ],
    materialsAndSafety:
      'Automatic phase-collapsing interlocks sever aperture power in 40 nanoseconds if energy anomalies exceed 0.002%, preserving strict causal integrity while grounding residual field energy into the obsidian isolation ring.',
    societalImpact:
      'Enabled Vector and Lyra to share clean energy designs, housing craft, and historical reassurance directly with engineers, students, and citizens in 2026.',
    angles: [
      { viewLabel: 'CLIP 01 // 1.42 THZ OPTICAL RING APERTURE', callout: 'Central glowing mint-white causal ring focused evenly between inner chamfers', dimensions: 'APERTURE Ø 0.92 m', focusX: 50, focusY: 54, zoom: 2.5 },
      { viewLabel: 'CLIP 02 // UPPER TITANIUM RESONATOR ARM', callout: 'Brushed titanium-iridium petal housing central field-focus waveguide channel', dimensions: '120° TRI-SYMMETRY', focusX: 50, focusY: 22, zoom: 2.6 },
      { viewLabel: 'CLIP 03 // PETAL SEAM & FIELD SPILL', callout: 'Precision blade interface showing mint harmonic resonance spill across joint', dimensions: 'TOLERANCE 2 µm', focusX: 38, focusY: 62, zoom: 2.5 },
      { viewLabel: 'CLIP 04 // HYDRO-OBSIDIAN RIPPLE BASIN', callout: 'Concentric dark fluid vibration-damping trough reflecting mint carrier lock', dimensions: '10⁻¹⁹ M FLOOR', focusX: 50, focusY: 88, zoom: 2.4 },
    ],
  },
}
