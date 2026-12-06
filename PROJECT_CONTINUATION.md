# `A MESSAGE FROM 2126` — Complete Project Continuation Dossier

> **Purpose:** Zero-loss handoff & continuation reference for Team **Paradox** (`Prajwal M D` & `Prathik M`) building Problem Statement 04 (**"A Message from 2126"**) for the **COGNEX UI/UX Design Battle (KVG College of Engineering)**.
> **Last Verified State:** `2026-12-04 19:59 IST` — Part 1–4 implemented, `head_talking.glb` (`jawOpen` morphs) & `lyra.glb` integrated, GLSL static audit passed (`missing: []`, `revSmoothstep: []`), production build `npm run build` passed (`exit code 0`, `16.45s`).
> **Constraint Note:** Written strictly from inspected repository files, tool outputs, and conversation history. Nothing functional was modified while creating this document.

---

## 1. Competition Rules & Mandatory Constraints

| Rule / Criterion | Requirement & Guardrail |
| :--- | :--- |
| **Event & Problem Statement** | **COGNEX UI/UX Design Battle** — **Problem Statement 04 ("A Message from 2126")**: *"Make visitors feel as though they are accessing a real communication portal connecting two different centuries."* |
| **Single-Page Only** | Sections V.5 & VII.2 require a **single-page website (`/` only)**. All views (`portal`, `messages`, `discoveries`, `origin`, `decode`) switch inside `App.tsx` via sticky nav / CTAs — zero multi-route browser URLs. |
| **Mandatory Footer Identity** | Must explicitly display Team Name **`Paradox`** and full participant names **`Prajwal M D`** & **`Prathik M`** (missing = disqualification risk). Currently rendered in `src/components/Footer.tsx`, `Portal` bottom strip, and `MessengerStage` bottom ticker. |
| **100% Originality (Not a Clone)** | Reference patterns from `https://continuance.ai/` were studied **strictly for UX architecture** (preloader → tactile 3D entry capsule → interactive 3D hologram messengers → terminal HUD). **Zero copied `continuance.ai` videos, 3D `.glb` models, logos, book copy, or branding.** |
| **Scoring Breakdown (100 Marks)** | Concept clarity & storytelling (`25%`) + Visual design & creativity (`25%`) + Responsiveness across desktop/tablet/mobile (`20%`, **`375px` compulsory**) + UX & layout flow (`15%`) + Originality (`10%`) + Presentation PPT (`5%`, 5–7 slides PDF/PPT/PPTX). |
| **Submission Deliverables** | Public live URL (Vercel / Netlify / GitHub Pages, no login gate) + 5–7 slide PPT/PDF due **Monday 4:00 PM**. |

---

## 2. User Preferences, Workflow & Rejected Features

### A. Hosting & Workflow Rules
1. **User hosts the dev server themselves:** User explicitly stated *"no need to host i already hosted"* and owns browser tab `agent-tab-27` (`http://localhost:5173/`).
   - **DO NOT** run `npm run dev` or launch the `browser` subagent unless the user explicitly asks.
   - Always verify TypeScript + production bundling with `npm run build` (`tsc -b && vite build`) and ask the user to refresh `http://localhost:5173/` to preview changes.
2. **Build incrementally in smaller parts:** User explicitly instructed *"dont try to build all at a one break them into smaller parts"* and waits to confirm visuals before moving to the next milestone (`"go"` for Part 5).

### B. Features & Ideas Explicitly Rejected (Do Not Re-Introduce)
- ❌ **No book promotion / authoring pages:** No `/get-the-book`, 3D book, Amazon/ElevenReader links, `/author` timeline/press carousel, `/top-secret` WebRTC Vapi voice call, or `/terms-of-service` / `/privacy-policy` filler routes.
- ❌ **No locked/disabled bot cards in Stage 2:** Keep **only 2 unlocked bots** (`VECTOR-2126` & `LYRA-2126`), zero locked placeholder dossiers.
- ❌ **No wireframe ghost folder boxes in Preloader:** User explicitly asked to remove ghost folders while keeping glitch scan-tears, 6 micro-envelope rectangles, scramble status, click-anywhere-to-enter, 14-segment bar, barcode, and blurred telemetry note.
- ❌ **No accidental scroll-based view switching on Portal:** View switching is locked to sticky Header nav and explicit portal CTAs (`handleOpenPortal`, capsule cards, CTA buttons) so page scroll never jumps views unexpectedly.
- ❌ **No Rick Deckard head (`Deckard blade rummer.glb` / `vector.glb`):** User tested it, found it invisible earlier (due to an already-fixed `uBodyTop` GLSL uniform bug), and explicitly said *"undo that and keep old model"* / *"i mean old one , old model"*.
- ❌ **No half-human / half-robot look:** User tested human skin head + robotic silver chest and rejected the split (`"good but the model looke like half human and half robot"` → `"more robotic texture"`). Keep a **unified brushed synth-titanium + chassis seam + carbon micro-weave look** across the entire head & bust.
- ❌ **No "AI Canvas / flat 2D picture" look:** Keep the true 3D GLB busts centered & scaled cleanly inside the wide reticle on pure `#000000` black.

### C. Specific Design & Functional Preferences Confirmed by User
- **Two Contrast Personalities & Domains:**
  - **`VECTOR-2126` (Male, `#00F0B5` Cyan):** Technology, Space, Science — *"Direct and precise"*. Uses **`/models/head_talking.glb`** (`Head scan 13` upgraded with `jawOpen` morph target + `mouth_interior` + `upper_teeth`) with pitch-black glossy obsidian eyeballs.
  - **`LYRA-2126` (Female, `#FF9F43` Amber):** Environment, Health, Society — *"Calm and warm"*. Uses **`/models/lyra.glb`** (optimized `18.66 MB` from `3d-statue-woman.zip`) with calibrated procedural jaw + lip parting + oral cavity darkening and `talk (female).js` speech nod/turn/lift.
- **Floating Classified Folders Mechanics:** Horizontal scrollable drawer/rail of 10 classified 2126 packets (`2126-01` .. `2126-10`). Clicking any packet auto-routes to its matching messenger (`VECTOR` for `01–05`, `LYRA` for `06–10`), plays speech/audio, and scrambles the right-hand transcript.
- **Audio + Speech:** Keep custom uploaded **`/audio/bgm.mp3`** with Web Audio API equalizer + BGM ducking during speech, plus Web Speech TTS + `talk.js` lip-sync cadence (`Math.abs(Math.sin(t * 9) * 0.6 + Math.sin(t * 14.3) * 0.4)`).
- **Cursor:** Animated corner-bracket triangle (`CustomCursor.tsx`) that rotates **continuously without clamping** on horizontal pointer/wheel movement (`+0.45 deg/px`), scales subtly with smooth CSS transitions only on interactive targets/cards.

---

## 3. Architecture, Dependencies & Workspace Inventory

### A. Tech Stack (`package.json`)
- **Framework / Build:** React `^18.3.1`, React DOM `^18.3.1`, TypeScript `~5.6.3`, Vite `^6.0.3` (`@vitejs/plugin-react ^4.3.4`, strict dev port fallback on `5173`).
- **3D & Shaders:** `three ^0.170.0` (`@types/three ^0.170.0`) using native Three.js `WebGLRenderer`, `RoomEnvironment`, `GLTFLoader`, `ShaderMaterial` + custom GLSL (chosen over R3F/postprocessing bloat for crisp 60 FPS startup and direct morph-target/shader control).
- **Motion & Icons:** `gsap ^3.12.5` (available for timeline/animations), `lucide-react ^0.468.0`.
- **Styling:** Handwritten CSS design tokens (`src/styles/tokens.css`) + `src/styles/global.css` (`2345` lines). Google Fonts loaded in `index.html`: `Syne` (600–800), `Space Grotesk` (400–700), `JetBrains Mono` (300–700).

### B. Complete Project Structure (`C:\Users\Sir_d\.gemini\antigravity\scratch\message-from-2126`)

```text
message-from-2126/
├── index.html                           # Syne, Space Grotesk, JetBrains Mono fonts + title
├── package.json / package-lock.json     # Scripts: dev ("vite --host"), build ("tsc -b && vite build")
├── tsconfig.json / vite.config.ts
├── PROJECT_CONTINUATION.md              # THIS FILE
├── public/
│   ├── audio/
│   │   └── bgm.mp3                      # 0.96 MB — User-provided ambient BGM
│   ├── images/
│   │   ├── vector-bust.jpg              # 0.46 MB — Stage 2 card preview + Stage 3 depth-bust fallback
│   │   └── lyra-bust.jpg                # 0.47 MB — Stage 2 card preview + Stage 3 depth-bust fallback
│   └── models/
│       ├── head_talking.glb             # 16.94 MB — ACTIVE VECTOR-2126 bust (jawOpen morph + mouth/teeth)
│       ├── lyra.glb                     # 18.66 MB — ACTIVE LYRA-2126 bust (from 3d-statue-woman, +Z facing, 1024px tex, 502k tris)
│       ├── head_scan_13_photogrammetry.glb # 13.91 MB — Fallback static male scan (pre-deploy cleanup candidate)
│       └── rick-deckard-blade-runner/   # ~71.7 MB unused user-dropped model + 4K textures (CLEAN BEFORE DEPLOY!)
├── dist/                                # Latest Vite build output (includes copy of public/!)
└── src/
    ├── main.tsx                         # App entry
    ├── App.tsx                          # Single-page state shell, Stage 1-2 Portal, View 2-5 stubs, Footer
    ├── audio/
    │   ├── soundEngine.ts               # Web Audio API engine (bgm.mp3 + synth fallback, ducking, AnalyserNode, SFX)
    │   └── speechEngine.ts              # Web Speech API TTS + syllabic/word-boundary amplitude envelope loop
    ├── data/
    │   └── transmissions.ts             # BOTS metadata + 10 TRANSMISSION_FILES (CHRONO26 = CHRO + NO26)
    ├── styles/
    │   ├── tokens.css                   # Core design tokens (--bg-void, --bg-light, --c-cyan, --c-amber, fluid scale)
    │   └── global.css                   # Full styling across Preloader, Portal, Spatial HUD, Floating Rail, Footer
    ├── three/                           # Empty directory (reserved if modular Three helpers needed later)
    └── components/
        ├── CustomCursor.tsx             # Continuous horizontal-spin corner bracket cursor + data-tooltip overlay
        ├── EqualizerCanvas.tsx          # 14-bar audio spectrum canvas driven by soundEngine.getFrequencyData()
        ├── Footer.tsx                   # Mandatory Team Paradox (Prajwal M D & Prathik M) footer + channel jumps
        ├── Header.tsx                   # Sticky single-page nav + MUTE/BGM ON equalizer + Access Files + mobile drawer
        ├── Preloader.tsx                # #C8C8CA glitch preloader + 6 micro-boxes + click-anywhere-to-enter
        ├── PortalCapsule3D.tsx          # 90° turn-and-land Reuleaux aluminum pod + water ripples + Stage 2 beam
        ├── ReticleRings.tsx             # Light/dark orbital targeting SVG rings behind Stage 1-2 capsule
        ├── BotPortraitPreview.tsx       # 4-corner BFS background keyer rendering frosted card busts
        ├── FloatingFolderRail.tsx       # Sideways-scrollable filterable drawer of 10 classified 2126 files
        ├── HologramHead3D.tsx           # Full-stage 3D GLB + robotic synth shader + jawOpen morph + blink + fallback
        ├── MessengerStage.tsx           # Full-height #000000 spatial HUD (orb, tick ruler, drawer, waveform, quote)
        └── TextScramble.tsx             # Encrypted scramble character reveal component
```

---

## 4. Exact UI/UX Design Decisions & Visual Specs

### A. Color Tokens (`src/styles/tokens.css` + Stage Overrides)
- `--bg-void`: `#06080c` | `--bg-elevated`: `#0d121a` | `--bg-panel`: `rgba(13, 18, 26, 0.82)`
- `--bg-light`: `#f2f0ea` | `--bg-light-muted`: `#e5e2da` | Preloader surface: `#C8C8CA` with `#343849` dark ink
- **Stage 3 HUD (`MessengerStage`):** Strict `#000000` pure black background (`color: #f2f0ea`)
- **Theme Alternation (`App.tsx`):** `isLightHeader = activeSection === 'portal' || activeSection === 'discoveries'`
- **Messenger Accents:**
  - `vector` (`VECTOR-2126`): `#00f0b5` (`--c-cyan`, glow `rgba(0, 240, 181, 0.28)`)
  - `lyra` (`LYRA-2126`): `#ff9f43` (`--c-amber`, glow `rgba(255, 159, 67, 0.28)`)
  - Rim hologram purple highlight in `HologramHead3D.tsx`: `#9d7dff`

### B. Stage-by-Stage Architecture
1. **Preloader (`Preloader.tsx`):**
   - Full-viewport `#C8C8CA` layer (`z-index`, body scroll locked while `!entered`).
   - 18 fps procedural `<canvas>` scan-tears (white, slate `#2F3340`, cyan `#00D2AF`) + 6 blinking wireframe micro-boxes + scramble status (`ACQUIRING 2126 SIGNATURES...` → `CARRIER VERIFIED...`).
   - Click **anywhere** starts `soundEngine.startBgm()`, plays portal chime, triggers `0.28s` exit skew glitch.
2. **View 1 — Temporal Portal (`App.tsx` + `PortalCapsule3D.tsx`):**
   - **Stage 1:** Convex Reuleaux rounded-triangle CNC brushed aluminum shell (`RoomEnvironment` overhead/side softboxes + dark floor contrast + anisotropic textures). Drops `3.4` units with a `90°` Y-rotation turn (`Math.PI * 0.5 → 0`) onto normal-mapped concentric liquid water ripples (`waterPlane` at `y = -1.42`). On hover, the 3 petals slide radially open revealing glowing white Y-core (`+yBloomMat`) and lower petal markings (`2126` + X dot-matrix speaker grille). `[SPACE]` (when not in inputs/buttons) or clicking opens Stage 2.
   - **Stage 2:** Petals hinge outward (`1.52 rad` front, `1.98 rad` rear), emissive diffusers shift `#ffffff → #a8eeff`, compact electric-blue/cyan conic projection beam (`beamPlane`) blooms upward, and 2 perspective frosted dossier cards (`VECTOR-2126` rotated `+8deg` Y, `LYRA-2126` rotated `-8deg` Y) fan above the pod. Note: `<section id="portal">` stays mounted with `.stage-hidden` when switching sections so WebGL capsule state isn't lost on revisit.
3. **View 2 — 2126 Files / Spatial HUD (`MessengerStage.tsx` + `HologramHead3D.tsx`):**
   - **Pure `#000000` full-height spatial HUD (`100svh`):**
     - Top-left: Glowing white `SWITCH MESSENGER` orb (`RefreshCw`).
     - Top-center: Coordinate readout (`2126.<yearMilestone> · <code>`) + tick ruler + `2126 ARCHIVE (n/10)` button expanding `.holo-rail-drawer` (`FloatingFolderRail`: `ALL ARCHIVES`, `VECTOR`, `LYRA` pills, drag/wheel sideways scroll).
     - Background: Wide dotted/arc SVG targeting reticle (`.holo-reticle-bg`) + subtle radial lavender/amber aura glow.
     - Left floating HUD: Bare `MUTE`/`UNMUTE` toggle + 7-strand jagged white waveform `<canvas>` (`175x74`).
     - Center dead-centered hero bust: `HologramHead3D.tsx` renders full-height `3D` GLB model (`camera FOV 32`, `z = 3.25`, `y = 0.18`).
     - Right borderless column: Large scramble quote (`captionText`), `PLAY AUDIO` / `STOP AUDIO` + `NEXT FILE →`, clickable `followUps` Q&A prompts (`↳ ...`), and blurred micro telemetry footer (`keyMetric`).
     - Bottom bar: Left barcode + Team Paradox ticker + right `OPEN 2126 FOLDERS` / `FUTURE DISCOVERIES →`.
4. **Hologram Shader & Lip-Sync Pipeline (`HologramHead3D.tsx`):**
   - Custom `ShaderMaterial` supporting **Three.js r170 morph targets** (`#include <morphtarget_pars_vertex>`, `#include <morphnormal_vertex>`, `#include <morphtarget_vertex>`).
   - **Per-Mesh `HAS_UV` guard:** `defines: tex ? { HAS_UV: 1 } : undefined` prevents WebGL errors on untextured child meshes (`mouth_interior` & `upper_teeth` inside `head_talking.glb`). When `uHasMap < 0.5`, renders natural material tones (`baseCol * lightMod`) so mouth cavity & teeth stay realistic inside the opening jaw instead of turning metallic silver.
   - **Dual-Bot Profile Calibration (baked GLSL constants):**
     - `vector` (`head_talking.glb`): `rotation.y = 0.142`, vertex-exact `Box3.setFromObject(..., true)`, calibrated jaw (`0.36..0.60`), neck pivot (`0.30..0.46, pivotY 0.39`), edge-to-edge full-black obsidian eyes + blink lid (`(-0.130, 0.731)` & `(+0.124, 0.729)`, `nonSkin = 1.0 - smoothstep(0.21, 0.34, baseCol.r - baseCol.b)`, `maleEyes: true`), seams moved clear of eyes (`abs(vRestPos.x) ~ 0.228` below `0.67`), & ribbed synth-titanium torso (`normY < 0.36`). Uses real `jawOpen` morph target (`uHasJawMorph = 1.0`), disabling fallback vertex-jaw bend.
     - `lyra` (`lyra.glb`): baked `ang = 0` facing `+Z` (`3d-statue-woman`), scaled `2.05 / maxDim`, calibrated neck (`0.42..0.54, pivotY 0.48`), jaw (`0.52..0.67`), seams (`jawSeam 0.55, cheekY 0.64, templeBot 0.80, neckSeam 0.42`), torso (`normY < 0.40`), `maleEyes: false`.
   - **Full-Body Motion:** Shoulders remain anchored still; neck/head track pointer (`smoothYaw`, `smoothPitch`), periodic 3D holographic slice-shear glitch runs every `3.6s` + voice modulation, `vector` drives `jawOpen` morphs via `talk.js` cadence + `speechEngine` energy, and `lyra` adds `talk (female).js` speech-volume nod (`amp * 0.06 + sin(t * 7) * amp * 0.02`), conversational turn (`sin(t * 2.2) * amp * 0.05`), and vertical lift (`amp * 0.015`) while audio plays.

---

## 5. Status Matrix (Done vs. Pending)

### Completed (Parts 1–4)
- [x] **Part 1:** Vite + React + TS scaffold, `tokens.css`, `global.css`, `soundEngine.ts`, `CustomCursor.tsx`, `Header.tsx`, `Footer.tsx`, `transmissions.ts`.
- [x] **Part 2:** Glitch `Preloader.tsx` (`#C8C8CA`), Stage 1–2 `PortalCapsule3D.tsx` + `ReticleRings.tsx` + frosted bust cards (`BotPortraitPreview.tsx`).
- [x] **Part 3 & 4:** Stage 3 `#000000` `MessengerStage.tsx`, collapsible `FloatingFolderRail.tsx`, `speechEngine.ts`, `HologramHead3D.tsx` unified robotic shader, **`lyra.glb`** (`18.66 MB` optimized statue-woman girl model + `talk (female).js` audio-reactive nod/turn/bounce), and **`head_talking.glb`** (`jawOpen` 3D talking male model + full-black eyes + `talk.js` cadence).

### Unverified at Runtime (Waiting on User Refresh)
- [ ] **Visual check of latest build (`head_talking.glb` talking + `lyra.glb` robotic shader):** User has not yet refreshed `http://localhost:5173/` after `task-1240` completed at `19:54 IST`. Ask user to verify both `VECTOR-2126` (`jawOpen` teeth/mouth + obsidian eyes + titanium texture) and `LYRA-2126` (facing `+Z`, seams/lighting, talking motion).

### Remaining Tasks (Part 5 & Part 6)
- [ ] **Part 5A — `DiscoveriesSection.tsx` (`activeSection === 'discoveries'`):**
  - Replace `[PART 5 NEXT]` placeholder in `App.tsx` (lines 277–292).
  - Light theme (`#f2f0ea`, `.section--light`, dark ink `--ink-dark`), interactive century timeline scrubber (`2026 → 2050 → 2085 → 2126`), domain-filtered breakthrough cards mapped to `TRANSMISSION_FILES` (Technology, Fusion, Orbital Ring, Carbon Towers, Coral Reefs, Epigenetics, Proxima Sail), click-card button jumping directly to play that file in `MessengerStage`.
- [ ] **Part 5B — `OriginStorySection.tsx` (`activeSection === 'origin'`):**
  - Replace `[PART 5 NEXT]` placeholder in `App.tsx` (lines 295–310).
  - Dark observatory aesthetic (`grid-backdrop`), 03:14 UTC anomaly interception narrative, live `<canvas>` temporal spectrogram synced with `soundEngine` + synthetic carrier harmonics, 6 domain impact cards + interactive Hypothesis Cards (*Warning / Blueprint / Invitation*).
- [ ] **Part 5C — `DecodeReplySection.tsx` (`activeSection === 'decode'`):**
  - Replace `[PART 5 NEXT]` placeholder in `App.tsx` (lines 313–328).
  - 8-char or 6-box interactive passkey gate accepting **`CHRONO26`** (embedded clue split across `file-04` (`CHRO`) and `file-10` (`NO26`) — **verify box count matches `CHRONO26` = 8 chars cleanly**, with a subtle "View Clues" helper pointing to Files `2126-04` and `2126-10` so judges don't get stuck!).
  - Unlocks final decoded master message from 2126 + **Time-Capsule Reply Generator** (user writes a 2026 message → generates verifiable timestamped/hashed transmission receipt card).
- [ ] **Part 6A — Pre-Deploy Asset Audit & Cleanup:**
  - Currently `public/models/` contains **`71.7 MB` unused `rick-deckard-blade-runner/`** and **`13.91 MB` `head_scan_13_photogrammetry.glb`**, which Vite copies verbatim into `dist/models/` (`~109 MB` total build output). With user approval, remove unused Deckard folder (and optionally optimize `head_talking.glb` texture without stripping `jawOpen` morphs if hosting limit requires <50 MB or slow mobile load).
- [ ] **Part 6B — Compulsory Mobile (`375px`) Verification + Live Deploy + 5–7 Slide PPT:**
  - Verify `375px` responsive layout across all 5 views (`Portal`, `2126 Files`, `Discoveries`, `The Story`, `Decode`), deploy to Vercel/Netlify/GitHub Pages for a public URL, and draft the mandatory **5–7 slide presentation outline/deck** for submission before Monday 4:00 PM.

---

## 6. Critical Warnings & Things That Must NOT Break

1. **Always audit GLSL shaders in `HologramHead3D.tsx`:** A single undeclared uniform in `vertexShader` or reversed `smoothstep(edge0 > edge1)` causes WebGL to fail shader compilation silently while `bustFallbackMesh.visible = !activeGlb` hides the fallback, making the entire center canvas blank (`tsc -b && vite build` will STILL exit 0!). Always run a GLSL uniform & `smoothstep` check after any shader edit.
2. **Never delete `mouth_interior` / `upper_teeth` or strip morph targets in `head_talking.glb`:** The naive voxel decimation script (`optimize_lyra.mjs`) only handles static meshes (`POSITION`, `NORMAL`, `TEXCOORD_0`) and strips `morphTargets`. Do NOT run it on `head_talking.glb`.
3. **Never add `#page` multi-routes or remove Team Paradox (`Prajwal M D`, `Prathik M`) from `Footer.tsx`.**
4. **Never leave `PortalCapsule3D` unmounted on section switches:** Keep `.capsule-stage` mounted with `.stage-hidden` (`App.tsx` line 137) so switching away and returning to `PORTAL` never loses the 3D capsule canvas.

---

## 7. Exact Next Action & Resume Instructions

### Exact Next Action
1. Confirm with the user that `VECTOR-2126` (`head_talking.glb` real 3D jaw movement + teeth) and `LYRA-2126` (`lyra.glb` orientation & robotic finish) look good on `http://localhost:5173/`.
2. Once confirmed (or when user says **"go"**), read `src/App.tsx` lines `275–334` and `src/styles/global.css` around existing card/grid helpers, then implement **Part 5** (`src/components/DiscoveriesSection.tsx`, `src/components/OriginStorySection.tsx`, `src/components/DecodeReplySection.tsx`), wire them into `App.tsx`, extend `global.css` with responsive styles down to `375px`, and verify with `npm run build`.

### Instructions for Continuing in This Same Conversation After Quota Refreshes
When your quota refreshes and you resume right here, simply send a message like:
> **"Read `PROJECT_CONTINUATION.md` in the workspace root, confirm what I need to check on `http://localhost:5173/`, and wait for my 'go' to build Part 5 (`Discoveries`, `The Story`, `Decode`)."**

*(Or if you already tested `head_talking.glb` and `lyra.glb` and they look good, just say: **"Read `PROJECT_CONTINUATION.md` — both 3D heads look good, go ahead with Part 5."**)*
