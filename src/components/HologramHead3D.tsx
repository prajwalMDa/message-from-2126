import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { BotId } from '../data/transmissions'

const GLB_URLS: Record<BotId, string[]> = {
  vector: ['/models/head_talking.glb', '/models/head_scan_13_photogrammetry.glb'],
  lyra: ['/models/lyra.glb'],
}

const glbFetchCache = new Map<string, Promise<ArrayBuffer | null>>()
const glbProgressState = new Map<string, number | null>()
const glbProgressListeners = new Map<string, Set<(pct: number | null) => void>>()

function notifyGlbProgress(url: string, pct: number | null): void {
  glbProgressState.set(url, pct)
  glbProgressListeners.get(url)?.forEach((fn) => fn(pct))
}

function subscribeGlbProgress(url: string, listener: (pct: number | null) => void): () => void {
  let set = glbProgressListeners.get(url)
  if (!set) {
    set = new Set()
    glbProgressListeners.set(url, set)
  }
  set.add(listener)
  if (glbProgressState.has(url)) {
    listener(glbProgressState.get(url) ?? null)
  }
  return () => {
    set?.delete(listener)
  }
}

function fetchGlbCached(url: string): Promise<ArrayBuffer | null> {
  const existing = glbFetchCache.get(url)
  if (existing) return existing
  notifyGlbProgress(url, 0)
  const pending = fetch(url)
    .then(async (res) => {
      const ctype = (res.headers.get('content-type') || '').toLowerCase()
      if (!res.ok || ctype.includes('text/html')) return null

      const contentLen = Number(res.headers.get('content-length') || '0')
      const reader = res.body?.getReader()
      if (!reader) {
        const buf = await res.arrayBuffer()
        notifyGlbProgress(url, 100)
        return buf.byteLength >= 12 ? buf : null
      }

      const chunks: Uint8Array[] = []
      let received = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) {
          chunks.push(value)
          received += value.byteLength
          if (contentLen > 0) {
            notifyGlbProgress(url, Math.min(99, Math.round((received / contentLen) * 100)))
          } else {
            notifyGlbProgress(url, null)
          }
        }
      }

      const merged = new Uint8Array(received)
      let offset = 0
      for (const chunk of chunks) {
        merged.set(chunk, offset)
        offset += chunk.byteLength
      }
      notifyGlbProgress(url, 100)
      return merged.byteLength >= 12 ? merged.buffer : null
    })
    .catch(() => null)
  glbFetchCache.set(url, pending)
  return pending
}

export function preloadHologramModel(botId: BotId): void {
  void fetchGlbCached(GLB_URLS[botId][0])
}

export function preloadHologramModels(): void {
  void fetchGlbCached(GLB_URLS.vector[0])
  void fetchGlbCached(GLB_URLS.lyra[0])
}

export interface HologramLoadState {
  active: boolean
  pct: number | null
  phase: 'downloading' | 'parsing' | 'ready'
}

interface HologramHead3DProps {
  botId: BotId
  speakingEnergy: number
  speakingEnergyRef?: { current: number }
  isSpeaking: boolean
  textActive?: boolean
  bootSignal?: number
  onMaterialized?: () => void
  onLoadStateChange?: (state: HologramLoadState) => void
}

interface LoadedGlbBust {
  root: THREE.Group
  jawMorphs: Array<{ mesh: THREE.Mesh; index: number }>
  blinkMorphs: Array<{ mesh: THREE.Mesh; index: number }>
  jawBones: THREE.Object3D[]
  headBones: THREE.Object3D[]
  particlePoints: THREE.Points | null
  particleUniforms: {
    uReveal: { value: number }
    uTime: { value: number }
    uAccent: { value: THREE.Color }
  } | null
  shaderUniforms: Array<{
    uTime: { value: number }
    uSpeak: { value: number }
    uGlitch: { value: number }
    uBlink: { value: number }
    uReveal: { value: number }
    uHeadYaw: { value: number }
    uHeadPitch: { value: number }
    uAccent: { value: THREE.Color }
  }>
}

function createGlbHoloMaterial(
  baseMat: THREE.Material,
  accent: THREE.Color,
  minY: number,
  maxY: number,
  maxAbsX: number,
  botId: BotId = 'vector',
  hasJawMorph = false,
): {
  material: THREE.ShaderMaterial
  uniforms: LoadedGlbBust['shaderUniforms'][number]
} {
  const anyMat = baseMat as THREE.MeshStandardMaterial & THREE.MeshBasicMaterial
  const tex: THREE.Texture | null = anyMat.map ?? null
  const color = anyMat.color ? anyMat.color.clone() : new THREE.Color('#ffffff')
  const ySpan = Math.max(0.05, maxY - minY)
  const isLyra = botId === 'lyra'
  const p = isLyra
    ? {
        jawBot: '0.505',
        jawLow: '0.545',
        jawMid: '0.605',
        jawTop: '0.625',
        jawPivot: '0.68',
        jawLatMax: '0.165',
        jawFrontMin: '0.015',
        jawFrontMax: '0.068',
        jawRotAmp: '0.125',
        jawBackZ: '-0.02',
        hasMouthSplit: true,
        headRollScale: '0.0',
        neckStart: '0.38',
        headFull: '0.51',
        pivotY: '0.47',
        bodyTop: '0.40',
        collarBot: '0.30',
        collarTop: '0.43',
        jawSeam: '0.55',
        cheekY: '0.64',
        templeBot: '0.80',
        neckSeam: '0.42',
        backRimMin: '-0.24',
        backRimMax: '0.02',
        skipIdleChroma: true,
        eyeLx: '-0.158',
        eyeLy: '0.753',
        eyeRx: '0.128',
        eyeRy: '0.756',
        eyeW: '0.058',
        eyeH: '0.0152',
        eyeBlinkW: '0.058',
        eyeBlinkH: '0.0155',
        eyeZMin: '-0.080',
        skinRbMin: '0.21',
        skinRbMax: '0.32',
        eyeCore: '0.72',
        blinkHalf: '0.014',
        blinkSpan: '0.028',
        blinkRxTwitch: '0.128',
      }
    : {
        jawBot: '0.36',
        jawLow: '0.43',
        jawMid: '0.46',
        jawTop: '0.60',
        jawPivot: '0.64',
        jawLatMax: '0.28',
        jawFrontMin: '0.16',
        jawFrontMax: '0.38',
        jawRotAmp: '0.032',
        jawBackZ: '-0.06',
        hasMouthSplit: false,
        headRollScale: '-0.14',
        neckStart: '0.30',
        headFull: '0.46',
        pivotY: '0.39',
        bodyTop: '0.36',
        collarBot: '0.26',
        collarTop: '0.40',
        jawSeam: '0.50',
        cheekY: '0.62',
        templeBot: '0.76',
        neckSeam: '0.355',
        backRimMin: '-0.05',
        backRimMax: '0.22',
        skipIdleChroma: false,
        eyeLx: '-0.130',
        eyeLy: '0.731',
        eyeRx: '0.124',
        eyeRy: '0.729',
        eyeW: '0.056',
        eyeH: '0.0112',
        eyeBlinkW: '0.056',
        eyeBlinkH: '0.0115',
        eyeZMin: '0.22',
        skinRbMin: '0.21',
        skinRbMax: '0.34',
        eyeCore: '0.42',
        blinkHalf: '0.011',
        blinkSpan: '0.022',
        blinkRxTwitch: '0.110',
      }

  const uniforms = {
    uMap: { value: tex },
    uHasMap: { value: tex ? 1.0 : 0.0 },
    uBaseColor: { value: color },
    uTime: { value: 0 },
    uSpeak: { value: 0 },
    uGlitch: { value: 0 },
    uBlink: { value: 0 },
    uReveal: { value: 1.0 },
    uHeadYaw: { value: 0 },
    uHeadPitch: { value: 0 },
    uAccent: { value: accent.clone() },
    uRimPurple: { value: new THREE.Color('#9d7dff') },
    uEyelidSkin: { value: new THREE.Color('#8a5c4c') },
    uMinY: { value: minY },
    uYSpan: { value: ySpan },
    uMaxX: { value: Math.max(0.25, maxAbsX) },
    uHasJawMorph: { value: hasJawMorph ? 1.0 : 0.0 },
  }

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    defines: tex ? { HAS_UV: 1 } : undefined,
    uniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uSpeak;
      uniform float uGlitch;
      uniform float uBlink;
      uniform float uReveal;
      uniform float uHeadYaw;
      uniform float uHeadPitch;
      uniform float uMinY;
      uniform float uYSpan;
      uniform float uHasJawMorph;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vRestPos;

      #include <morphtarget_pars_vertex>

      mat3 rotY(float a) {
        float c = cos(a), s = sin(a);
        return mat3(c, 0.0, -s,  0.0, 1.0, 0.0,  s, 0.0, c);
      }
      mat3 rotX(float a) {
        float c = cos(a), s = sin(a);
        return mat3(1.0, 0.0, 0.0,  0.0, c, s,  0.0, -s, c);
      }
      mat3 rotZ(float a) {
        float c = cos(a), s = sin(a);
        return mat3(c, s, 0.0,  -s, c, 0.0,  0.0, 0.0, 1.0);
      }

      void main() {
        vUv = vec2(0.0);
        #ifdef HAS_UV
          vUv = uv;
        #endif
        vec3 transformed = vec3(position);
        vec3 objectNormal = vec3(normal);
        #include <morphnormal_vertex>
        #include <morphtarget_vertex>

        vec3 restPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vRestPos = restPos;

        float normY = clamp((restPos.y - uMinY) / uYSpan, 0.0, 1.0);

        // 1. Real jawOpen morph drives mouth when present; otherwise calibrated mandible hinge + lip parting
        vec3 animPos = restPos;
        float jawVert = (1.0 - smoothstep(${p.jawMid}, ${p.jawTop}, normY)) * smoothstep(${p.jawBot}, ${p.jawLow}, normY);
        float jawLat = 1.0 - smoothstep(0.055, ${p.jawLatMax}, abs(restPos.x));
        float jawFront = smoothstep(${p.jawFrontMin}, ${p.jawFrontMax}, restPos.z);
        float jawWeight = jawVert * jawLat * jawFront;
        if (uHasJawMorph < 0.5 && uSpeak > 0.001) {
          if (jawWeight > 0.001) {
            vec3 jawPivot = vec3(0.0, uMinY + uYSpan * ${p.jawPivot}, ${p.jawBackZ});
            animPos = jawPivot + rotX(uSpeak * ${p.jawRotAmp} * jawWeight) * (animPos - jawPivot);
          }
          if (${p.hasMouthSplit ? 'true' : 'false'}) {
            float mouthLat = 1.0 - smoothstep(0.032, 0.064, abs(restPos.x));
            float lipFront = smoothstep(0.075, 0.110, restPos.z);
            float lowerLipPull = smoothstep(0.578, 0.604, normY) * (1.0 - smoothstep(0.608, 0.618, normY)) * mouthLat * lipFront;
            float upperLipLift = smoothstep(0.612, 0.620, normY) * (1.0 - smoothstep(0.634, 0.648, normY)) * mouthLat * lipFront;
            animPos.y -= uSpeak * 0.014 * lowerLipPull;
            animPos.z -= uSpeak * 0.004 * lowerLipPull;
            animPos.y += uSpeak * 0.006 * upperLipLift;
          }
        }

        // 2. Subtle upper-eyelid twitch during blink (calibrated per model)
        if (uBlink > 0.005 && restPos.z > ${p.eyeZMin}) {
          float bL = exp(-pow((restPos.x - ${p.eyeLx}) / ${p.eyeW}, 2.0) - pow((normY - ${p.eyeLy}) / 0.012, 2.0));
          float bR = exp(-pow((restPos.x - ${p.blinkRxTwitch}) / ${p.eyeW}, 2.0) - pow((normY - ${p.eyeRy}) / 0.012, 2.0));
          animPos.y -= (bL + bR) * uBlink * 0.008;
        }

        // 3. Shoulders & arms stay anchored; face & head track cursor cleanly without cheek deformation
        float headWeight = smoothstep(${p.neckStart}, ${p.headFull}, normY);
        vec3 pivot = vec3(0.0, uMinY + uYSpan * ${p.pivotY}, 0.0);

        mat3 headRot = rotY(uHeadYaw * headWeight) * rotX(uHeadPitch * headWeight) * rotZ(uHeadYaw * ${p.headRollScale} * headWeight);
        vec3 rotatedWorld = pivot + headRot * (animPos - pivot);

        // 4. Physical 3D holographic slice-shear motion during periodic & speech glitch bursts
        float gTick = floor(uTime * 22.0);
        float bandHash = fract(sin(floor(normY * 26.0) * 91.7 + gTick * 13.1) * 4375.8);
        float sliceActive = step(0.84 - uGlitch * 0.16, bandHash);
        float sliceAmp = (fract(bandHash * 7.3) - 0.5) * 2.0;
        float bodyShear = 1.0 - smoothstep(0.10, ${p.headFull}, normY);
        float crownShear = smoothstep(0.82, 0.96, normY);
        float motionWeight = mix(0.28, 1.0, clamp(bodyShear + crownShear, 0.0, 1.0));
        rotatedWorld.x += sliceActive * sliceAmp * uGlitch * 0.048 * motionWeight;
        rotatedWorld.z += sliceActive * sliceAmp * uGlitch * 0.016 * motionWeight;

        // Subtle holographic projection stabilization ripple while resolving from particle cloud
        if (uReveal < 0.995) {
          float revEnv = 1.0 - smoothstep(0.35, 0.98, uReveal);
          float projPhase = sin(normY * 36.0 - uTime * 22.0) * cos(restPos.x * 24.0 + uTime * 15.0);
          rotatedWorld.x += projPhase * revEnv * 0.012;
          rotatedWorld.z += (1.0 - uReveal) * 0.03 * sin(normY * 14.0 + uTime * 9.0);
        }

        vec3 worldNorm = headRot * (mat3(modelMatrix) * objectNormal);
        vNormalView = normalize(mat3(viewMatrix) * worldNorm);
        gl_Position = projectionMatrix * viewMatrix * vec4(rotatedWorld, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uBaseColor;
      uniform float uTime;
      uniform float uSpeak;
      uniform float uGlitch;
      uniform float uBlink;
      uniform float uReveal;
      uniform vec3 uAccent;
      uniform vec3 uRimPurple;
      uniform vec3 uEyelidSkin;
      uniform float uMinY;
      uniform float uYSpan;
      uniform float uMaxX;
      uniform float uHasJawMorph;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vRestPos;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 N = normalize(vNormalView);
        if (!gl_FrontFacing) N = -N;
        vec3 V = vec3(0.0, 0.0, 1.0);
        float normY = clamp((vRestPos.y - uMinY) / uYSpan, 0.0, 1.0);
        float normX = vRestPos.x / uMaxX;

        // Safe UV sampling + guarded micro chromatic split (glitch-only on sculpt to prevent UV seam dots)
        vec3 baseCol = uBaseColor;
        if (uHasMap > 0.5) {
          vec3 cleanTex = texture2D(uMap, vUv).rgb;
          float lowerOuter = 1.0 - smoothstep(0.12, 0.42, normY);
          float outerFace = clamp(lowerOuter + smoothstep(0.22, 0.42, abs(vRestPos.x)) + smoothstep(0.84, 0.95, normY), 0.0, 1.0);
          float baseCa = ${p.skipIdleChroma ? '0.0045 * uGlitch * smoothstep(0.35, 0.80, uGlitch)' : '(0.0018 + 0.0045 * uGlitch)'};
          float caAmt = baseCa * outerFace;
          if (caAmt > 0.0022) {
            vec3 cR = texture2D(uMap, clamp(vUv + vec2(caAmt, 0.0), 0.001, 0.999)).rgb;
            vec3 cB = texture2D(uMap, clamp(vUv - vec2(caAmt, 0.0), 0.001, 0.999)).rgb;
            float validR = step(0.08, dot(cR, vec3(0.333)));
            float validB = step(0.08, dot(cB, vec3(0.333)));
            cleanTex.r = mix(cleanTex.r, cR.r, validR);
            cleanTex.b = mix(cleanTex.b, cB.b, validB);
          }
          baseCol *= cleanTex;
        }

        // Upward continuous holographic telemetry scan beam across the entire bust
        float scanPos = fract(uTime * 0.34);
        float scanWave = exp(-pow((normY - scanPos) / 0.032, 2.0));
        float scanBand = exp(-pow((normY - fract(uTime * 0.34 + 0.5)) / 0.018, 2.0)) * uGlitch;

        // Unified brushed synth-titanium / ceramic android lighting across full head & bust
        vec3 L1 = normalize(vec3(0.25, 0.52, 0.82));
        vec3 H1 = normalize(L1 + V);
        float ndl = clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0);
        float lightMod = mix(0.62, 1.02, ndl);
        float synthSpec = pow(max(dot(N, H1), 0.0), 22.0) * 0.32;
        float rawLuma = dot(baseCol, vec3(0.299, 0.587, 0.114));
        vec3 synthMetal = mix(vec3(rawLuma) * vec3(0.76, 0.81, 0.90), baseCol, 0.34);

        // Micro cybernetic carbon-lattice weave + articulated chassis panel seams across face & neck
        float hexWave = sin(vRestPos.x * 165.0 + vRestPos.y * 95.0) * sin(vRestPos.x * 165.0 - vRestPos.y * 95.0);
        float microGrid = smoothstep(0.35, 0.85, hexWave);
        float jawSeam = exp(-pow((normY - (${p.jawSeam} - abs(vRestPos.x) * 0.22)) / 0.0032, 2.0)) * smoothstep(0.06, 0.16, abs(vRestPos.x)) * (1.0 - smoothstep(0.24, 0.34, abs(vRestPos.x)));
        float cheekSeam = exp(-pow((abs(vRestPos.x) - (0.228 + (normY - ${p.cheekY}) * 0.10)) / 0.0028, 2.0)) * smoothstep(0.42, 0.50, normY) * (1.0 - smoothstep(0.60, 0.67, normY));
        float templeSeam = exp(-pow((abs(vRestPos.x) - 0.215) / 0.0028, 2.0)) * smoothstep(${p.templeBot}, 0.84, normY) * (1.0 - smoothstep(0.92, 0.96, normY));
        float neckCollarSeam = exp(-pow((normY - (${p.neckSeam} + abs(vRestPos.x) * 0.10)) / 0.0038, 2.0));
        float chassisSeams = clamp(jawSeam + cheekSeam + templeSeam + neckCollarSeam, 0.0, 1.0);

        vec3 col = baseCol * lightMod;
        if (uHasMap > 0.5) {
          col = synthMetal * lightMod * (0.94 + 0.09 * microGrid) + vec3(0.76, 0.84, 0.96) * synthSpec;
          col = mix(col, vec3(0.05, 0.07, 0.10), chassisSeams * 0.68);
          col += uAccent * chassisSeams * (0.18 + 0.22 * uSpeak + 0.20 * uGlitch);
        }

        // Full edge-to-edge solid pitch-black obsidian eyeballs + crisp eyelid blink (VECTOR & LYRA)
        if (vRestPos.z > ${p.eyeZMin} && uHasMap > 0.5) {
          float nonSkin = 1.0 - smoothstep(${p.skinRbMin}, ${p.skinRbMax}, baseCol.r - baseCol.b);
          float bEyeL = pow((vRestPos.x - ${p.eyeLx}) / ${p.eyeW}, 2.0) + pow((normY - ${p.eyeLy}) / ${p.eyeH}, 2.0);
          float bEyeR = pow((vRestPos.x - ${p.eyeRx}) / ${p.eyeW}, 2.0) + pow((normY - ${p.eyeRy}) / ${p.eyeH}, 2.0);
          float eyeballMask = max(1.0 - smoothstep(${p.eyeCore}, 1.0, bEyeL), 1.0 - smoothstep(${p.eyeCore}, 1.0, bEyeR)) * nonSkin;

          if (eyeballMask > 0.001) {
            float cornealGlint = pow(max(dot(N, H1), 0.0), 64.0) * 0.28;
            vec3 obsidianEye = vec3(0.002, 0.003, 0.005) + mix(vec3(0.78, 0.85, 0.95), uAccent, 0.22) * cornealGlint;
            col = mix(col, obsidianEye, clamp(eyeballMask, 0.0, 1.0));
          }

          if (uBlink > 0.01) {
            float dEyeL = pow((vRestPos.x - ${p.eyeLx}) / ${p.eyeBlinkW}, 2.0) + pow((normY - ${p.eyeLy}) / ${p.eyeBlinkH}, 2.0);
            float dEyeR = pow((vRestPos.x - ${p.eyeRx}) / ${p.eyeBlinkW}, 2.0) + pow((normY - ${p.eyeRy}) / ${p.eyeBlinkH}, 2.0);
            float eyeAperture = max(1.0 - smoothstep(${p.eyeCore}, 1.0, dEyeL), 1.0 - smoothstep(${p.eyeCore}, 1.0, dEyeR)) * nonSkin;

            if (eyeAperture > 0.001) {
              float targetCenterY = vRestPos.x < 0.0 ? ${p.eyeLy} : ${p.eyeRy};
              float lidBottomY = (targetCenterY + ${p.blinkHalf}) - uBlink * ${p.blinkSpan};
              float lidMask = eyeAperture * smoothstep(lidBottomY - 0.003, lidBottomY + 0.003, normY);
              vec3 lidTone = mix(synthMetal * lightMod * 0.85, vec3(0.42, 0.46, 0.54) * lightMod, 0.55);
              float lashCrease = eyeAperture * exp(-pow((normY - lidBottomY) / 0.0018, 2.0)) * smoothstep(0.20, 0.70, uBlink);
              col = mix(col, lidTone, clamp(lidMask * 0.94, 0.0, 0.94));
              col = mix(col, vec3(0.06, 0.08, 0.12) * lightMod, clamp(lashCrease * 0.52, 0.0, 0.52));
            }
          }
        }

        // Subtle horizontal oral parting shadow between lips while speaking (Lyra static sculpt)
        if (${p.hasMouthSplit ? 'true' : 'false'} && uHasJawMorph < 0.5 && uSpeak > 0.02) {
          float gapY = exp(-pow((normY - 0.609) / (0.0036 + uSpeak * 0.0030), 2.0));
          float gapX = 1.0 - smoothstep(0.024, 0.054, abs(vRestPos.x));
          float gapZ = smoothstep(0.082, 0.110, vRestPos.z);
          float oralMask = clamp(gapY * gapX * gapZ * smoothstep(0.04, 0.28, uSpeak), 0.0, 0.78);
          col = mix(col, vec3(0.024, 0.014, 0.020), oralMask);
        }

        // Cohesive brushed titanium & holographic carbon-mesh armor torso matching the synthetic head
        float bodyZone = 1.0 - smoothstep(0.08, ${p.bodyTop}, normY);
        float collarBlend = (1.0 - smoothstep(${p.collarBot}, ${p.collarTop}, normY)) * smoothstep(0.08, 0.24, abs(vRestPos.x));
        float holoZone = clamp(bodyZone + collarBlend * 0.32, 0.0, 1.0);

        if (uHasMap > 0.5 && holoZone > 0.01) {
          float fresBody = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 1.8);
          float foldShade = clamp(dot(N, L1) * 0.45 + 0.55, 0.25, 1.0);
          float bandWave = 0.5 + 0.5 * sin(vRestPos.x * 8.0 + vRestPos.y * 6.5 - uTime * 1.4);
          float glitchSlice = step(0.86, hash2(vec2(floor(vRestPos.y * 34.0), floor(uTime * 7.0))));
          float armorRibs = 0.92 + 0.08 * sin(vRestPos.y * 140.0 + abs(vRestPos.x) * 28.0);

          vec3 armorSteel = mix(synthMetal * 0.72, vec3(0.32, 0.36, 0.44) * foldShade * armorRibs, 0.58) * (0.92 + 0.10 * microGrid);
          vec3 holoPrism = mix(uRimPurple, uAccent, bandWave * 0.40);
          vec3 cyberTorso = armorSteel + holoPrism * (0.14 + fresBody * 0.42) + vec3(0.82, 0.88, 1.0) * (glitchSlice * 0.10 + fresBody * 0.18 + synthSpec * 0.35);
          col = mix(col, cyberTorso, holoZone * 0.72);
        }

        // Outer silhouette Fresnel rim only
        float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 3.4);
        float lowerRim = 1.0 - smoothstep(0.30, 0.41, normY);
        float backRim = 1.0 - smoothstep(${p.backRimMin}, ${p.backRimMax}, vRestPos.z);
        float outerContourOnly = clamp(
          smoothstep(0.30, 0.46, abs(vRestPos.x)) +
          smoothstep(0.84, 0.94, normY) +
          lowerRim +
          backRim,
          0.0,
          1.0
        );
        col += mix(uRimPurple, uAccent, 0.20 + uSpeak * 0.25) * fresnel * outerContourOnly * (0.48 + uSpeak * 0.22 + uGlitch * 0.35);

        // Moving holographic quantum scan-wave shimmer across the whole figure
        float scanPulse = scanWave * (0.14 + uGlitch * 0.28 + uSpeak * 0.14) + scanBand * 0.32;
        float fineScanLine = 0.5 + 0.5 * sin(vRestPos.y * 210.0 - uTime * 9.0);
        col += mix(uRimPurple, uAccent, fineScanLine) * scanPulse * (0.55 + 0.45 * fineScanLine);

        // Keep dark interior mouth mesh solid pitch-black (untinted by rim/scan beams)
        if (uHasMap < 0.5 && dot(uBaseColor, vec3(1.0)) < 0.05) {
          col = vec3(0.001, 0.001, 0.002);
        }

        // Smooth feather into #000000 at outer edges & very bottom
        float bottomFade = smoothstep(0.01, 0.16, normY);
        float shoulderMask = 1.0 - smoothstep(0.06, 0.36, normY);
        float sideFade = 1.0 - smoothstep(0.72, 1.02, abs(normX));
        float alpha = clamp(bottomFade * mix(1.0, sideFade, shoulderMask), 0.0, 1.0);

        // Volumetric bottom-to-top holographic materialization sweep (uReveal: 0 -> 1)
        if (uReveal < 0.995) {
          float sweepFront = mix(-0.12, 1.16, smoothstep(0.08, 0.96, uReveal));
          float solidBody = 1.0 - smoothstep(sweepFront - 0.16, sweepFront + 0.02, normY);
          float laserLine = exp(-pow((normY - sweepFront) / 0.018, 2.0)) * (1.0 - smoothstep(0.92, 1.0, uReveal));
          float ghostEdge = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.1);
          float scanSlice = 0.5 + 0.5 * sin(vRestPos.y * 190.0 - uTime * 16.0);
          vec3 ghostHolo = mix(uRimPurple, uAccent, 0.58) * (0.28 + 0.72 * scanSlice);

          col = mix(ghostHolo * (0.45 + ghostEdge * 1.15), col, solidBody);
          col += mix(uAccent, vec3(1.0), 0.55) * laserLine * 1.45;
          float revealAlpha = mix(clamp(ghostEdge * 0.75 * smoothstep(0.02, 0.25, uReveal) + laserLine * 0.9, 0.0, 0.85), 1.0, solidBody);
          alpha *= revealAlpha;
        }

        if (alpha < 0.02) discard;

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })

  return { material, uniforms }
}

function collectGlbRigAndMorphs(root: THREE.Object3D): Pick<LoadedGlbBust, 'jawMorphs' | 'blinkMorphs' | 'jawBones' | 'headBones'> {
  const jawMorphs: Array<{ mesh: THREE.Mesh; index: number }> = []
  const blinkMorphs: Array<{ mesh: THREE.Mesh; index: number }> = []
  const jawBones: THREE.Object3D[] = []
  const headBones: THREE.Object3D[] = []

  const jawKeys = ['jawopen', 'mouthopen', 'viseme_aa', 'viseme_o', 'mouth_open', 'talk']
  const blinkKeys = ['eyeblinkleft', 'eyeblinkright', 'blink', 'eyes_closed']

  root.traverse((obj) => {
    const lowerName = obj.name.toLowerCase()
    if (lowerName.includes('jaw')) jawBones.push(obj)
    if (lowerName === 'head' || lowerName.endsWith('_head') || lowerName.includes('neck')) {
      headBones.push(obj)
    }

    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh
      const dict = mesh.morphTargetDictionary
      if (dict) {
        Object.entries(dict).forEach(([key, index]) => {
          const lk = key.toLowerCase()
          if (jawKeys.some((k) => lk.includes(k))) jawMorphs.push({ mesh, index })
          if (blinkKeys.some((k) => lk.includes(k))) blinkMorphs.push({ mesh, index })
        })
      }
    }
  })

  return { jawMorphs, blinkMorphs, jawBones, headBones }
}

function createGlbParticleCloud(
  root: THREE.Object3D,
  accent: THREE.Color,
  maxPts = 2200,
): {
  points: THREE.Points
  uniforms: {
    uReveal: { value: number }
    uTime: { value: number }
    uAccent: { value: THREE.Color }
  }
} | null {
  root.updateMatrixWorld(true)
  const rawVerts: THREE.Vector3[] = []
  const tmp = new THREE.Vector3()

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return
    const mesh = obj as THREE.Mesh
    const pos = mesh.geometry?.attributes?.position
    if (!pos || pos.count === 0) return
    const step = Math.max(1, Math.floor(pos.count / 900))
    for (let i = 0; i < pos.count; i += step) {
      tmp.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      rawVerts.push(tmp.clone())
    }
  })

  if (rawVerts.length === 0) return null

  // Subsample evenly down to crisp optical dust points mapped onto the real head & shoulders
  const stride = Math.max(1, Math.floor(rawVerts.length / maxPts))
  const chosen: THREE.Vector3[] = []
  for (let i = 0; i < rawVerts.length && chosen.length < maxPts; i += stride) {
    chosen.push(rawVerts[i])
  }

  const positions = new Float32Array(chosen.length * 3)
  const seeds = new Float32Array(chosen.length * 3)
  chosen.forEach((v, i) => {
    positions[i * 3] = v.x
    positions[i * 3 + 1] = v.y
    positions[i * 3 + 2] = v.z
    seeds[i * 3] = Math.random() * Math.PI * 2
    seeds[i * 3 + 1] = (Math.random() - 0.5) * 2.0
    seeds[i * 3 + 2] = 0.45 + Math.random() * 0.95
  })

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3))

  const uniforms = {
    uReveal: { value: 1.0 },
    uTime: { value: 0.0 },
    uAccent: { value: accent.clone() },
  }

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uReveal;
      uniform float uTime;
      varying float vAlpha;
      varying float vMix;

      void main() {
        float collapse = 1.0 - smoothstep(0.0, 0.86, uReveal);
        float angle = aSeed.x + collapse * 2.4 * aSeed.z + uTime * 0.35 * collapse;
        float r = collapse * (0.28 + 0.72 * aSeed.z);

        vec3 p = position;
        p.x += cos(angle) * r * 0.85;
        p.z += sin(angle) * r * 0.85;
        p.y += aSeed.y * collapse * 0.42;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp((2.6 + 4.4 * collapse) * (3.2 / max(1.0, -mvPos.z)), 1.5, 9.5);

        float fadeIn = smoothstep(0.0, 0.14, uReveal);
        float fadeOut = 1.0 - smoothstep(0.72, 0.98, uReveal);
        vAlpha = fadeIn * fadeOut * (0.45 + 0.55 * aSeed.z);
        vMix = fract(aSeed.x * 0.3183);
      }
    `,
    fragmentShader: `
      uniform vec3 uAccent;
      varying float vAlpha;
      varying float vMix;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float core = 1.0 - smoothstep(0.06, 0.5, d);
        vec3 col = mix(vec3(0.78, 0.84, 1.0), uAccent, 0.45 + 0.55 * vMix);
        gl_FragColor = vec4(col, core * vAlpha * 0.85);
      }
    `,
  })

  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  return { points, uniforms }
}

export function HologramHead3D({
  botId,
  speakingEnergy,
  speakingEnergyRef: externalEnergyRef,
  isSpeaking,
  textActive = false,
  bootSignal = 0,
  onMaterialized,
  onLoadStateChange,
}: HologramHead3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const botRef = useRef<BotId>(botId)
  const energyRef = useRef(speakingEnergy)
  const externalEnergyRefHold = useRef(externalEnergyRef)
  externalEnergyRefHold.current = externalEnergyRef
  const speakingRef = useRef(isSpeaking)
  const textActiveRef = useRef(textActive)
  const revealRef = useRef(bootSignal > 0 ? 0.0 : 1.0)
  const wakeBlinkFiredRef = useRef(bootSignal === 0)
  const materializedCbRef = useRef(onMaterialized)
  materializedCbRef.current = onMaterialized
  const loadStateCbRef = useRef(onLoadStateChange)
  loadStateCbRef.current = onLoadStateChange
  const materializedNotifiedRef = useRef(bootSignal === 0)
  const ensureBotLoadedRef = useRef<((id: BotId) => void) | null>(null)
  const [contextVersion, setContextVersion] = useState(0)

  useEffect(() => {
    botRef.current = botId
    ensureBotLoadedRef.current?.(botId)
  }, [botId])

  useEffect(() => {
    if (bootSignal > 0) {
      revealRef.current = 0.0
      wakeBlinkFiredRef.current = false
      materializedNotifiedRef.current = false
    }
  }, [bootSignal])

  useEffect(() => {
    energyRef.current = speakingEnergy
  }, [speakingEnergy])

  useEffect(() => {
    speakingRef.current = isSpeaking
  }, [isSpeaking])

  useEffect(() => {
    textActiveRef.current = textActive
  }, [textActive])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const width = container.clientWidth || 680
    const height = container.clientHeight || 640

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100)
    const initialAspect = width / Math.max(height, 1)
    camera.position.set(0, 0.18, initialAspect < 1 ? 3.25 / Math.max(initialAspect, 0.72) : 3.25)

    const isCompactDevice = window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: isCompactDevice ? 'default' : 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.5 : 2))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    container.appendChild(renderer.domElement)

    // Built-in photorealistic depth bust fallback (for any bot missing a .glb file)
    const texLoader = new THREE.TextureLoader()
    const texVector = texLoader.load('/images/vector-bust.jpg?v=2')
    texVector.colorSpace = THREE.SRGBColorSpace
    const texLyra = texLoader.load('/images/lyra-bust.jpg?v=2')
    texLyra.colorSpace = THREE.SRGBColorSpace

    const uniforms = {
      uTex: { value: botRef.current === 'vector' ? texVector : texLyra },
      uTime: { value: 0 },
      uSpeak: { value: 0 },
      uGlitch: { value: 0 },
      uBlink: { value: 0 },
      uAccent: { value: new THREE.Color(botRef.current === 'vector' ? '#00F0B5' : '#FF9F43') },
      uIsMale: { value: botRef.current === 'vector' ? 1.0 : 0.0 },
    }

    const bustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uSpeak;
        uniform float uGlitch;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;

          vec4 c = texture2D(uTex, uv);
          float luma = dot(c.rgb, vec3(0.299, 0.587, 0.114));

          float headDist = length(vec2((uv.x - 0.5) * 1.45, (uv.y - 0.57) * 1.15));
          float dome = max(0.0, 1.0 - headDist * 1.55);
          float shoulderDome = max(0.0, 1.0 - abs(uv.x - 0.5) * 2.1) * smoothstep(0.0, 0.38, 0.42 - uv.y);

          pos.z += dome * 0.42 + shoulderDome * 0.22 + luma * 0.12;

          float mouthZone = exp(-pow((uv.x - 0.5) * 9.0, 2.0) - pow((uv.y - 0.42) * 12.0, 2.0));
          pos.y -= mouthZone * uSpeak * 0.032;
          pos.z += mouthZone * uSpeak * 0.035;

          float shoulderBand = 1.0 - smoothstep(0.10, 0.45, uv.y);
          float slice = step(0.86, fract(sin(floor(uv.y * 28.0 + uTime * 8.0) * 51.7) * 23.1));
          pos.x += slice * uGlitch * shoulderBand * sin(uTime * 38.0) * 0.055;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uSpeak;
        uniform float uGlitch;
        uniform float uBlink;
        uniform vec3 uAccent;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 uv = vUv;
          float shoulderMask = 1.0 - smoothstep(0.06, 0.42, uv.y);
          float hairMask = smoothstep(0.68, 0.88, uv.y) * smoothstep(0.18, 0.34, abs(uv.x - 0.5) + 0.15);

          float blockNoise = hash(floor(vec2(uv.x * 48.0, uv.y * 38.0)) + floor(uTime * 6.0));
          float meltOffset = (blockNoise - 0.5) * (0.022 * shoulderMask + 0.032 * uGlitch);
          vec2 sampleUv = clamp(uv + vec2(meltOffset * (0.4 + uSpeak * 0.7), 0.0), 0.002, 0.998);

          float caShift = (0.0035 + 0.011 * shoulderMask + 0.012 * uGlitch + 0.004 * uSpeak);
          float r = texture2D(uTex, clamp(sampleUv + vec2(caShift, 0.0), 0.002, 0.998)).r;
          float g = texture2D(uTex, sampleUv).g;
          float b = texture2D(uTex, clamp(sampleUv - vec2(caShift, 0.0), 0.002, 0.998)).b;
          vec3 baseCol = vec3(r, g, b);

          float luma = dot(baseCol, vec3(0.299, 0.587, 0.114));
          float silhouette = smoothstep(0.035, 0.14, luma);

          float dilate = 0.018;
          float s1 = dot(texture2D(uTex, clamp(uv + vec2(dilate, 0.0), 0.0, 1.0)).rgb, vec3(0.333));
          float s2 = dot(texture2D(uTex, clamp(uv - vec2(dilate, 0.0), 0.0, 1.0)).rgb, vec3(0.333));
          float s3 = dot(texture2D(uTex, clamp(uv + vec2(0.0, dilate), 0.0, 1.0)).rgb, vec3(0.333));
          float s4 = dot(texture2D(uTex, clamp(uv - vec2(0.0, dilate), 0.0, 1.0)).rgb, vec3(0.333));
          float auraRing = clamp((s1 + s2 + s3 + s4) * 0.55 - luma * 1.4, 0.0, 1.0);

          float gridBlock = hash(floor(uv * vec2(72.0, 56.0)) + floor(uTime * 4.0));
          vec3 holoShoulder = mix(baseCol, baseCol * (0.7 + 0.7 * gridBlock) + uAccent * 0.28, shoulderMask * 0.68);
          vec3 finalCol = mix(holoShoulder, baseCol, 1.0 - shoulderMask);

          float scan = 0.94 + 0.06 * sin(uv.y * 320.0 - uTime * 4.0);
          finalCol *= scan;

          float eyeBand = exp(-pow((uv.y - 0.595) * 48.0, 2.0)) *
                          (exp(-pow((uv.x - 0.425) * 26.0, 2.0)) + exp(-pow((uv.x - 0.575) * 26.0, 2.0)));
          finalCol *= (1.0 - clamp(eyeBand * uBlink * 0.85, 0.0, 0.85));

          vec3 auraCol = uAccent * (0.45 + uSpeak * 0.55);
          finalCol += auraCol * auraRing * (0.85 + hairMask * 0.45);
          finalCol += uAccent * uSpeak * 0.06 * silhouette;

          float edgeFade = smoothstep(0.02, 0.14, uv.x) * (1.0 - smoothstep(0.86, 0.98, uv.x)) *
                           smoothstep(0.02, 0.22, uv.y) * (1.0 - smoothstep(0.88, 0.98, uv.y));

          float alpha = clamp((silhouette + auraRing * 0.65) * edgeFade, 0.0, 1.0);
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
    })

    const meshGroup = new THREE.Group()
    const bustFallbackMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.35, 110, 110), bustMat)
    bustFallbackMesh.visible = false
    meshGroup.add(bustFallbackMesh)
    scene.add(meshGroup)

    // Load 3D .glb busts from /models/ on demand (prevents mobile GPU OOM from holding both 18-28MB GLBs at once)
    let disposed = false
    const glbBusts: Partial<Record<BotId, LoadedGlbBust>> = {}
    const glbLoading: Partial<Record<BotId, boolean>> = {}
    const glbFailed: Partial<Record<BotId, boolean>> = {}
    const gltfLoader = new GLTFLoader()

    const disposeBustResources = (bust: LoadedGlbBust) => {
      if (bust.particlePoints) {
        bust.particlePoints.geometry.dispose()
        ;(bust.particlePoints.material as THREE.Material).dispose()
      }
      bust.root.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return
        const mesh = obj as THREE.Mesh
        mesh.geometry?.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((mat) => {
          if (!mat) return
          const sm = mat as THREE.ShaderMaterial
          const tex = sm.uniforms?.uMap?.value as THREE.Texture | null | undefined
          if (tex && typeof tex.dispose === 'function') tex.dispose()
          mat.dispose()
        })
      })
      meshGroup.remove(bust.root)
    }

    const tryLoadGlbBust = async (id: BotId, urls: string[]) => {
      if (glbBusts[id]) {
        if (botRef.current === id) {
          loadStateCbRef.current?.({ active: false, pct: 100, phase: 'ready' })
        }
        return
      }
      if (glbLoading[id] || disposed) return
      glbLoading[id] = true
      if (botRef.current === id) {
        loadStateCbRef.current?.({ active: true, pct: 0, phase: 'downloading' })
      }
      try {
        if (isCompactDevice) {
          const otherId: BotId = id === 'vector' ? 'lyra' : 'vector'
          const otherBust = glbBusts[otherId]
          if (otherBust) {
            disposeBustResources(otherBust)
            delete glbBusts[otherId]
          }
        }
        for (const url of urls) {
          const unsubProgress = subscribeGlbProgress(url, (pct) => {
            if (!disposed && botRef.current === id && !glbBusts[id]) {
              loadStateCbRef.current?.({ active: true, pct, phase: 'downloading' })
            }
          })
          try {
            const cachedBuf = await fetchGlbCached(url)
            unsubProgress()
            if (!cachedBuf || disposed) continue
            if (botRef.current === id) {
              loadStateCbRef.current?.({ active: true, pct: 100, phase: 'parsing' })
            }
            const buffer = cachedBuf.slice(0)

            let parsedOk = false
            await new Promise<void>((resolve) => {
              gltfLoader.parse(
                buffer,
                '/models/',
                (gltf) => {
                  if (disposed) {
                    resolve()
                    return
                  }
                  const root = new THREE.Group()
                  const model = gltf.scene
                  const isLegacyScan = url.includes('head_scan_13') || url.includes('head_talking')
                  if (isLegacyScan) {
                    model.rotation.y = 0.142
                  }
                  model.updateMatrixWorld(true)

                  const box = new THREE.Box3().setFromObject(model, true)
                  const size = box.getSize(new THREE.Vector3())
                  const maxDim = Math.max(size.x, size.y, size.z, 0.001)
                  const scale = 2.05 / maxDim
                  model.scale.setScalar(scale)
                  model.updateMatrixWorld(true)

                  const scaledBox = new THREE.Box3().setFromObject(model, true)
                  const center = scaledBox.getCenter(new THREE.Vector3())
                  model.position.set(-center.x, -center.y - 0.02, -center.z)
                  model.updateMatrixWorld(true)
                  root.add(model)

                  const finalBox = new THREE.Box3().setFromObject(root, true)
                  const maxAbsX = Math.max(Math.abs(finalBox.min.x), Math.abs(finalBox.max.x))

                  const accentColor = new THREE.Color(id === 'vector' ? '#00F0B5' : '#FF9F43')
                  const shaderUniforms: LoadedGlbBust['shaderUniforms'] = []

                  root.traverse((obj) => {
                    if (!(obj as THREE.Mesh).isMesh) return
                    const mesh = obj as THREE.Mesh
                    mesh.frustumCulled = false
                    const dict = mesh.morphTargetDictionary
                    const lowerMeshName = mesh.name.toLowerCase()
                    const meshHasJawMorph = Boolean(
                      (dict && Object.keys(dict).some((k) => k.toLowerCase().includes('jaw') || k.toLowerCase().includes('mouth'))) ||
                        lowerMeshName.includes('mouth') ||
                        lowerMeshName.includes('teeth'),
                    )
                    if (Array.isArray(mesh.material)) {
                      mesh.material = mesh.material.map((m) => {
                        const wrapped = createGlbHoloMaterial(
                          m,
                          accentColor,
                          finalBox.min.y,
                          finalBox.max.y,
                          maxAbsX,
                          id,
                          meshHasJawMorph,
                        )
                        shaderUniforms.push(wrapped.uniforms)
                        return wrapped.material
                      })
                    } else if (mesh.material) {
                      const wrapped = createGlbHoloMaterial(
                        mesh.material,
                        accentColor,
                        finalBox.min.y,
                        finalBox.max.y,
                        maxAbsX,
                        id,
                        meshHasJawMorph,
                      )
                      shaderUniforms.push(wrapped.uniforms)
                      mesh.material = wrapped.material
                    }
                  })

                  const rigInfo = collectGlbRigAndMorphs(root)
                  const particleCloud = createGlbParticleCloud(root, accentColor, isCompactDevice ? 900 : 2200)
                  if (particleCloud) {
                    root.add(particleCloud.points)
                  }
                  if (disposed || botRef.current !== id && isCompactDevice) {
                    const tempBust: LoadedGlbBust = {
                      root,
                      shaderUniforms,
                      particlePoints: particleCloud?.points ?? null,
                      particleUniforms: particleCloud?.uniforms ?? null,
                      ...rigInfo,
                    }
                    disposeBustResources(tempBust)
                    resolve()
                    return
                  }
                  root.visible = botRef.current === id
                  meshGroup.add(root)
                  glbBusts[id] = {
                    root,
                    shaderUniforms,
                    particlePoints: particleCloud?.points ?? null,
                    particleUniforms: particleCloud?.uniforms ?? null,
                    ...rigInfo,
                  }
                  parsedOk = true
                  if (botRef.current === id) {
                    loadStateCbRef.current?.({ active: false, pct: 100, phase: 'ready' })
                  }
                  resolve()
                },
                () => resolve(),
              )
            })
            if (parsedOk) return
          } catch {
            // Try next fallback URL
          } finally {
            unsubProgress()
          }
        }
        glbFailed[id] = true
        if (botRef.current === id) {
          loadStateCbRef.current?.({ active: false, pct: 100, phase: 'ready' })
          if (!materializedNotifiedRef.current) {
            materializedNotifiedRef.current = true
            materializedCbRef.current?.()
          }
        }
      } finally {
        glbLoading[id] = false
      }
    }

    const ensureBotLoaded = (id: BotId) => {
      void tryLoadGlbBust(id, GLB_URLS[id])
    }
    ensureBotLoadedRef.current = ensureBotLoaded
    ensureBotLoaded(botRef.current)

    const pointer = new THREE.Vector2(0, 0)
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      const nx = (e.clientX / w) * 2 - 1
      const ny = -(e.clientY / h) * 2 + 1
      if (Number.isFinite(nx)) pointer.x = THREE.MathUtils.clamp(nx, -1, 1)
      if (Number.isFinite(ny)) pointer.y = THREE.MathUtils.clamp(ny, -1, 1)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      if (w <= 0 || h <= 0) return
      const aspect = w / h
      camera.aspect = aspect
      camera.position.z = aspect < 1 ? 3.25 / Math.max(aspect, 0.72) : 3.25
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(container)
    window.addEventListener('resize', onResize)
    requestAnimationFrame(onResize)

    const cyan = new THREE.Color('#00F0B5')
    const amber = new THREE.Color('#FF9F43')

    let raf = 0
    let contextLost = false
    let lastTime = performance.now()
    let smoothSpeak = 0
    let smoothTalkPresence = 0
    let smoothFemaleTalk = 0
    let smoothYaw = 0
    let smoothPitch = 0
    let nextBlink = 2.2

    const animate = (now: number) => {
      if (disposed || contextLost || document.hidden) {
        raf = 0
        return
      }
      const rawDt = Number.isFinite(now) ? (now - lastTime) / 1000 : 0
      const dt = THREE.MathUtils.clamp(rawDt, 0, 0.05)
      lastTime = Number.isFinite(now) ? now : lastTime
      const t = (Number.isFinite(now) ? now : lastTime) * 0.001

      const currentBot = botRef.current
      const isMale = currentBot === 'vector'
      const targetColor = isMale ? cyan : amber
      uniforms.uTex.value = isMale ? texVector : texLyra
      uniforms.uIsMale.value = isMale ? 1.0 : 0.0
      uniforms.uAccent.value.lerp(targetColor, 0.12)
      uniforms.uTime.value = t

      // Drive jaw & conversational cadence strictly while audio speech is active (closes immediately when paused/stopped)
      const activeEnergy = externalEnergyRefHold.current ? externalEnergyRefHold.current.current : energyRef.current
      const syllablePhase = Math.sin(t * 9.4) * 0.56 + Math.sin(t * 15.1) * 0.44
      const talkWave = Math.pow(Math.abs(syllablePhase), isCompactDevice ? 0.78 : 1.0) * (isCompactDevice ? 0.86 : 0.72)
      const boostedEnergy = Math.pow(THREE.MathUtils.clamp(activeEnergy, 0, 1), isCompactDevice ? 0.65 : 0.85)
      const rawEnergy = speakingRef.current
        ? THREE.MathUtils.clamp(
            boostedEnergy * (isCompactDevice ? 0.85 : 0.65) + talkWave * (isCompactDevice ? 0.72 : 0.55),
            isCompactDevice ? 0.08 : 0.14,
            isCompactDevice ? 0.98 : 0.88,
          )
        : 0
      smoothSpeak = THREE.MathUtils.damp(smoothSpeak, rawEnergy, speakingRef.current ? (isCompactDevice ? 24 : 18) : 28, dt)
      smoothTalkPresence = THREE.MathUtils.damp(smoothTalkPresence, speakingRef.current ? 1 : 0, speakingRef.current ? 9 : 7, dt)
      uniforms.uSpeak.value = smoothSpeak

      // Expressive speaking posture envelope synced to active speech
      const femaleAmpTarget = speakingRef.current
        ? THREE.MathUtils.clamp(boostedEnergy * 0.75 + talkWave * 0.65, 0.22, 1.0)
        : 0
      smoothFemaleTalk = THREE.MathUtils.damp(smoothFemaleTalk, femaleAmpTarget, speakingRef.current ? 12 : 22, dt)

      // Periodic signal-interference bursts + subtle voice-linked glitch cadence
      const cycle = t % 3.6
      const burstPulse = cycle > 3.12 ? 0.65 + 0.35 * Math.sin(t * 48) : 0.10
      const glitchVal = Math.min(1, Math.max(burstPulse, smoothSpeak * 0.48))
      uniforms.uGlitch.value = glitchVal

      let blinkVal = 0
      if (t > nextBlink) {
        const phase = t - nextBlink
        // Crisp 140ms human blink (fast shut ~45ms, smooth open ~95ms)
        if (phase < 0.045) {
          blinkVal = phase / 0.045
        } else if (phase < 0.140) {
          blinkVal = 1.0 - (phase - 0.045) / 0.095
        } else {
          nextBlink = t + 3.1 + Math.random() * 1.9
        }
      }
      uniforms.uBlink.value = blinkVal

      // Toggle between loaded 3D .glb bust and fallback (only visible if .glb genuinely fails to load)
      const activeGlb = glbBusts[currentBot]
      const vecGlb = glbBusts.vector
      const lyraGlb = glbBusts.lyra
      if (vecGlb) vecGlb.root.visible = currentBot === 'vector'
      if (lyraGlb) lyraGlb.root.visible = currentBot === 'lyra'
      bustFallbackMesh.visible = Boolean(!activeGlb && glbFailed[currentBot])

      const targetYaw = THREE.MathUtils.clamp(pointer.x * 0.34 + Math.sin(t * 0.5) * 0.04, -0.38, 0.38)
      const targetPitch = THREE.MathUtils.clamp(-pointer.y * 0.16, -0.16, 0.16)
      smoothYaw = Number.isFinite(smoothYaw) ? THREE.MathUtils.clamp(THREE.MathUtils.damp(smoothYaw, targetYaw, 5.5, dt), -0.38, 0.38) : 0
      smoothPitch = Number.isFinite(smoothPitch) ? THREE.MathUtils.clamp(THREE.MathUtils.damp(smoothPitch, targetPitch, 5.5, dt), -0.16, 0.16) : 0

      if (activeGlb) {
        // Advance volumetric 3D materialization reveal (0 -> 1) cleanly once the real GLB mesh is present
        if (revealRef.current < 1.0) {
          revealRef.current = Math.min(1.0, revealRef.current + dt / 1.72)
        }
        const rev = revealRef.current
        if (rev >= 0.84 && !materializedNotifiedRef.current) {
          materializedNotifiedRef.current = true
          materializedCbRef.current?.()
        }
        const awakeEase = 1 - Math.pow(1 - rev, 3)
        const wakePitch = (1 - awakeEase) * -0.17
        const wakeBlink =
          rev > 0.78 && rev < 0.94
            ? Math.sin(((rev - 0.78) / 0.16) * Math.PI)
            : 0
        const combinedBlink = Math.max(blinkVal, wakeBlink)

        // Keep shoulders anchored; drive natural head nods & expressive speech turns (stronger on mobile where cursor isn't hovering)
        meshGroup.rotation.set(0, 0, 0)
        meshGroup.position.set(0, 0, 0)
        const isLyraBot = currentBot === 'lyra'
        const mobileNod = isCompactDevice
          ? smoothSpeak * 0.048 +
            Math.sin(t * 4.5) * smoothSpeak * 0.042 +
            Math.sin(t * 1.85) * smoothTalkPresence * 0.032
          : 0
        const mobileTurn = isCompactDevice
          ? Math.sin(t * 1.45) * smoothTalkPresence * 0.085 + Math.sin(t * 0.65) * 0.048
          : 0
        const baseTalkNod = isLyraBot
          ? smoothFemaleTalk * 0.018 + Math.sin(t * 5.2) * smoothFemaleTalk * 0.012
          : smoothSpeak * 0.014 + Math.sin(t * 4.6) * smoothSpeak * 0.012
        const baseTalkTurn = isLyraBot
          ? Math.sin(t * 2.1) * smoothFemaleTalk * 0.022
          : Math.sin(t * 1.9) * smoothSpeak * 0.016
        const finalYaw = THREE.MathUtils.clamp(
          (isLyraBot ? smoothYaw * 0.58 : smoothYaw) + baseTalkTurn + mobileTurn,
          -0.38,
          0.38,
        )
        const finalPitch = THREE.MathUtils.clamp(
          (isLyraBot ? THREE.MathUtils.clamp(smoothPitch * 0.55, -0.09, 0.09) : smoothPitch) +
            baseTalkNod +
            mobileNod +
            wakePitch,
          isLyraBot ? -0.24 : -0.32,
          0.20,
        )
        activeGlb.root.position.y = 0

        if (activeGlb.particlePoints && activeGlb.particleUniforms) {
          activeGlb.particlePoints.visible = rev < 0.995
          activeGlb.particleUniforms.uReveal.value = rev
          activeGlb.particleUniforms.uTime.value = t
          activeGlb.particleUniforms.uAccent.value.lerp(targetColor, 0.12)
        }

        const maxMorphOpen = isCompactDevice ? (isLyraBot ? 0.98 : 0.96) : (isLyraBot ? 0.95 : 0.85)
        activeGlb.jawMorphs.forEach(({ mesh, index }) => {
          if (mesh.morphTargetInfluences) {
            mesh.morphTargetInfluences[index] = THREE.MathUtils.clamp(smoothSpeak, 0, maxMorphOpen)
          }
        })
        activeGlb.blinkMorphs.forEach(({ mesh, index }) => {
          if (mesh.morphTargetInfluences) {
            mesh.morphTargetInfluences[index] = combinedBlink
          }
        })
        activeGlb.jawBones.forEach((b) => {
          b.rotation.x = smoothSpeak * (isCompactDevice ? 0.18 : 0.14)
        })
        activeGlb.headBones.forEach((b) => {
          b.rotation.y = finalYaw * 0.4
          b.rotation.x = finalPitch * 0.4
        })
        activeGlb.shaderUniforms.forEach((u) => {
          u.uTime.value = t
          u.uSpeak.value = smoothSpeak
          u.uGlitch.value = glitchVal
          u.uBlink.value = combinedBlink
          u.uReveal.value = rev
          u.uHeadYaw.value = finalYaw
          u.uHeadPitch.value = finalPitch
          u.uAccent.value.lerp(targetColor, 0.12)
        })
      } else {
        meshGroup.rotation.y = THREE.MathUtils.damp(meshGroup.rotation.y, pointer.x * 0.22 + Math.sin(t * 0.42) * 0.035, 5.0, dt)
        meshGroup.rotation.x = THREE.MathUtils.damp(meshGroup.rotation.x, -pointer.y * 0.12, 5.0, dt)
        meshGroup.position.y = Math.sin(t * 1.15) * 0.02 - 0.06
      }

      renderer.render(scene, camera)
      if (!disposed && !contextLost && !document.hidden) {
        raf = requestAnimationFrame(animate)
      } else {
        raf = 0
      }
    }

    const startLoop = () => {
      if (disposed || contextLost || document.hidden || raf !== 0) return
      lastTime = performance.now()
      raf = requestAnimationFrame(animate)
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      } else {
        startLoop()
      }
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      contextLost = true
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const onContextRestored = () => {
      contextLost = false
      setContextVersion((v) => v + 1)
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored)

    startLoop()

    return () => {
      disposed = true
      ensureBotLoadedRef.current = null
      if (raf) cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)
      resizeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      Object.values(glbBusts).forEach((b) => {
        if (b) disposeBustResources(b)
      })
      bustFallbackMesh.geometry.dispose()
      bustMat.dispose()
      texVector.dispose()
      texLyra.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [contextVersion])

  return (
    <div
      ref={mountRef}
      className="holo-head-canvas"
    />
  )
}
