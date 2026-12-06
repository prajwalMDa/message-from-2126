import { useEffect, useRef } from 'react'
import type { BotId } from '../data/transmissions'

interface BotPortraitPreviewProps {
  botId: BotId
  active?: boolean
}

interface HoloParticle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  phase: number
  isStar: boolean
  isAccent: boolean
}

// Cleanly extracts VECTOR-2126 / LYRA-2126 via connected exterior flood-fill (preserving 100% solid hair & obsidian eyes),
// then renders frosted hologram translucency, drifting shimmer particles & geometric diamond/triangle HUD markers.
export function BotPortraitPreview({ botId, active = true }: BotPortraitPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activePropRef = useRef(active)
  const resumeLoopRef = useRef<(() => void) | null>(null)
  const src = botId === 'vector' ? '/images/vector-bust.jpg?v=2' : '/images/lyra-bust.jpg?v=2'

  useEffect(() => {
    activePropRef.current = active
    if (active) {
      resumeLoopRef.current?.()
    }
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let mounted = true
    let raf = 0
    const isCompact = window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches
    const img = new Image()
    img.src = src

    img.onload = () => {
      if (!mounted) return
      const w = 316
      const h = 212
      canvas.width = w
      canvas.height = h

      const off = document.createElement('canvas')
      off.width = w
      off.height = h
      const octx = off.getContext('2d')
      if (!octx) return

      // Draw native aspect thumbnail centered cleanly in the compact card frame
      octx.fillStyle = '#000000'
      octx.fillRect(0, 0, w, h)
      const imgScale = (h * 1.08) / (img.height || 720)
      const drawW = Math.round((img.width || 820) * imgScale)
      const drawH = Math.round((img.height || 720) * imgScale)
      const dx = Math.round((w - drawW) / 2)
      const dy = Math.round(h - drawH + (botId === 'vector' ? 4 : 8))
      octx.drawImage(img, dx, dy, drawW, drawH)

      const frame = octx.getImageData(0, 0, w, h)
      const d = frame.data

      // Connected exterior flood-fill ONLY (never punches holes inside hair strands or black eyes)
      const visited = new Uint8Array(w * h)
      const bgMask = new Uint8Array(w * h)
      const queue = new Int32Array(w * h)
      let head = 0
      let tail = 0

      // Inner face shield strictly inside cheeks/forehead/eyes so obsidian eyes are always safe
      const inFaceCore = (x: number, y: number) => {
        const nxF = (x - w * 0.5) / (w * 0.13)
        const nyF = (y - h * 0.44) / (h * 0.20)
        return nxF * nxF + nyF * nyF < 1.0
      }

      const pushIfBg = (idx: number) => {
        if (visited[idx]) return
        visited[idx] = 1
        const x = idx % w
        const y = (idx - x) / w
        if (inFaceCore(x, y)) return

        const p = idx * 4
        const maxChan = Math.max(d[p], d[p + 1], d[p + 2])
        const luma = (d[p] + d[p + 1] + d[p + 2]) / 3
        if (maxChan < 36 && luma < 30) {
          bgMask[idx] = 1
          queue[tail++] = idx
        }
      }

      for (let x = 0; x < w; x++) {
        pushIfBg(x)
        pushIfBg((h - 1) * w + x)
      }
      for (let y = 0; y < h; y++) {
        pushIfBg(y * w)
        pushIfBg(y * w + (w - 1))
      }

      while (head < tail) {
        const cur = queue[head++]
        const x = cur % w
        const y = (cur - x) / w
        if (x > 0) pushIfBg(cur - 1)
        if (x < w - 1) pushIfBg(cur + 1)
        if (y > 0) pushIfBg(cur - w)
        if (y < h - 1) pushIfBg(cur + w)
      }

      // Compute clean 3px outer border distance for smooth anti-aliased edge feather
      const dist = new Uint8Array(w * h).fill(10)
      for (let idx = 0; idx < w * h; idx++) {
        if (bgMask[idx]) {
          dist[idx] = 0
          continue
        }
        const x = idx % w
        const y = (idx - x) / w
        if (
          (x > 0 && bgMask[idx - 1]) ||
          (x < w - 1 && bgMask[idx + 1]) ||
          (y > 0 && bgMask[idx - w]) ||
          (y < h - 1 && bgMask[idx + w])
        ) {
          dist[idx] = 1
        }
      }
      for (let pass = 1; pass < 4; pass++) {
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x
            if (dist[idx] <= pass) continue
            const m = Math.min(dist[idx - 1], dist[idx + 1], dist[idx - w], dist[idx + w])
            if (m === pass) dist[idx] = pass + 1
          }
        }
      }

      for (let idx = 0; idx < w * h; idx++) {
        const x = idx % w
        const y = (idx - x) / w
        const p = idx * 4

        if (bgMask[idx]) {
          d[p + 3] = 0
          continue
        }

        const edgeD = dist[idx]
        let alpha = 235

        // Gentle 3px outer edge fade + subtle stipple mist along the very perimeter (without white cotton blobs)
        if (edgeD <= 3) {
          const t = edgeD / 4
          alpha = Math.round(alpha * t)
          const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
          if (edgeD <= 2 && hash > 0.52) {
            alpha = Math.round(alpha * 0.45)
          }
        }

        // Smooth horizontal outer-shoulder feather & lower chest fade into frosted card glass
        const sideDist = Math.abs(x - w * 0.5) / (w * 0.47)
        if (sideDist > 0.62) {
          const sFade = Math.max(0, 1 - (sideDist - 0.62) / 0.38)
          alpha = Math.round(alpha * sFade)
        }
        if (y > h * 0.70) {
          const yT = (y - h * 0.70) / (h * 0.30)
          const bFade = Math.max(0, 1 - Math.pow(yT, 1.35))
          alpha = Math.round(alpha * bFade)
        }

        // Light luminous hologram lift
        d[p] = Math.min(255, Math.round(d[p] * 0.94 + 12))
        d[p + 1] = Math.min(255, Math.round(d[p + 1] * 0.94 + 14))
        d[p + 2] = Math.min(255, Math.round(d[p + 2] * 0.94 + 18))
        d[p + 3] = alpha
      }

      octx.putImageData(frame, 0, 0)

      const particles: HoloParticle[] = Array.from({ length: 30 }, (_, i) => {
        const s1 = (Math.sin(i * 41.7 + (botId === 'vector' ? 1.2 : 4.8)) + 1) * 0.5
        const s2 = (Math.cos(i * 73.1 + 2.3) + 1) * 0.5
        return {
          x: w * (0.12 + s1 * 0.76),
          y: h * (0.12 + s2 * 0.76),
          r: 0.7 + (i % 3) * 0.4,
          vx: (s1 - 0.5) * 6.0,
          vy: -3.8 - s2 * 4.5,
          phase: i * 0.7,
          isStar: i % 6 === 0,
          isAccent: i % 5 === 0,
        }
      })

      const accentRgb = botId === 'vector' ? '0, 240, 181' : '255, 159, 67'
      const tStart = performance.now()

      const drawDiamond = (cx: number, cy: number, size: number, alpha: number) => {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(0, -size)
        ctx.lineTo(size, 0)
        ctx.lineTo(0, size)
        ctx.lineTo(-size, 0)
        ctx.closePath()
        ctx.stroke()
        ctx.restore()
      }

      const drawTriReticle = (cx: number, cy: number, r: number, alpha: number) => {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.65})`
        ctx.lineWidth = 0.9
        ctx.beginPath()
        for (let k = 0; k < 3; k++) {
          const a = -Math.PI / 2 + (k * Math.PI * 2) / 3
          const px = Math.cos(a) * r
          const py = Math.sin(a) * r
          if (k === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.stroke()
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
        for (let k = 0; k < 3; k++) {
          const a = -Math.PI / 2 + (k * Math.PI * 2) / 3
          ctx.beginPath()
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.3, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      const halo = ctx.createRadialGradient(w * 0.5, h * 0.45, 16, w * 0.5, h * 0.48, w * 0.46)
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.34)')
      halo.addColorStop(0.55, `rgba(${accentRgb}, 0.08)`)
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)')
      let lastDraw = 0

      const renderFrame = (now: number) => {
        if (!mounted || !activePropRef.current) {
          raf = 0
          return
        }
        if (document.hidden) {
          raf = requestAnimationFrame(renderFrame)
          return
        }
        if (isCompact && lastDraw && now - lastDraw < 32) {
          raf = requestAnimationFrame(renderFrame)
          return
        }
        lastDraw = now
        const t = (now - tStart) * 0.001

        ctx.clearRect(0, 0, w, h)

        ctx.fillStyle = halo
        ctx.fillRect(0, 0, w, h)

        const bobY = Math.sin(t * 1.4) * 1.5
        ctx.drawImage(off, 0, bobY)

        const scanY = ((t * 46) % (h + 60)) - 30
        const scanGrad = ctx.createLinearGradient(0, scanY - 16, 0, scanY + 16)
        scanGrad.addColorStop(0, 'rgba(255,255,255,0)')
        scanGrad.addColorStop(0.5, 'rgba(255,255,255,0.12)')
        scanGrad.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = scanGrad
        ctx.fillRect(0, scanY - 16, w, 32)

        for (const p of particles) {
          const px = (p.x + t * p.vx + w * 2) % w
          const py = (p.y + t * p.vy + h * 2) % h
          const tw = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.1 + p.phase))
          ctx.fillStyle = p.isAccent ? `rgba(${accentRgb}, ${tw * 0.72})` : `rgba(255, 255, 255, ${tw})`
          if (p.isStar) {
            ctx.fillRect(px - 2.0, py - 0.5, 4.0, 1.0)
            ctx.fillRect(px - 0.5, py - 2.0, 1.0, 4.0)
          } else {
            ctx.beginPath()
            ctx.arc(px, py, p.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        if (botId === 'vector') {
          drawDiamond(w * 0.495, h * 0.56 + bobY, 3.5, 0.85)
          drawTriReticle(w * 0.585 + Math.sin(t * 0.8) * 1.4, h * 0.31 + bobY, 6.2, 0.88)
        } else {
          drawDiamond(w * 0.555, h * 0.51 + bobY, 3.5, 0.85)
          drawTriReticle(w * 0.415 + Math.cos(t * 0.8) * 1.4, h * 0.34 + bobY, 5.8, 0.84)
        }

        raf = requestAnimationFrame(renderFrame)
      }

      const startLoop = () => {
        if (!mounted || !activePropRef.current || raf !== 0) return
        raf = requestAnimationFrame(renderFrame)
      }
      resumeLoopRef.current = startLoop
      startLoop()
    }

    return () => {
      mounted = false
      resumeLoopRef.current = null
      if (raf) cancelAnimationFrame(raf)
    }
  }, [src, botId])

  return (
    <div className="bot-portrait-photo-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="bot-portrait-photo" />
    </div>
  )
}
