import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { soundEngine } from '../audio/soundEngine'

interface PortalCapsule3DProps {
  entered: boolean
  opened: boolean
  active?: boolean
  onActivate: () => void
}

function createBrushedAluminumTextures(): { bumpTex: THREE.CanvasTexture; roughTex: THREE.CanvasTexture } {
  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = 512
  bumpCanvas.height = 512
  const bCtx = bumpCanvas.getContext('2d')!
  const bImg = bCtx.createImageData(512, 512)
  const bd = bImg.data

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = 512
  roughCanvas.height = 512
  const rCtx = roughCanvas.getContext('2d')!
  const rImg = rCtx.createImageData(512, 512)
  const rd = rImg.data

  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let y = 0; y < 512; y++) {
    const rowStreak = (rand() - 0.5) * 26
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4
      const fineNoise = (rand() - 0.5) * 18
      const bv = Math.max(0, Math.min(255, Math.round(128 + rowStreak + fineNoise)))
      // Roughness centered high (~195) so roughness scalar 0.22 stays crisp ~0.16..0.20 with metallic micro-bands
      const rv = Math.max(150, Math.min(245, Math.round(196 + rowStreak * 1.15 + fineNoise * 0.7)))
      bd[i] = bd[i + 1] = bd[i + 2] = bv
      bd[i + 3] = 255
      rd[i] = rd[i + 1] = rd[i + 2] = rv
      rd[i + 3] = 255
    }
  }
  bCtx.putImageData(bImg, 0, 0)
  rCtx.putImageData(rImg, 0, 0)

  const bumpTex = new THREE.CanvasTexture(bumpCanvas)
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping
  bumpTex.repeat.set(2.5, 2.5)
  bumpTex.needsUpdate = true

  const roughTex = new THREE.CanvasTexture(roughCanvas)
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping
  roughTex.repeat.set(2.5, 2.5)
  roughTex.needsUpdate = true

  return { bumpTex, roughTex }
}

function createBottomPetalTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 768
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  // Balanced neutral brushed silver so metallic reflections stay crisp without white blowout
  const grad = ctx.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#c6ccd6')
  grad.addColorStop(0.5, '#d1d7e0')
  grad.addColorStop(1, '#bac1cc')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Subtle machined horizontal micro-lines
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  for (let y = 0; y < h; y += 2) {
    ctx.fillRect(0, y, w, 1)
  }

  // Recessed X dot-matrix acoustic grille (matching lower-petal micro perforations)
  const cx = w * 0.5
  const cy = h * 0.625
  const step = 16
  for (let i = -2; i <= 2; i++) {
    const pts: [number, number][] =
      i === 0
        ? [[cx, cy]]
        : [
            [cx + i * step, cy + i * step],
            [cx + i * step, cy - i * step],
          ]
    for (const [px, py] of pts) {
      // Tiny rim catchlight on bottom edge of micro-hole
      ctx.beginPath()
      ctx.arc(px, py + 1.2, 3.2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.45)'
      ctx.fill()
      // Dark acoustic bore
      ctx.beginPath()
      ctx.arc(px, py, 2.8, 0, Math.PI * 2)
      ctx.fillStyle = '#383d47'
      ctx.fill()
    }
  }

  // Original "2126" laser-etched insignia beneath the X speaker grille
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 42px "Space Grotesk", "Inter", system-ui, sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.42)'
  ctx.fillText('2126', cx, h * 0.775 + 1.5)
  ctx.fillStyle = '#303540'
  ctx.fillText('2126', cx, h * 0.775)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function makeReuleauxShape(radiusScale: number): THREE.Shape {
  const s = new THREE.Shape()
  const steps = 160
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2
    // Taut 3-fold convex rounded triangle pointing DOWN (-Y = 270 deg), zero inward pinch
    const phase = theta + Math.PI / 2
    const r = radiusScale * (1.0 + 0.068 * Math.cos(3 * phase) + 0.012 * Math.cos(6 * phase))
    const x = Math.cos(theta) * r
    const y = Math.sin(theta) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

function makeSectorWindowShape(scale = 1): THREE.Shape {
  // Top diffuser window (+90 deg sector), tight dark bezel pocket framed directly between the upper petals
  const s = new THREE.Shape()
  const steps = 36
  const startAng = THREE.MathUtils.degToRad(56)
  const endAng = THREE.MathUtils.degToRad(124)
  const outerPoints: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const theta = THREE.MathUtils.lerp(startAng, endAng, i / steps)
    const phase = theta + Math.PI / 2
    const r = 0.878 * scale * (1.0 + 0.068 * Math.cos(3 * phase) + 0.012 * Math.cos(6 * phase))
    outerPoints.push(new THREE.Vector2(Math.cos(theta) * r, Math.sin(theta) * r))
  }

  const rightTop = outerPoints[0]
  const leftTop = outerPoints[outerPoints.length - 1]

  s.moveTo(rightTop.x - 0.018 * scale, rightTop.y - 0.044 * scale)
  s.quadraticCurveTo(rightTop.x + 0.008 * scale, rightTop.y - 0.004 * scale, outerPoints[2].x, outerPoints[2].y)
  for (let i = 3; i < outerPoints.length - 2; i++) {
    s.lineTo(outerPoints[i].x, outerPoints[i].y)
  }
  s.quadraticCurveTo(leftTop.x - 0.008 * scale, leftTop.y - 0.004 * scale, leftTop.x + 0.018 * scale, leftTop.y - 0.044 * scale)

  s.lineTo(-0.048 * scale, 0.42 * scale)
  s.quadraticCurveTo(0, 0.398 * scale, 0.048 * scale, 0.42 * scale)
  s.closePath()
  return s
}

function makeSectorPetalShape(): THREE.Shape {
  // Wide CNC aluminum sector petal pre-inset by bevelSize (0.036)
  const s = new THREE.Shape()
  s.moveTo(0, -0.048)
  s.lineTo(0.264, -0.200)
  s.quadraticCurveTo(0.288, -0.214, 0.285, -0.252)
  s.lineTo(0.252, -0.80)
  s.quadraticCurveTo(0.246, -0.922, 0.105, -0.935)
  s.quadraticCurveTo(0, -0.946, -0.105, -0.935)
  s.quadraticCurveTo(-0.246, -0.922, -0.252, -0.80)
  s.lineTo(-0.285, -0.252)
  s.quadraticCurveTo(-0.288, -0.214, -0.264, -0.200)
  s.closePath()
  return s
}

function normalizePetalUVs(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const u = THREE.MathUtils.clamp((x + 0.31) / 0.62, 0.01, 0.99)
    const v = THREE.MathUtils.clamp((y + 0.965) / 0.965, 0.01, 0.99)
    uv.setXY(i, u, v)
  }
  uv.needsUpdate = true
}

export function PortalCapsule3D({ entered, opened, active = true, onActivate: _onActivate }: PortalCapsule3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const enteredRef = useRef(entered)
  const openedRef = useRef(opened)
  const activeRef = useRef(active)
  const hoveredRef = useRef(false)
  const resumeLoopRef = useRef<(() => void) | null>(null)
  const [contextVersion, setContextVersion] = useState(0)

  useEffect(() => {
    enteredRef.current = entered
  }, [entered])

  useEffect(() => {
    openedRef.current = opened
  }, [opened])

  useEffect(() => {
    activeRef.current = active
    if (active) {
      resumeLoopRef.current?.()
    }
  }, [active])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const getViewportSize = () => {
      const stage =
        window.innerWidth > 640
          ? (container.closest('.capsule-stage') as HTMLElement | null)
          : null
      const el = stage ?? container
      return { w: el.clientWidth, h: el.clientHeight }
    }

    const scene = new THREE.Scene()
    const initialSize = getViewportSize()
    const width = initialSize.w || 720
    const height = initialSize.h || 560

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100)
    const initialAspect = width / Math.max(height, 1)
    camera.position.set(0, 0.02, initialAspect < 1 ? 6.2 / Math.max(initialAspect, 0.68) : 6.2)

    const isCompactDevice = window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: isCompactDevice ? 'default' : 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.75 : 2))
    renderer.setSize(width, height)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.94
    container.appendChild(renderer.domElement)

    const pmrem = new THREE.PMREMGenerator(renderer)
    // Balanced high-contrast studio lightroom (rich dark floor + crisp softboxes without blowing highlights)
    const studioScene = new RoomEnvironment()
    const softboxOverhead = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 7),
      new THREE.MeshBasicMaterial({ color: '#e6ebf2', side: THREE.DoubleSide }),
    )
    softboxOverhead.position.set(1.2, 8.5, 4.2)
    softboxOverhead.rotation.x = Math.PI * 0.42
    studioScene.add(softboxOverhead)

    const sideStripLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 12),
      new THREE.MeshBasicMaterial({ color: '#c8d0dc', side: THREE.DoubleSide }),
    )
    sideStripLeft.position.set(-9, 1.5, 4.5)
    sideStripLeft.rotation.y = Math.PI * 0.35
    studioScene.add(sideStripLeft)

    const darkFloorContrast = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: '#1b2029', side: THREE.DoubleSide }),
    )
    darkFloorContrast.position.set(0, -6.5, 1.5)
    darkFloorContrast.rotation.x = -Math.PI * 0.45
    studioScene.add(darkFloorContrast)

    const envTex = pmrem.fromScene(studioScene, 0.025).texture
    scene.environment = envTex
    scene.environmentIntensity = 1.05

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.85)
    keyLight.position.set(3.4, 5.2, 4.8)
    scene.add(keyLight)

    const topFill = new THREE.DirectionalLight('#e2e8f0', 0.45)
    topFill.position.set(-3.2, 4.2, 3.6)
    scene.add(topFill)

    const rimDarkContrast = new THREE.DirectionalLight('#7c8da6', 1.05)
    rimDarkContrast.position.set(-4.5, -2.6, 2.2)
    scene.add(rimDarkContrast)

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)

    const { bumpTex: microBumpTex, roughTex: microRoughTex } = createBrushedAluminumTextures()
    const bottomFaceTex = createBottomPetalTexture()

    const brushedSilverMat = new THREE.MeshPhysicalMaterial({
      color: '#c4cad4',
      metalness: 0.90,
      roughness: 0.24,
      roughnessMap: microRoughTex,
      bumpMap: microBumpTex,
      bumpScale: 0.0028,
      anisotropy: 0.32,
      anisotropyRotation: 0,
      clearcoat: 0.10,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.18,
    })

    const bottomPetalMat = new THREE.MeshPhysicalMaterial({
      map: bottomFaceTex,
      metalness: 0.89,
      roughness: 0.24,
      roughnessMap: microRoughTex,
      bumpMap: microBumpTex,
      bumpScale: 0.0024,
      anisotropy: 0.30,
      anisotropyRotation: 0,
      clearcoat: 0.10,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.16,
    })

    const darkWellMat = new THREE.MeshStandardMaterial({
      color: '#15181e',
      metalness: 0.42,
      roughness: 0.56,
    })

    const diffuserMat = new THREE.MeshStandardMaterial({
      color: '#f7f9fc',
      emissive: '#ffffff',
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.02,
    })

    const yCoreMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.98,
    })

    // 1. Sculpted Rounded Reuleaux Outer Silver Shell
    const chassisGeo = new THREE.ExtrudeGeometry(makeReuleauxShape(0.955), {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.095,
      bevelSize: 0.058,
      bevelSegments: 6,
    })
    chassisGeo.translate(0, 0, -0.255)
    rootGroup.add(new THREE.Mesh(chassisGeo, brushedSilverMat))

    // 2 & 3. Three Dark Recessed Window Bezels Hosting Milky-White Diffuser Pads (keeps outer body 100% solid metal!)
    const windowBezelGeo = new THREE.ExtrudeGeometry(makeSectorWindowShape(1.055), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
    windowBezelGeo.translate(0, 0, 0.088)

    const padGeo = new THREE.ExtrudeGeometry(makeSectorWindowShape(0.965), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 3,
    })
    padGeo.translate(0, 0, 0.104)

    ;[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
      const winGroup = new THREE.Group()
      winGroup.rotation.z = -ang
      winGroup.add(new THREE.Mesh(windowBezelGeo, darkWellMat))
      winGroup.add(new THREE.Mesh(padGeo, diffuserMat))
      rootGroup.add(winGroup)
    })

    // Recessed center pocket strictly behind the inner Y hub so the Y slit glows against dark depth
    const centerWell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), darkWellMat)
    centerWell.rotation.x = Math.PI / 2
    centerWell.position.z = 0.105
    rootGroup.add(centerWell)

    // 4. Central Glowing White Y-Core Inside the Gap Behind the Petals (crisp tapered Y-light)
    const yCoreGroup = new THREE.Group()
    yCoreGroup.position.set(0, 0, 0.148)
    ;[Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6].forEach((rayAng) => {
      const armGeo = new THREE.CylinderGeometry(0.012, 0.054, 0.27, 8)
      const armMesh = new THREE.Mesh(armGeo, yCoreMat)
      armMesh.position.set(Math.cos(rayAng) * 0.135, Math.sin(rayAng) * 0.135, 0)
      armMesh.rotation.z = rayAng - Math.PI / 2
      yCoreGroup.add(armMesh)
    })
    const yHub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.045, 24), yCoreMat)
    yHub.rotation.x = Math.PI / 2
    yCoreGroup.add(yHub)
    rootGroup.add(yCoreGroup)

    // 5. Three Wide Chamfered Silver Sector Petals (Meeting Tightly Along Y-Seam, Sliding Apart on Hover)
    const wingGeo = new THREE.ExtrudeGeometry(makeSectorPetalShape(), {
      depth: 0.088,
      bevelEnabled: true,
      bevelThickness: 0.038,
      bevelSize: 0.036,
      bevelSegments: 5,
    })
    wingGeo.translate(0, 0, -0.044)
    normalizePetalUVs(wingGeo)

    // idx 0 = Bottom (-Y), idx 1 = Top-Right (+30 deg), idx 2 = Top-Left (+150 deg)
    const petalAngles = [0, (Math.PI * 2) / 3, -(Math.PI * 2) / 3]
    const petals: { slider: THREE.Group; hinge: THREE.Group }[] = []

    petalAngles.forEach((ang, idx) => {
      const sector = new THREE.Group()
      sector.rotation.z = ang

      const slider = new THREE.Group()
      slider.position.set(0, -0.012, 0.185)

      const hinge = new THREE.Group()
      hinge.position.set(0, -0.94, 0)

      const wingMesh = new THREE.Mesh(wingGeo, idx === 0 ? bottomPetalMat : brushedSilverMat)
      wingMesh.position.set(0, 0.94, 0)
      if (idx === 0) wingMesh.renderOrder = 10
      hinge.add(wingMesh)

      slider.add(hinge)
      sector.add(slider)
      rootGroup.add(sector)
      petals.push({ slider, hinge })
    })

    // 6. Soft Additive White GLSL Bloom Halo Over the Center Y-Junction (Before & After Hover)
    const yBloomMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uHover: { value: 0 },
        uFade: { value: 1 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uHover;
        uniform float uFade;
        varying vec2 vUv;

        float distToSegment(vec2 p, vec2 a, vec2 b) {
          vec2 pa = p - a, ba = b - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          return length(pa - ba * h);
        }

        void main() {
          vec2 p = (vUv - 0.5) * 1.1;
          vec2 o = vec2(0.0, 0.0);
          float len = mix(0.28, 0.33, uHover);

          // 3 Y arms at +90, +210, +330 deg
          float dTop = distToSegment(p, o, vec2(0.0, len));
          float dBL  = distToSegment(p, o, vec2(-0.866 * len, -0.5 * len));
          float dBR  = distToSegment(p, o, vec2( 0.866 * len, -0.5 * len));
          float dY = min(dTop, min(dBL, dBR));

          float r = length(p);
          float armFalloff = smoothstep(len + 0.035, 0.02, r);
          float haloSpread = mix(0.015, 0.025, uHover);
          float armGlow = exp(-dY / haloSpread) * armFalloff * mix(0.55, 0.85, uHover);
          float coreCenter = exp(-r * r * 140.0) * mix(0.18, 0.34, uHover);

          float intensity = clamp(armGlow + coreCenter, 0.0, 1.0) * uFade;
          gl_FragColor = vec4(vec3(0.98, 0.99, 1.0), intensity * mix(0.38, 0.62, uHover));
        }
      `,
    })
    const yBloomPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), yBloomMat)
    yBloomPlane.position.set(0, 0, 0.305)
    yBloomPlane.renderOrder = 15
    rootGroup.add(yBloomPlane)

    // 7. Futuristic Electric-Blue / Cyan Volumetric Projection Beam (Stage 2)
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color('#dffaff') },
        uColorMid: { value: new THREE.Color('#00d4ff') },
        uColorDeep: { value: new THREE.Color('#2563eb') },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform float uTime;
        uniform vec3 uColorCore;
        uniform vec3 uColorMid;
        uniform vec3 uColorDeep;
        varying vec2 vUv;
        void main() {
          vec2 p = vec2((vUv.x - 0.5) * 1.4, vUv.y);
          float halfW = mix(0.15, 0.48, vUv.y);
          float dx = abs(vUv.x - 0.5) / halfW;
          float radialMask = smoothstep(1.0, 0.08, dx);

          float safeX = smoothstep(0.05, 0.25, vUv.x) * smoothstep(0.95, 0.75, vUv.x);
          float vertMask = smoothstep(0.10, 0.34, vUv.y) * smoothstep(0.96, 0.18, vUv.y);

          float angle = atan(p.x, p.y + 0.14);
          float r1 = pow(0.5 + 0.5 * sin(angle * 22.0 + uTime * 0.45), 2.3);
          float r2 = pow(0.5 + 0.5 * cos(angle * 36.0 - uTime * 0.3), 2.8);
          float rays = 0.38 + 0.62 * r1 + 0.36 * r2;

          float distFromOrigin = length(vec2((vUv.x - 0.5) * 1.9, vUv.y - 0.15));
          float coreGlow = exp(-distFromOrigin * 4.4) * 0.65;

          vec3 rayGrad = mix(uColorMid, uColorDeep, smoothstep(0.15, 0.85, vUv.y));
          vec3 col = mix(rayGrad, uColorCore, clamp(coreGlow * 1.15, 0.0, 1.0));
          float alpha = (radialMask * vertMask * safeX * rays * 0.48 + coreGlow * safeX * vertMask * 0.72) * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.68));
        }
      `,
    })
    const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), beamMat)
    beamPlane.position.set(0, 0.66, 0.36)
    scene.add(beamPlane)

    // 8. Normal-Mapped Liquid Water-Ripple Surface
    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uFade: { value: 1 },
        uImpact: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFade;
        uniform float uImpact;
        varying vec2 vUv;

        float waveHeight(vec2 p, float t, float imp) {
          float r = length(p);
          float angle = atan(p.y, p.x);

          float mainTrain = sin(r * 24.0 - t * 2.5) * exp(-r * 1.15);
          float fine = sin(r * 44.0 - t * 3.8 + sin(angle * 3.0) * 0.35) * 0.32 * exp(-r * 1.4);
          float splashDist = r - imp * 0.42;
          float splash = sin(splashDist * 20.0) * exp(-splashDist * splashDist * 14.0) * 1.5;
          float micro = sin(p.x * 9.0 + t * 0.8) * cos(p.y * 8.0 - t * 0.7) * 0.08;

          return (mainTrain + fine + splash + micro) * smoothstep(1.35, 0.05, r);
        }

        void main() {
          vec2 p = (vUv - 0.5) * vec2(2.15, 1.75);
          float r = length(p);
          float eps = 0.012;

          float hC = waveHeight(p, uTime, uImpact);
          float hX = waveHeight(p + vec2(eps, 0.0), uTime, uImpact);
          float hY = waveHeight(p + vec2(0.0, eps), uTime, uImpact);

          vec3 N = normalize(vec3((hC - hX) * 3.2, 1.0, (hC - hY) * 3.2));
          vec3 V = normalize(vec3(0.0, 0.38, 0.92));
          vec3 L1 = normalize(vec3(0.25, 0.78, 0.58));
          vec3 L2 = normalize(vec3(-0.35, 0.6, -0.65));

          vec3 H1 = normalize(L1 + V);
          vec3 H2 = normalize(L2 + V);

          float diff = max(dot(N, L1), 0.0);
          float spec1 = pow(max(dot(N, H1), 0.0), 48.0);
          float spec2 = pow(max(dot(N, H2), 0.0), 28.0);
          float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);

          vec3 deepWater = vec3(0.46, 0.49, 0.56);
          vec3 midWater = vec3(0.79, 0.81, 0.85);
          vec3 highlight = vec3(0.99, 1.0, 1.0);

          vec3 col = mix(deepWater, midWater, diff * 0.85 + 0.15);
          col = mix(col, highlight, clamp(spec1 * 1.15 + spec2 * 0.55 + fresnel * 0.25, 0.0, 1.0));

          float aoShadow = exp(-r * r * 7.5) * 0.28;
          col *= (1.0 - aoShadow);

          float slopeMag = length(N.xz);
          float safeBorder = smoothstep(0.04, 0.24, vUv.x) * smoothstep(0.96, 0.76, vUv.x) *
                             smoothstep(0.06, 0.28, vUv.y) * smoothstep(0.96, 0.72, vUv.y);
          float mask = smoothstep(1.18, 0.28, r) * safeBorder;
          float alpha = clamp((slopeMag * 0.9 + spec1 * 0.6 + aoShadow * 0.7) * mask * uFade, 0.0, 0.82);

          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
    const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 3.6), waterMat)
    waterPlane.rotation.x = -Math.PI * 0.43
    waterPlane.position.set(0, -1.42, -0.35)
    scene.add(waterPlane)

    const pointer = new THREE.Vector2(0, 0)
    const raycaster = new THREE.Raycaster()

    const onPointerMove = (e: PointerEvent) => {
      if (isCompactDevice || e.pointerType === 'touch') return
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(pointer, camera)
      const hits = openedRef.current ? [] : raycaster.intersectObject(rootGroup, true)
      const isNowHovered = hits.length > 0
      if (isNowHovered && !hoveredRef.current) {
        soundEngine.playHover()
      }
      hoveredRef.current = isNowHovered
      renderer.domElement.style.cursor = 'default'
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onResize = () => {
      if (!container) return
      const { w, h } = getViewportSize()
      if (w <= 0 || h <= 0) return
      const aspect = w / h
      camera.aspect = aspect
      camera.position.z = aspect < 1 ? 6.2 / Math.max(aspect, 0.68) : 6.2
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(container)
    window.addEventListener('resize', onResize)

    let raf = 0
    let contextLost = false
    let lastTime = performance.now()
    let openProgress = openedRef.current ? 1 : 0
    let hoverGlow = 0
    let dropProgress = enteredRef.current ? 1 : 0
    let impactTime = 0

    const animate = (now: number) => {
      if (contextLost || !activeRef.current || document.hidden) {
        raf = 0
        return
      }
      const rawDt = Number.isFinite(now) ? (now - lastTime) / 1000 : 0
      const dt = THREE.MathUtils.clamp(rawDt, 0, 0.05)
      lastTime = Number.isFinite(now) ? now : lastTime
      const t = lastTime * 0.001

      if (enteredRef.current) {
        dropProgress = THREE.MathUtils.damp(dropProgress, 1, 2.1, dt)
        impactTime += dt
      } else {
        dropProgress = 0
        impactTime = 0
        rootGroup.position.y = 3.58
        rootGroup.rotation.set(-0.34, Math.PI * 0.5, 0.24)
      }

      const targetOpen = openedRef.current ? 1 : 0
      openProgress = THREE.MathUtils.damp(openProgress, targetOpen, 4.5, dt)
      hoverGlow = THREE.MathUtils.damp(hoverGlow, hoveredRef.current && !openedRef.current ? 1 : 0, 7.0, dt)

      // 90-degree turn-and-land into resting Stage 1 pose; blooms down to Stage 2
      const isCompactMobile = window.innerWidth <= 640
      const openPosY = isCompactMobile ? -0.18 : -0.76
      const openScale = isCompactMobile ? 0.92 : 0.72
      const dropRem = Math.pow(Math.max(0, 1 - dropProgress), 1.15)
      const dropOffset = (1 - dropProgress) * 3.4
      const dropSpinY = Math.PI * 0.5 * dropRem * (1 - openProgress)
      const dropBankZ = 0.24 * dropRem * (1 - openProgress)
      const targetPosY = THREE.MathUtils.lerp(0.18 + Math.sin(t * 1.35) * 0.03 + dropOffset, openPosY, openProgress)
      const targetTiltX = THREE.MathUtils.lerp(0.05 - dropRem * 0.39, -1.26, openProgress)
      const targetScale = THREE.MathUtils.lerp(0.80 + hoverGlow * 0.015, openScale, openProgress)

      rootGroup.position.y = THREE.MathUtils.damp(rootGroup.position.y, targetPosY, 6.0, dt)
      rootGroup.scale.setScalar(THREE.MathUtils.damp(rootGroup.scale.x, targetScale, 5, dt))

      const targetRotY = pointer.x * (openedRef.current ? 0.14 : 0.20) + dropSpinY
      const targetRotX = targetTiltX - pointer.y * (openedRef.current ? 0.06 : 0.12)
      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, targetRotY, 5.0, dt)
      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetRotX, 5.0, dt)
      rootGroup.rotation.z = THREE.MathUtils.damp(rootGroup.rotation.z, dropBankZ, 5.0, dt)

      // Hover separates the 3 petals radially along their 120-deg axes (tight Y slit -> glowing open Y channel)
      const radialSlide = THREE.MathUtils.lerp(0.008, 0.046, hoverGlow) + openProgress * 0.055
      const zLift = THREE.MathUtils.lerp(0.185, 0.210, hoverGlow) + openProgress * 0.035

      petals.forEach((p, idx) => {
        p.slider.position.y = -radialSlide
        p.slider.position.z = zLift
        // Front/bottom wing (idx === 0) drops slightly lower (1.52 rad) while back wings splay taller (1.98 rad)
        const openAngle = idx === 0 ? 1.52 : 1.98
        p.hinge.rotation.x = THREE.MathUtils.lerp(0.0, openAngle, openProgress)
      })

      yCoreGroup.visible = openProgress < 0.25
      yBloomMat.uniforms.uHover.value = hoverGlow
      yBloomMat.uniforms.uFade.value = Math.max(0, 1 - openProgress * 5.0)
      yBloomPlane.visible = openProgress < 0.22

      diffuserMat.emissiveIntensity = 1.15 + hoverGlow * 0.42 + openProgress * 1.45 + Math.sin(t * 2.4) * 0.06
      diffuserMat.emissive.set(openedRef.current ? '#a8eeff' : '#ffffff')
      beamMat.uniforms.uTime.value = t
      beamMat.uniforms.uOpacity.value = Math.max(0, (openProgress - 0.22) * 0.88)

      waterMat.uniforms.uTime.value = t
      waterMat.uniforms.uFade.value = 1 - openProgress * 0.85
      waterMat.uniforms.uImpact.value = Math.min(impactTime, 3.0)

      renderer.render(scene, camera)
      if (!contextLost && activeRef.current && !document.hidden) {
        raf = requestAnimationFrame(animate)
      } else {
        raf = 0
      }
    }

    const startLoop = () => {
      if (contextLost || !activeRef.current || document.hidden || raf !== 0) return
      lastTime = performance.now()
      onResize()
      raf = requestAnimationFrame(animate)
    }
    resumeLoopRef.current = startLoop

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
      resumeLoopRef.current = null
      if (raf) cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)
      resizeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      microBumpTex.dispose()
      microRoughTex.dispose()
      bottomFaceTex.dispose()
      studioScene.dispose()
      pmrem.dispose()
      envTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [contextVersion])

  return <div ref={mountRef} className="capsule-canvas-wrap" />
}
