import { useEffect, useRef, useState } from 'react'
import { speechEngine } from '../audio/speechEngine'
import type { BotId } from '../data/transmissions'

interface CardVoiceSignalProps {
  botId: BotId
  active: boolean
}

// Audio-reactive voice transmission waveform & outward pulse cue for messenger hover cards
export function CardVoiceSignal({ botId, active }: CardVoiceSignalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const targetEnergyRef = useRef(0)
  const smoothEnergyRef = useRef(0)
  const activeRef = useRef(active)
  const resumeRafRef = useRef<(() => void) | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)

  activeRef.current = active

  useEffect(() => {
    if (active) resumeRafRef.current?.()
  }, [active])

  useEffect(() => {
    const unsub = speechEngine.subscribe((energy, speaking, activeBot) => {
      if (speaking && activeBot === botId) {
        targetEnergyRef.current = Math.max(0.14, energy)
        setIsSpeaking(true)
        resumeRafRef.current?.()
      } else {
        targetEnergyRef.current = 0
        setIsSpeaking(false)
      }
    })
    return unsub
  }, [botId])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let disposed = false
    let phase = 0
    let last = performance.now()
    const isCompact = window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches
    const w = 76
    const h = 36
    canvas.width = w * 2
    canvas.height = h * 2
    ctx.setTransform(2, 0, 0, 2, 0, 0)

    const primaryRgb = botId === 'vector' ? '0, 178, 134' : '226, 118, 22'
    const brightRgb = botId === 'vector' ? '0, 240, 181' : '255, 168, 76'

    const draw = (now: number) => {
      if (disposed) return
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      const standbyFloor = activeRef.current ? 0.14 : 0
      const goal = Math.max(standbyFloor, targetEnergyRef.current)
      const rate = goal > smoothEnergyRef.current ? 18 : 8
      smoothEnergyRef.current += (goal - smoothEnergyRef.current) * (1 - Math.exp(-rate * dt))

      const level = smoothEnergyRef.current
      phase += dt * (4.5 + level * 14.5)

      ctx.clearRect(0, 0, w, h)
      if (level > 0.015) {
        const midY = h * 0.56
        const maxAmp = h * 0.38 * level

        // Subtle baseline center axis
        ctx.strokeStyle = `rgba(${primaryRgb}, ${0.22 * Math.min(1, level * 2.5)})`
        ctx.lineWidth = 0.75
        ctx.beginPath()
        ctx.moveTo(4, midY)
        ctx.lineTo(w - 4, midY)
        ctx.stroke()

        // Secondary ghost wave echoing slightly behind primary signal
        ctx.strokeStyle = `rgba(${brightRgb}, ${0.34 * Math.min(1, level * 2.2)})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        for (let i = 0; i <= 64; i++) {
          const t = i / 64
          const x = 4 + t * (w - 8)
          const env = Math.sin(Math.PI * t)
          const envSq = env * env
          const osc =
            Math.sin(t * 19 - phase * 1.12) * 0.62 +
            Math.sin(t * 31 + phase * 0.85) * 0.38
          const y = midY + osc * maxAmp * 0.78 * envSq
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()

        // Primary live voice oscillation wave
        ctx.save()
        if (!isCompact) {
          ctx.shadowColor = `rgba(${brightRgb}, 0.65)`
          ctx.shadowBlur = 6
        }
        ctx.strokeStyle = `rgba(${primaryRgb}, ${0.88 * Math.min(1, 0.35 + level)})`
        ctx.lineWidth = 1.85
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.beginPath()
        for (let i = 0; i <= 72; i++) {
          const t = i / 72
          const x = 4 + t * (w - 8)
          const env = Math.sin(Math.PI * t)
          const envPow = Math.pow(env, 1.35)
          const carrier =
            Math.sin(t * 24 - phase) * 0.58 +
            Math.sin(t * 42 - phase * 1.45) * 0.28 +
            Math.cos(t * 13 + phase * 0.7) * 0.14
          const y = midY + carrier * maxAmp * envPow
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
        ctx.restore()
      }

      if (activeRef.current || targetEnergyRef.current > 0 || smoothEnergyRef.current > 0.015) {
        raf = requestAnimationFrame(draw)
      } else {
        raf = 0
        ctx.clearRect(0, 0, w, h)
      }
    }

    const startLoop = () => {
      if (disposed || raf !== 0) return
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }
    resumeRafRef.current = startLoop

    if (activeRef.current || targetEnergyRef.current > 0) {
      startLoop()
    } else {
      ctx.clearRect(0, 0, w, h)
    }
    return () => {
      disposed = true
      resumeRafRef.current = null
      if (raf) cancelAnimationFrame(raf)
    }
  }, [botId])

  const live = active || isSpeaking

  return (
    <div
      className={`glass-folder-card__signal glass-folder-card__signal--${botId} ${live ? 'is-active' : ''}`}
      aria-hidden="true"
    >
      <div className="glass-folder-card__signal-tag mono">
        <span className="glass-folder-card__signal-dot" />
        <span>{isSpeaking ? 'VOICE TX' : 'CARRIER'}</span>
      </div>
      <canvas ref={canvasRef} className="glass-folder-card__signal-canvas" />
    </div>
  )
}
