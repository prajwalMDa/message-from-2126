import { useEffect, useRef } from 'react'
import { soundEngine } from '../audio/soundEngine'

interface EqualizerCanvasProps {
  active: boolean
  lightMode?: boolean
}

export function EqualizerCanvas({ active, lightMode = false }: EqualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let lastDraw = 0
    const isCompact = window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches
    const barCount = 14

    const draw = (time: number) => {
      if (active && isCompact && lastDraw && time - lastDraw < 40) {
        raf = requestAnimationFrame(draw)
        return
      }
      lastDraw = time
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)

      const freq = active ? soundEngine.getFrequencyData() : null
      const barW = 2
      const gap = (w - barCount * barW) / (barCount - 1)

      for (let i = 0; i < barCount; i++) {
        let amp = 0.14
        if (active) {
          if (freq) {
            amp = Math.max(0.18, freq[i % freq.length] / 255)
          } else {
            amp = 0.25 + 0.65 * Math.abs(Math.sin(time * 0.005 + i * 0.65))
          }
        }
        const barH = Math.max(3, amp * (h - 2))
        const x = i * (barW + gap)
        const y = (h - barH) / 2

        ctx.fillStyle = active
          ? '#00F0B5'
          : lightMode
            ? 'rgba(20, 25, 35, 0.35)'
            : 'rgba(242, 240, 234, 0.38)'
        ctx.fillRect(x, y, barW, barH)
      }

      if (active) {
        raf = requestAnimationFrame(draw)
      } else {
        raf = 0
      }
    }

    draw(performance.now())
    return () => {
      if (raf) cancelAnimationFrame(raf)
    }
  }, [active, lightMode])

  return (
    <canvas
      ref={canvasRef}
      width={54}
      height={16}
      style={{ display: 'block' }}
      aria-hidden="true"
    />
  )
}
