import { useEffect, useRef, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { TextScramble } from './TextScramble'

interface PreloaderProps {
  onEnter: () => void
}

export function Preloader({ onEnter }: PreloaderProps) {
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [slowNetwork, setSlowNetwork] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [glitchTick, setGlitchTick] = useState(0)
  const glitchCanvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const start = performance.now()
    const minDuration = 1850
    const maxWaitMs = 8000
    let coreAssetsDone = false
    let raf = 0

    const loadImg = (src: string) =>
      new Promise<void>((resolve) => {
        const img = new Image()
        img.onload = () => resolve()
        img.onerror = () => resolve()
        img.src = src
        if (img.complete) resolve()
      })

    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve()

    const coreReadyPromise = Promise.all([
      fontsReady,
      loadImg('/images/vector-bust.jpg?v=2'),
      loadImg('/images/lyra-bust.jpg?v=2'),
    ])

    const timeoutCap = new Promise<void>((resolve) => {
      window.setTimeout(resolve, maxWaitMs)
    })

    void Promise.race([coreReadyPromise, timeoutCap]).then(() => {
      coreAssetsDone = true
    })

    const step = (now: number) => {
      const elapsed = now - start
      const timePct = Math.min((elapsed / minDuration) * 100, 100)

      if (!coreAssetsDone && elapsed > 2600) {
        setSlowNetwork(true)
      }

      const pct = coreAssetsDone
        ? Math.round(timePct)
        : Math.min(Math.round(timePct * 0.88), 88)

      setProgress(pct)

      if (coreAssetsDone && timePct >= 100) {
        setProgress(100)
        setSlowNetwork(false)
        setReady(true)
      } else {
        raf = requestAnimationFrame(step)
      }
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Rapid glitch-tick cadence for flickering folders, micro-envelopes, and text bursts
  useEffect(() => {
    const id = window.setInterval(() => {
      setGlitchTick((n) => (n + 1) % 12)
    }, 220)
    return () => clearInterval(id)
  }, [])

  // Procedural Canvas Digital Scan-Tear & Signal Noise Overlay (keeps #C8C8CA clean while feeling alive)
  useEffect(() => {
    const canvas = glitchCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    let lastDraw = 0

    const renderNoise = (now: number) => {
      // Run at ~18fps steps for crisp authentic digital glitch timing
      if (now - lastDraw > 55) {
        lastDraw = now
        const w = canvas.width
        const h = canvas.height
        ctx.clearRect(0, 0, w, h)

        const isBurst = exiting || (now % 1600 < 260)
        const sliceCount = isBurst ? 14 : 3

        for (let i = 0; i < sliceCount; i++) {
          const y = Math.random() * h
          const bh = isBurst ? 2 + Math.random() * 16 : 1 + Math.random() * 3
          const x = Math.random() * w * 0.75
          const bw = 40 + Math.random() * (isBurst ? 340 : 120)
          const roll = Math.random()

          if (roll < 0.42) {
            ctx.fillStyle = `rgba(255, 255, 255, ${isBurst ? 0.34 : 0.16})`
          } else if (roll < 0.8) {
            ctx.fillStyle = `rgba(47, 51, 64, ${isBurst ? 0.16 : 0.06})`
          } else {
            ctx.fillStyle = `rgba(0, 210, 175, ${isBurst ? 0.22 : 0.08})`
          }
          ctx.fillRect(x, y, bw, bh)
        }

        // Fine static pixel-dust blocks during bursts
        const speckCount = isBurst ? 28 : 6
        for (let i = 0; i < speckCount; i++) {
          const sx = Math.random() * w
          const sy = Math.random() * h
          const sw = 4 + Math.random() * 14
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(47,51,64,0.18)' : 'rgba(255,255,255,0.4)'
          ctx.fillRect(sx, sy, sw, 2)
        }
      }
      raf = requestAnimationFrame(renderNoise)
    }

    raf = requestAnimationFrame(renderNoise)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [exiting])

  const handleEnter = () => {
    if (exiting) return
    soundEngine.startBgm()
    soundEngine.playPortalOpen()
    setExiting(true)
    window.setTimeout(() => {
      onEnter()
    }, 320)
  }

  const totalSegments = 14
  const filledSegments = Math.round((progress / 100) * totalSegments)
  const burstNow = glitchTick === 2 || glitchTick === 7 || glitchTick === 11

  return (
    <div
      className={`min-preloader ${burstNow ? 'min-preloader--burst' : ''} ${exiting ? 'min-preloader--exit' : ''}`}
      role="dialog"
      aria-label="2126 Signal Acquisition"
      onClick={handleEnter}
      style={{ cursor: 'pointer' }}
    >
      <canvas ref={glitchCanvasRef} className="min-glitch-canvas" aria-hidden="true" />

      {/* 6 Flickering Hairline Glitch Envelope Rectangles */}
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div
          key={n}
          className={`glitch-micro-box glitch-micro-box--${n} ${(glitchTick + n) % 3 === 0 ? 'on' : ''}`}
          aria-hidden="true"
        />
      ))}

      {/* Mid-Left Subtle Status Text */}
      <div className={`min-preloader__left mono ${burstNow ? 'glitch-text-jitter' : ''}`}>
        <TextScramble
          text={
            ready
              ? 'CARRIER VERIFIED...'
              : slowNetwork
                ? 'SLOW CARRIER // SYNCING CORE ASSETS...'
                : 'ACQUIRING 2126 SIGNATURES...'
          }
          triggerKey={ready ? 'ok' : slowNetwork ? 'slow' : 'wait'}
          durationMs={600}
        />
      </div>

      {/* Dead-Center Minimal Trigger with Slice-Glitch */}
      <div className="min-preloader__center mono">
        {!ready ? (
          <button
            type="button"
            className="min-enter-btn"
            onClick={(e) => {
              e.stopPropagation()
              handleEnter()
            }}
            data-tooltip="Click anywhere to enter"
          >
            <span className="min-square" />
            <span className="min-underscore">_</span>
          </button>
        ) : (
          <button
            type="button"
            className={`min-enter-btn min-enter-btn--ready ${burstNow ? 'min-enter-btn--glitch' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              handleEnter()
            }}
            data-text="■ ENTER 2126 PORTAL"
            data-tooltip="Click anywhere to enter"
          >
            <span className="min-square" />
            <TextScramble
              text="ENTER 2126 PORTAL"
              triggerKey={glitchTick === 7 ? 're' : 'base'}
              durationMs={420}
            />
          </button>
        )}
        <div className="min-click-hint">[ CLICK ANYWHERE TO CONTINUE ]</div>
      </div>

      {/* Bottom Bar */}
      <div className="min-preloader__bottom">
        <div className="telemetry-strip">
          <div className="barcode-box" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="mono telemetry-meta">
            <strong>2126 // PARADOX RELAY</strong>
            <span>CROSS-CENTURY LINK ACTIVE</span>
          </div>
        </div>

        <div className={`min-seg-bar ${ready ? 'min-seg-bar--done' : ''}`} aria-label={`Loading ${progress}%`}>
          {Array.from({ length: totalSegments }).map((_, idx) => (
            <span
              key={idx}
              className={`min-seg ${idx < filledSegments ? 'min-seg--on' : ''}`}
            />
          ))}
        </div>

        <div className={`min-blurred-note mono ${burstNow ? 'glitch-text-jitter' : ''}`} aria-hidden="true">
          2126 COALITION OBSERVATORY<br />
          TEMPORAL PACKET INTERCEPT<br />
          TEAM PARADOX // PS-04
        </div>
      </div>
    </div>
  )
}
