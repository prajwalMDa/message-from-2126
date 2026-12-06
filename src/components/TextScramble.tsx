import { useEffect, useState } from 'react'

interface TextScrambleProps {
  text: string
  className?: string
  durationMs?: number
  triggerKey?: string | number
  mode?: 'scramble' | 'binary'
  accentHex?: string
  binaryPacketCode?: string
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_'

function toBinaryNoise(slice: string, bucket: number, startIdx: number): string {
  let out = ''
  for (let i = 0; i < slice.length; i++) {
    const ch = slice[i]
    if (ch === ' ' || ch === '\n') {
      out += ch
    } else {
      const bit = ((bucket * 131 + (startIdx + i) * 37) ^ (startIdx + i)) & 1
      out += bit === 1 ? '1' : '0'
    }
  }
  return out
}

export function TextScramble({
  text,
  className = '',
  durationMs = 850,
  triggerKey,
  mode = 'scramble',
  accentHex = '#00F0B5',
  binaryPacketCode,
}: TextScrambleProps) {
  const [display, setDisplay] = useState(text)
  const [decodeState, setDecodeState] = useState<{
    revealedCount: number
    bucket: number
    pct: number
    done: boolean
  }>({
    revealedCount: mode === 'binary' ? 0 : text.length,
    bucket: 0,
    pct: mode === 'binary' ? 0 : 100,
    done: mode !== 'binary',
  })

  useEffect(() => {
    let frameId = 0
    const start = performance.now()

    if (mode === 'binary') {
      const holdRatio = 0.14
      setDecodeState({ revealedCount: 0, bucket: 0, pct: 0, done: false })
      const tick = (now: number) => {
        const elapsed = now - start
        const rawProgress = Math.min(elapsed / durationMs, 1)
        const sweepProgress =
          rawProgress <= holdRatio
            ? 0
            : Math.min((rawProgress - holdRatio) / (1 - holdRatio), 1)
        const revealedCount = Math.floor(sweepProgress * text.length)
        const bucket = Math.floor(elapsed / 52)
        const done = rawProgress >= 1

        setDecodeState({
          revealedCount: done ? text.length : revealedCount,
          bucket,
          pct: done ? 100 : Math.round(sweepProgress * 100),
          done,
        })

        if (!done) {
          frameId = requestAnimationFrame(tick)
        }
      }

      frameId = requestAnimationFrame(tick)
      return () => cancelAnimationFrame(frameId)
    }

    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1)
      const revealedCount = Math.floor(progress * text.length)

      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ' || char === '\n') return char
          if (idx < revealedCount) return char
          if (idx < revealedCount + 4) {
            return CHARS[Math.floor(Math.random() * CHARS.length)]
          }
          return char === char.toUpperCase() ? '·' : char
        })
        .join('')

      setDisplay(next)

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        setDisplay(text)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [text, durationMs, triggerKey, mode])

  if (mode === 'binary') {
    const decodedSlice = text.slice(0, decodeState.revealedCount)
    const remaining = text.slice(decodeState.revealedCount)
    const frontierWidth = Math.min(16, remaining.length)
    const frontierBits = toBinaryNoise(
      remaining.slice(0, frontierWidth),
      decodeState.bucket,
      decodeState.revealedCount,
    )
    const pendingBits = toBinaryNoise(
      remaining.slice(frontierWidth),
      decodeState.bucket,
      decodeState.revealedCount + frontierWidth,
    )

    return (
      <span className={`binary-decode ${className}`} aria-label={text}>
        {binaryPacketCode && (
          <span className="binary-decode__status mono">
            <span
              className={`binary-decode__dot ${decodeState.done ? 'binary-decode__dot--locked' : ''}`}
              style={{ backgroundColor: accentHex, boxShadow: `0 0 8px ${accentHex}` }}
            />
            {decodeState.done
              ? `${binaryPacketCode} // BINARY PACKET DECODED`
              : `2126 → 2026 // DECODING BINARY TO TEXT · ${decodeState.pct}%`}
          </span>
        )}
        <span className="binary-decode__body">
          <span className="binary-decode__text">{decodedSlice}</span>
          {frontierBits && (
            <span
              className="binary-decode__frontier"
              style={{ color: accentHex, textShadow: `0 0 10px ${accentHex}66` }}
              aria-hidden="true"
            >
              {frontierBits}
            </span>
          )}
          {pendingBits && (
            <span className="binary-decode__bits" aria-hidden="true">
              {pendingBits}
            </span>
          )}
        </span>
      </span>
    )
  }

  return (
    <span className={className} aria-label={text}>
      {display}
    </span>
  )
}
