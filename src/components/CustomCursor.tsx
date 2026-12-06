import { useEffect, useRef, useState } from 'react'
import { User } from 'lucide-react'

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null)
  const rotRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const [tooltip, setTooltip] = useState<string>('')
  const [visible, setVisible] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const [isPressed, setIsPressed] = useState(false)

  useEffect(() => {
    const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches
    if (isTouch) return

    const target = { x: -100, y: -100 }
    const current = { x: -100, y: -100 }
    let targetAngle = 0
    let currentAngle = 0
    let raf = 0

    const onMove = (e: PointerEvent) => {
      setVisible(true)
      const prevX = target.x
      target.x = e.clientX
      target.y = e.clientY

      if (prevX > -50) {
        const dx = e.clientX - prevX
        // Continuous infinite rotation proportional to horizontal movement
        targetAngle += dx * 0.45
      }

      const el = e.target as HTMLElement | null
      const tipEl = el?.closest('[data-tooltip]') as HTMLElement | null
      setTooltip(tipEl?.dataset.tooltip ?? '')

      const interactive = Boolean(
        el?.closest('a, button, input, textarea, select, [role="button"], [role="tab"], [data-capsule-hover="true"]'),
      )
      setIsHovering(interactive)
    }

    const onWheel = (e: WheelEvent) => {
      const horiz = Math.abs(e.deltaX) > 0 ? e.deltaX : e.shiftKey ? e.deltaY : 0
      if (horiz !== 0) {
        targetAngle += horiz * 0.35
      }
    }

    const onDown = () => {
      setIsPressed(true)
      setTooltip('')
    }
    const onUp = () => setIsPressed(false)
    const onLeave = () => {
      setVisible(false)
      setTooltip('')
      setIsHovering(false)
      targetAngle = 0
    }

    const loop = () => {
      current.x += (target.x - current.x) * 0.28
      current.y += (target.y - current.y) * 0.28

      // Smoothly interpolate toward continuous accumulated horizontal angle (no clamping/reset)
      currentAngle += (targetAngle - currentAngle) * 0.2

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${current.x - 14}px, ${current.y - 14}px, 0)`
      }
      if (rotRef.current) {
        rotRef.current.style.transform = `rotate(${currentAngle.toFixed(2)}deg)`
      }
      if (tooltipRef.current) {
        tooltipRef.current.style.transform = `translate3d(${current.x + 18}px, ${current.y + 18}px, 0)`
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('mouseleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <>
      <div
        ref={cursorRef}
        className={`custom-cursor ${isHovering ? 'custom-cursor--hover' : ''} ${isPressed ? 'custom-cursor--pressed' : ''}`}
        style={{ opacity: visible ? 1 : 0 }}
        aria-hidden="true"
      >
        <div ref={rotRef} className="custom-cursor__rot">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="tri-cursor-svg">
          {/* Top-Left Corner Bracket */}
          <polyline
            points="5,10 3.5,5.5 8.5,6"
            stroke="#F2F0EA"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="tri-corner tri-corner--tl"
          />
          {/* Top-Right Corner Bracket */}
          <polyline
            points="19.5,6 24.5,5.5 23,10"
            stroke="#F2F0EA"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="tri-corner tri-corner--tr"
          />
          {/* Bottom Vertex Bracket */}
          <polyline
            points="11.5,20 14,24.5 16.5,20"
            stroke="#F2F0EA"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="tri-corner tri-corner--bt"
          />
        </svg>
        </div>
      </div>
      {tooltip && (
        <div
          ref={tooltipRef}
          className={`custom-cursor__tooltip ${tooltip === 'PERSONAL SESSION' ? 'custom-cursor__tooltip--session' : ''}`}
          aria-hidden="true"
        >
          {tooltip === 'PERSONAL SESSION' && <User size={11} strokeWidth={1.7} />}
          <span>{tooltip}</span>
        </div>
      )}
    </>
  )
}
