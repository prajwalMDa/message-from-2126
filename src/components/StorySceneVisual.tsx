import { useEffect, useRef, useState } from 'react'

interface StorySceneVisualProps {
  sceneId: number
  progress: number
  durationSec: number
  paused: boolean
  glitchLevel: 'none' | 'light' | 'heavy'
  reducedMotion: boolean
  onSceneVisualReady?: (sceneId: number) => void
}

const SCENE_IDS = [1, 2, 3, 4, 5, 6, 7] as const

interface CameraShot {
  startScale: number
  endScale: number
  startX: number
  endX: number
  startY: number
  endY: number
  startRot: number
  endRot: number
}

// Strong cinematic push-in + wide sweeping camera choreography (startScale >= 1.15 prevents any edge reveal)
const CAMERA_CHOREOGRAPHY: Record<number, CameraShot> = {
  1: { startScale: 1.15, endScale: 1.48, startX: -3.6, endX: 6.2, startY: 2.8, endY: -5.4, startRot: -0.6, endRot: 0.7 },
  2: { startScale: 1.15, endScale: 1.46, startX: 3.8, endX: -5.8, startY: 2.4, endY: -4.8, startRot: 0.55, endRot: -0.65 },
  3: { startScale: 1.15, endScale: 1.48, startX: -3.4, endX: 4.6, startY: 3.2, endY: -5.8, startRot: -0.5, endRot: 0.55 },
  4: { startScale: 1.15, endScale: 1.47, startX: 3.4, endX: -5.6, startY: 3.5, endY: -6.2, startRot: 0.5, endRot: -0.7 },
  5: { startScale: 1.15, endScale: 1.50, startX: -3.8, endX: 5.8, startY: -2.6, endY: 4.6, startRot: -0.55, endRot: 0.65 },
  6: { startScale: 1.15, endScale: 1.48, startX: 3.6, endX: -6.0, startY: 2.8, endY: -5.2, startRot: 0.6, endRot: -0.55 },
  7: { startScale: 1.15, endScale: 1.50, startX: -2.2, endX: 3.8, startY: 3.4, endY: -6.0, startRot: -0.45, endRot: 0.55 },
  8: { startScale: 1.15, endScale: 1.42, startX: -2.8, endX: 4.0, startY: 2.2, endY: -3.5, startRot: -0.3, endRot: 0.3 },
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

// Responsive cinema push curve: engages right on the cut without stalling
function cinemaCurve(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  const sine = 0.5 - 0.5 * Math.cos(Math.PI * clamped)
  return clamped * 0.78 + sine * 0.22
}

// Preloads real /images/story/scene{id}.jpg frames for cross-faded Ken Burns playback,
// falling back only for scenes whose still is not yet on disk (e.g. pending generation).
export function StorySceneVisual({
  sceneId,
  progress,
  durationSec,
  paused,
  glitchLevel,
  reducedMotion,
  onSceneVisualReady,
}: StorySceneVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loadedScenes, setLoadedScenes] = useState<Record<number, boolean>>({})
  const [smoothProgress, setSmoothProgress] = useState(0)
  const [floatSec, setFloatSec] = useState(0)
  const progressRef = useRef(progress)
  const smoothRef = useRef(0)
  const floatRef = useRef(0)
  const frozenRef = useRef<Record<number, number>>({})
  const readyCbRef = useRef(onSceneVisualReady)
  readyCbRef.current = onSceneVisualReady

  progressRef.current = progress

  const hasCurrentPhoto = Boolean(loadedScenes[sceneId])
  const isBufferingFeed = !hasCurrentPhoto && sceneId <= 7
  const effectiveGlitch = isBufferingFeed ? 'heavy' : glitchLevel

  // Continuous 60fps camera clock so zoom-in and airborne float glide seamlessly
  useEffect(() => {
    smoothRef.current = progressRef.current
    setSmoothProgress(progressRef.current)
  }, [sceneId])

  useEffect(() => {
    if (reducedMotion || paused || isBufferingFeed) return
    let raf = 0
    let last = performance.now()
    const ratePerSec = 1 / Math.max(1, durationSec)

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - last) / 1000)
      last = now
      const target = progressRef.current
      let next = smoothRef.current + ratePerSec * dt

      // Gently discipline camera clock toward actual scene elapsed progress when diverging
      if (Math.abs(target - next) > 0.04) {
        next = lerp(next, target, Math.min(1, dt * 3.5))
      } else {
        next = lerp(next, Math.max(next, target), Math.min(1, dt * 1.4))
      }
      next = Math.min(1, Math.max(0, next))
      smoothRef.current = next
      floatRef.current += dt
      frozenRef.current[sceneId] = next
      setSmoothProgress(next)
      setFloatSec(floatRef.current)
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [sceneId, durationSec, paused, reducedMotion, isBufferingFeed])

  useEffect(() => {
    if (sceneId > 7) {
      readyCbRef.current?.(sceneId)
      return
    }
    let alive = true
    const loadSceneImage = (id: number) =>
      new Promise<void>((resolve) => {
        if (loadedScenes[id]) {
          readyCbRef.current?.(id)
          resolve()
          return
        }
        const probe = new Image()
        const settle = (ok: boolean) => {
          if (!alive) {
            resolve()
            return
          }
          if (ok) {
            setLoadedScenes((prev) => (prev[id] ? prev : { ...prev, [id]: true }))
          }
          readyCbRef.current?.(id)
          resolve()
        }
        probe.onload = () => settle(true)
        probe.onerror = () => settle(false)
        probe.src = `/images/story/scene${id}.jpg`
        if (probe.complete) {
          settle(probe.naturalWidth > 0)
        }
      })

    void loadSceneImage(sceneId).then(() => {
      if (!alive) return
      const rest = SCENE_IDS.filter((id) => id !== sceneId && !loadedScenes[id]).sort((a, b) => {
        const aNext = a > sceneId ? a - sceneId : 100 + a
        const bNext = b > sceneId ? b - sceneId : 100 + b
        return aNext - bNext
      })
      for (const id of rest) {
        void loadSceneImage(id)
      }
    })

    return () => {
      alive = false
    }
    // Prioritize current scene image first, then background-preload upcoming scenes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId])

  useEffect(() => {
    if (hasCurrentPhoto) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Low-resolution analog RF grain buffer scaled onto the full stage for authentic static noise
    const w = 320
    const h = 180
    canvas.width = w
    canvas.height = h
    const noiseImg = ctx.createImageData(w, h)
    const data = noiseImg.data

    let raf = 0
    let lastDraw = 0
    const frameInterval = effectiveGlitch === 'heavy' ? 34 : 55
    const applySceneCutoff = sceneId === 8 && glitchLevel === 'heavy'

    const draw = (now: number) => {
      if (now - lastDraw >= frameInterval || reducedMotion) {
        lastDraw = now
        const t = now * 0.001
        const p = applySceneCutoff ? Math.min(1, Math.max(0, progressRef.current)) : 0
        const isHeavy = effectiveGlitch === 'heavy' && !reducedMotion

        // Erratic blackout drops + intense CRT flicker (scene 8 also fades to black at cutoff p >= 0.785)
        const pulseA = Math.sin(t * 21.7) * Math.cos(t * 9.3)
        const pulseB = Math.sin(t * 37.1 + 1.1)
        const dropChance = isHeavy ? 0.16 + p * 0.28 : 0
        const isBlackout = isHeavy && ((applySceneCutoff && p >= 0.785) || pulseA < -0.5 + p * 0.26 || Math.random() < dropChance)
        const isSurge = isHeavy && !isBlackout && (pulseB > 0.68 || Math.random() < 0.16 + p * 0.18)
        const fadeTail = applySceneCutoff && p > 0.74 ? Math.max(0, 1 - (p - 0.74) / 0.045) : 1
        const signalGain = applySceneCutoff && p >= 0.785 ? 0 : isBlackout ? 0.03 : (isSurge ? 2.4 : 1.15) * fadeTail

        const bandCenter = ((t * (isHeavy ? 0.65 : 0.22)) % 1.4) - 0.2
        const tearY = isHeavy ? Math.random() : -1
        const tearBand = isHeavy ? 0.03 + Math.random() * 0.09 : 0

        for (let y = 0; y < h; y++) {
          const ny = y / h
          const inTrackingBand = Math.abs(ny - bandCenter) < (isHeavy ? 0.07 : 0.045)
          const inTear = isHeavy && Math.abs(ny - tearY) < tearBand
          const rowBoost = (inTrackingBand ? (isHeavy ? 48 : 22) : 0) + (inTear ? 64 : 0)
          const rowFlicker = Math.sin(y * 0.7 + t * 18) > (isHeavy ? 0.82 : 0.94) && !reducedMotion ? (isHeavy ? 42 : 16) : 0

          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4
            const dx = (x / w - 0.5) * 1.4
            const dy = (y / h - 0.48) * 1.6
            const radial = Math.max(0, 1 - (dx * dx + dy * dy))

            const rawGrain = (Math.random() * (isHeavy ? 52 : 26) + rowBoost + rowFlicker) * (0.35 + radial * 0.65)
            const grain = rawGrain * signalGain
            if (applySceneCutoff && p >= 0.785) {
              data[idx] = 0
              data[idx + 1] = 0
              data[idx + 2] = 0
            } else {
              data[idx] = Math.min(255, (isBlackout ? 1 : 5) + grain * 0.72)
              data[idx + 1] = Math.min(255, (isBlackout ? 1 : 7) + grain * 0.84)
              data[idx + 2] = Math.min(255, (isBlackout ? 2 : 11) + grain)
            }
            data[idx + 3] = 255
          }
        }
        ctx.putImageData(noiseImg, 0, 0)
      }

      if (!reducedMotion && !paused) {
        raf = requestAnimationFrame(draw)
      }
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [hasCurrentPhoto, reducedMotion, paused, glitchLevel, effectiveGlitch, sceneId])

  // Scene 8 progressive signal-collapse blackout so the screen flickers heavily through line 4 and turns completely black at cutoff
  const finalBlackoutOpacity =
    sceneId === 8 && glitchLevel === 'heavy'
      ? Math.min(1, Math.max(0, (smoothProgress - 0.745) / 0.04))
      : 0

  return (
    <div className={`story-cinema-visual story-cinema-visual--${effectiveGlitch}`}>
      {!hasCurrentPhoto && <canvas ref={canvasRef} className="story-cinema-canvas" />}
      {SCENE_IDS.map((id) => {
        if (!loadedScenes[id]) return null
        const active = id === sceneId
        const shot = CAMERA_CHOREOGRAPHY[id] ?? CAMERA_CHOREOGRAPHY[1]
        const sceneT = active ? smoothProgress : (frozenRef.current[id] ?? 0)
        const eased = cinemaCurve(sceneT)
        const breatheScale = active ? Math.sin(floatSec * 0.45) * 0.015 : 0
        const floatX = active ? Math.sin(floatSec * 0.55) * 0.65 : 0
        const floatY = active ? Math.cos(floatSec * 0.42) * 0.5 : 0
        const floatRot = active ? Math.sin(floatSec * 0.36) * 0.25 : 0
        const scale = lerp(shot.startScale, shot.endScale, eased) + breatheScale
        const tx = lerp(shot.startX, shot.endX, eased) + floatX
        const ty = lerp(shot.startY, shot.endY, eased) + floatY
        const rot = lerp(shot.startRot, shot.endRot, eased) + floatRot

        return (
          <img
            key={id}
            src={`/images/story/scene${id}.jpg`}
            alt={`Scene ${id}`}
            className={`story-cinema-img${active ? ' is-active' : ''}`}
            style={{
              opacity: active ? 1 : 0,
              transformOrigin: '50% 50%',
              transform: reducedMotion
                ? 'scale(1.04)'
                : `scale(${scale.toFixed(4)}) translate3d(${tx.toFixed(3)}%, ${ty.toFixed(3)}%, 0) rotate(${rot.toFixed(3)}deg)`,
            }}
          />
        )
      })}
      <div className="story-cinema-vignette" aria-hidden="true" />
      {effectiveGlitch !== 'none' && <div className="story-cinema-scanlines" aria-hidden="true" />}
      {sceneId === 8 && glitchLevel === 'heavy' && (
        <div
          className="story-cinema-blackout"
          style={{ opacity: finalBlackoutOpacity }}
          aria-hidden="true"
        />
      )}
    </div>
  )
}
