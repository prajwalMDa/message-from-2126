import { useEffect, useRef } from 'react'

function lerp(a, b, t) {
  return a + (b - a) * t
}

function lerpColor(c1, c2, t) {
  const clamped = Math.max(0, Math.min(1, t))
  const r = Math.round(lerp(c1[0], c2[0], clamped))
  const g = Math.round(lerp(c1[1], c2[1], clamped))
  const b = Math.round(lerp(c1[2], c2[2], clamped))
  return `rgb(${r}, ${g}, ${b})`
}

function sampleTriplet(brass, hazy, clear, t) {
  if (t < 0.5) {
    return lerpColor(brass, hazy, t / 0.5)
  }
  return lerpColor(hazy, clear, (t - 0.5) / 0.5)
}

// Pre-seeded deterministic starfield so stars never flicker randomly on resize
const STARS = Array.from({ length: 130 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  const s2 = Math.sin(i * 93.9898 + 19.123) * 24634.6345
  const s3 = Math.sin(i * 45.164 + 3.711) * 19582.113
  return {
    x: s1 - Math.floor(s1),
    y: (s2 - Math.floor(s2)) * 0.72,
    r: 0.7 + (s3 - Math.floor(s3)) * 1.35,
    phase: i * 0.85,
    threshold: i / 130,
  }
})

export function SkyCanvas({ score = 35, reducedMotion = false }) {
  const canvasRef = useRef(null)
  const targetRef = useRef(score)
  const currentRef = useRef(score)

  targetRef.current = Math.max(0, Math.min(100, score))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = window.innerWidth
    let h = window.innerHeight

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth || window.innerWidth
      h = canvas.clientHeight || window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
    }

    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    let last = performance.now()
    let waveTime = 0

    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      if (reducedMotion) {
        currentRef.current = targetRef.current
      } else {
        currentRef.current += (targetRef.current - currentRef.current) * Math.min(1, dt * 2.6)
        waveTime += dt
      }

      const norm = Math.max(0, Math.min(1, currentRef.current / 100))

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // 1. Living sky vertical gradient: Brass haze (0) -> Slate dusk (50) -> Clear blue (100)
      const topCol = sampleTriplet([20, 13, 8], [13, 21, 32], [4, 10, 24], norm)
      const midCol = sampleTriplet([96, 56, 23], [36, 56, 70], [14, 52, 98], norm)
      const horCol = sampleTriplet([178, 92, 34], [82, 98, 108], [38, 114, 162], norm)

      const skyGrad = ctx.createLinearGradient(0, 0, 0, h)
      skyGrad.addColorStop(0, topCol)
      skyGrad.addColorStop(0.56, midCol)
      skyGrad.addColorStop(1, horCol)
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, w, h)

      // Subtle atmospheric haze veil when score is low
      const hazeAlpha = Math.max(0, (1 - norm) * 0.34)
      if (hazeAlpha > 0.01) {
        const hazeGrad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.62,
          w * 0.05,
          w * 0.5,
          h * 0.62,
          w * 0.72,
        )
        hazeGrad.addColorStop(0, `rgba(218, 128, 48, ${hazeAlpha})`)
        hazeGrad.addColorStop(1, 'rgba(30, 18, 10, 0)')
        ctx.fillStyle = hazeGrad
        ctx.fillRect(0, 0, w, h)
      }

      // 2. Stars emerge smoothly as sky score climbs
      const starDensity = Math.max(0.04, Math.pow(norm, 1.15))
      for (const star of STARS) {
        if (star.threshold > starDensity) continue
        const fadeIn = Math.min(1, (starDensity - star.threshold) * 8)
        const twinkle = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(waveTime * 1.4 + star.phase)
        const alpha = fadeIn * twinkle * (0.35 + norm * 0.6)
        ctx.fillStyle = `rgba(240, 248, 255, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // 3. Rising / falling sea line (higher sea level at low score, calmer & lower at high score)
      const seaLevelY = h * lerp(0.7, 0.89, norm)
      const waveAmp = lerp(8.5, 3.2, norm)

      // Back horizon swell
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w + 24; x += 24) {
        const y =
          seaLevelY -
          4 +
          Math.sin(x * 0.007 + waveTime * 0.9) * (waveAmp * 0.75)
        ctx.lineTo(x, y)
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fillStyle = sampleTriplet([34, 22, 16], [14, 24, 34], [6, 24, 42], norm)
      ctx.fill()

      // Foreground sea surface + crisp glowing waterline
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w + 20; x += 20) {
        const y =
          seaLevelY +
          Math.sin(x * 0.011 - waveTime * 1.35) * waveAmp +
          Math.cos(x * 0.004 + waveTime * 0.6) * (waveAmp * 0.45)
        ctx.lineTo(x, y)
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      const seaGrad = ctx.createLinearGradient(0, seaLevelY - 12, 0, h)
      seaGrad.addColorStop(0, sampleTriplet([22, 16, 14], [9, 17, 25], [5, 18, 30], norm))
      seaGrad.addColorStop(1, '#04060a')
      ctx.fillStyle = seaGrad
      ctx.fill()

      // Waterline highlight
      ctx.beginPath()
      for (let x = 0; x <= w + 20; x += 20) {
        const y =
          seaLevelY +
          Math.sin(x * 0.011 - waveTime * 1.35) * waveAmp +
          Math.cos(x * 0.004 + waveTime * 0.6) * (waveAmp * 0.45)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle =
        norm >= 0.75
          ? 'rgba(0, 240, 181, 0.36)'
          : norm >= 0.4
            ? 'rgba(180, 210, 230, 0.25)'
            : 'rgba(255, 142, 92, 0.34)'
      ctx.lineWidth = 1.4
      ctx.stroke()

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reducedMotion])

  return <canvas ref={canvasRef} className="kaiku-sky-canvas" aria-hidden="true" />
}
