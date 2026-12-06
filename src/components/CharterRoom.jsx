import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, RotateCcw, X } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import {
  CHARTER_CLAUSES,
  CHARTER_INTRO,
  CHARTER_TITLE,
  computeSkyScore,
  getSkyTierInfo,
} from '../data/charter.js'
import { SkyCanvas } from './SkyCanvas.jsx'
import { playSoftTypeClick, playUnlockTone } from './decodeAudio'

function buildSerial(choices) {
  let acc = 749
  for (const clause of CHARTER_CLAUSES) {
    const val = choices[clause.id] || 'x'
    for (let i = 0; i < val.length; i++) {
      acc = (acc * 31 + val.charCodeAt(i)) % 9000
    }
  }
  return `M2126-749-${String(acc + 1000)}`
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

function drawReceiptCanvas(canvas, choices, skyScore, tierInfo, serial, dateStr) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = 720
  const height = 740
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = width * dpr
  canvas.height = height * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  // Card dark backdrop matching Decode aesthetic
  ctx.fillStyle = '#070b11'
  ctx.fillRect(0, 0, width, height)

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(242, 240, 234, 0.04)'
  ctx.lineWidth = 1
  for (let x = 0; x <= width; x += 36) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = 0; y <= height; y += 36) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  // Frame border
  ctx.strokeStyle = 'rgba(0, 240, 181, 0.48)'
  ctx.lineWidth = 2
  ctx.strokeRect(18, 18, width - 36, height - 36)

  // Header
  ctx.fillStyle = '#00f0b5'
  ctx.font = '700 14px monospace'
  ctx.fillText('RELAY-2126 // DECLASSIFIED RETURN ARCHIVE', 42, 54)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 30px sans-serif'
  ctx.fillText('2026 RETURN RECEIPT', 42, 92)

  // Serial + Date metadata row
  ctx.fillStyle = 'rgba(242, 240, 234, 0.76)'
  ctx.font = '600 14px monospace'
  ctx.fillText(`SERIAL: ${serial}`, 42, 124)
  ctx.textAlign = 'right'
  ctx.fillText(`DATE: ${dateStr}`, width - 42, 124)
  ctx.textAlign = 'left'

  ctx.strokeStyle = 'rgba(242, 240, 234, 0.16)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(42, 142)
  ctx.lineTo(width - 42, 142)
  ctx.stroke()

  // 5 Clause Choices
  let y = 176
  for (const clause of CHARTER_CLAUSES) {
    const picked = clause.options.find((o) => o.id === choices[clause.id])
    const tag = picked ? `${picked.tier.toUpperCase()} (${picked.score})` : 'UNDECIDED'
    const label = picked ? picked.label : 'No option recorded.'

    ctx.fillStyle = '#00f0b5'
    ctx.font = '700 14px monospace'
    ctx.fillText(clause.id.toUpperCase(), 42, y)

    ctx.fillStyle = 'rgba(242, 240, 234, 0.78)'
    ctx.textAlign = 'right'
    ctx.fillText(tag, width - 42, y)
    ctx.textAlign = 'left'

    ctx.fillStyle = 'rgba(242, 240, 234, 0.96)'
    ctx.font = '500 16px sans-serif'
    const wrapped = wrapLines(ctx, label, width - 84)
    for (let i = 0; i < Math.min(2, wrapped.length); i++) {
      ctx.fillText(wrapped[i], 42, y + 23 + i * 20)
    }

    ctx.strokeStyle = 'rgba(242, 240, 234, 0.08)'
    ctx.beginPath()
    ctx.moveTo(42, y + 58)
    ctx.lineTo(width - 42, y + 58)
    ctx.stroke()
    y += 78
  }

  // Score + Tier Summary Box
  ctx.fillStyle = 'rgba(242, 240, 234, 0.05)'
  ctx.fillRect(42, 578, width - 84, 72)
  ctx.strokeStyle = tierInfo.accent
  ctx.lineWidth = 1.5
  ctx.strokeRect(42, 578, width - 84, 72)

  ctx.fillStyle = 'rgba(242, 240, 234, 0.7)'
  ctx.font = '700 13px monospace'
  ctx.fillText('2126 SKY OUTCOME', 60, 604)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 22px sans-serif'
  ctx.fillText(`${tierInfo.tier.toUpperCase()} · SKY SCORE ${skyScore}/100`, 60, 634)

  // Required footer line
  ctx.fillStyle = 'rgba(242, 240, 234, 0.85)'
  ctx.font = 'italic 17px serif'
  ctx.fillText('The charter is not signed yet.', 42, 690)

  ctx.fillStyle = 'rgba(242, 240, 234, 0.5)'
  ctx.font = '600 13px monospace'
  ctx.textAlign = 'right'
  ctx.fillText('A MESSAGE FROM 2126', width - 42, 690)
  ctx.textAlign = 'left'
}

export function CharterRoom({
  initialChoices = {},
  reducedMotion = false,
  onComplete,
  onReplay,
  onClose,
}) {
  const initialComplete = useMemo(
    () => CHARTER_CLAUSES.every((c) => Boolean(initialChoices[c.id])),
    [initialChoices],
  )

  const [choices, setChoices] = useState(() => ({ ...initialChoices }))
  const [clauseIdx, setClauseIdx] = useState(0)
  const [completed, setCompleted] = useState(initialComplete)
  const [typedIntro, setTypedIntro] = useState(
    reducedMotion || initialComplete ? CHARTER_INTRO : '',
  )
  const [typedClosing, setTypedClosing] = useState('')

  const receiptCanvasRef = useRef(null)
  const timeoutsRef = useRef([])

  const clearTimers = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id))
    timeoutsRef.current = []
  }, [])

  // Lock outer page scrolling cleanly while Charter Room is open
  useEffect(() => {
    const htmlEl = document.documentElement
    const bodyEl = document.body
    const prevHtml = htmlEl.style.overflow
    const prevBody = bodyEl.style.overflow
    htmlEl.style.overflow = 'hidden'
    bodyEl.style.overflow = 'hidden'
    return () => {
      htmlEl.style.overflow = prevHtml
      bodyEl.style.overflow = prevBody
      clearTimers()
    }
  }, [clearTimers])

  // Escape closes overlay cleanly
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        soundEngine.playClick()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // Type intro line cleanly on active session start
  useEffect(() => {
    if (completed || reducedMotion) {
      setTypedIntro(CHARTER_INTRO)
      return
    }
    setTypedIntro('')
    let idx = 0
    const step = () => {
      idx += 1
      const next = CHARTER_INTRO.slice(0, idx)
      setTypedIntro(next)
      if (next[idx - 1]?.trim()) {
        playSoftTypeClick(soundEngine.isMuted())
      }
      if (idx < CHARTER_INTRO.length) {
        const id = window.setTimeout(step, 24)
        timeoutsRef.current.push(id)
      }
    }
    const startId = window.setTimeout(step, 180)
    timeoutsRef.current.push(startId)
    return () => {
      clearTimers()
    }
  }, [completed, reducedMotion, clearTimers])

  const liveSkyScore = useMemo(() => computeSkyScore(choices), [choices])
  const tierInfo = useMemo(() => getSkyTierInfo(liveSkyScore), [liveSkyScore])
  const serial = useMemo(() => buildSerial(choices), [choices])
  const dateStr = useMemo(() => new Date().toISOString().slice(0, 10), [])

  // When completed, type Archivist closing message + render Return Receipt canvas
  useEffect(() => {
    if (!completed) return
    drawReceiptCanvas(receiptCanvasRef.current, choices, liveSkyScore, tierInfo, serial, dateStr)

    if (reducedMotion) {
      setTypedClosing(tierInfo.closing)
      return
    }

    setTypedClosing('')
    let idx = 0
    const step = () => {
      idx += 1
      const next = tierInfo.closing.slice(0, idx)
      setTypedClosing(next)
      if (next[idx - 1]?.trim()) {
        playSoftTypeClick(soundEngine.isMuted())
      }
      if (idx < tierInfo.closing.length) {
        const id = window.setTimeout(step, 16)
        timeoutsRef.current.push(id)
      }
    }
    const startId = window.setTimeout(() => {
      playSoftTypeClick(soundEngine.isMuted())
      step()
    }, 260)
    timeoutsRef.current.push(startId)

    return () => {
      clearTimers()
    }
  }, [completed, choices, liveSkyScore, tierInfo, serial, dateStr, reducedMotion, clearTimers])

  const currentClause = CHARTER_CLAUSES[clauseIdx]
  const currentSelectedId = currentClause ? choices[currentClause.id] : null
  const currentSelectedOption = currentClause
    ? currentClause.options.find((o) => o.id === currentSelectedId)
    : null

  const handleSelectOption = (option) => {
    soundEngine.playClick()
    setChoices((prev) => ({ ...prev, [currentClause.id]: option.id }))
  }

  const handleAdvance = () => {
    if (!currentSelectedOption) return
    soundEngine.playClick()
    if (clauseIdx + 1 < CHARTER_CLAUSES.length) {
      setClauseIdx((i) => i + 1)
    } else {
      const finalScore = computeSkyScore(choices)
      playUnlockTone(soundEngine.isMuted())
      setCompleted(true)
      onComplete?.(choices, finalScore)
    }
  }

  const handleDownloadReceipt = () => {
    soundEngine.playClick()
    const canvas = receiptCanvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `2026-return-receipt-${serial.toLowerCase()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const handleReplay = () => {
    clearTimers()
    soundEngine.playClick()
    setChoices({})
    setClauseIdx(0)
    setCompleted(false)
    setTypedClosing('')
    onReplay?.()
  }

  return (
    <div
      className="kaiku-charter-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={CHARTER_TITLE}
    >
      <SkyCanvas score={liveSkyScore} reducedMotion={reducedMotion} />

      <div className="kaiku-charter-scrim" aria-hidden="true" />

      <div className="kaiku-charter-container">
        <header className="kaiku-charter-topbar">
          <div>
            <span className="kaiku-charter-kicker mono">STAGE 3 // THE CHARTER ROOM</span>
            <h2 className="kaiku-charter-title">{CHARTER_TITLE}</h2>
          </div>

          <div className="kaiku-charter-topmeta">
            <span className="kaiku-charter-scorepill mono">
              SKY INDEX: <strong>{liveSkyScore}</strong>/100
            </span>
            <button
              type="button"
              className="kaiku-consult-close"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onClose()
              }}
              aria-label="Close Charter Room"
            >
              <X size={15} />
            </button>
          </div>
        </header>

        {!completed ? (
          <div className="kaiku-charter-card">
            <p className="kaiku-charter-intro mono">
              {typedIntro}
              {typedIntro.length < CHARTER_INTRO.length && (
                <span className="kaiku-cursor" aria-hidden="true">_</span>
              )}
            </p>

            <div className="kaiku-charter-progressrow">
              <span className="mono kaiku-charter-step">
                CLAUSE {clauseIdx + 1}/{CHARTER_CLAUSES.length} · {currentClause.code}
              </span>
              <div className="kaiku-charter-segments" aria-hidden="true">
                {CHARTER_CLAUSES.map((c, idx) => (
                  <span
                    key={c.id}
                    className={`kaiku-charter-seg ${
                      idx < clauseIdx
                        ? 'is-done'
                        : idx === clauseIdx
                          ? 'is-active'
                          : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="kaiku-charter-question">
              <h3>{currentClause.title}</h3>
              <p>{currentClause.prompt}</p>
            </div>

            <div className="kaiku-charter-options" role="radiogroup" aria-label={currentClause.title}>
              {currentClause.options.map((opt) => {
                const isPicked = opt.id === currentSelectedId
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    className={`kaiku-charter-opt ${isPicked ? 'is-picked' : ''}`}
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => handleSelectOption(opt)}
                  >
                    <div className="kaiku-charter-opt__head mono">
                      <span>{opt.tier.toUpperCase()}</span>
                      <span>+{opt.score} SKY PTS</span>
                    </div>
                    <p className="kaiku-charter-opt__label">{opt.label}</p>
                  </button>
                )
              })}
            </div>

            {currentSelectedOption && (
              <div className="kaiku-charter-consequence mono" role="status">
                <span>CONSEQUENCE:</span> {currentSelectedOption.consequence}
              </div>
            )}

            <div className="kaiku-charter-actions">
              <button
                type="button"
                className="btn-chamfer"
                disabled={!currentSelectedOption}
                onMouseEnter={() => {
                  if (currentSelectedOption) soundEngine.playHover()
                }}
                onClick={handleAdvance}
              >
                <span>
                  {clauseIdx + 1 < CHARTER_CLAUSES.length
                    ? `NEXT CLAUSE (${clauseIdx + 2}/${CHARTER_CLAUSES.length})`
                    : 'SEAL 2026 CHARTER'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="kaiku-charter-result">
            <div className="kaiku-charter-summary">
              <div className="kaiku-charter-tierrow">
                <span
                  className="kaiku-charter-tierbadge mono"
                  style={{ borderColor: tierInfo.accent, color: tierInfo.accent }}
                >
                  2126 RESULT // {tierInfo.tier.toUpperCase()}
                </span>
                <span className="kaiku-charter-finalscore mono">
                  SKY SCORE: <strong>{liveSkyScore}</strong> / 100
                </span>
              </div>

              <p className="kaiku-charter-closing mono">
                {typedClosing}
                {typedClosing.length < tierInfo.closing.length && (
                  <span className="kaiku-cursor" aria-hidden="true">_</span>
                )}
              </p>

              <div className="kaiku-charter-result-actions">
                <button
                  type="button"
                  className="btn-chamfer"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={handleDownloadReceipt}
                >
                  <Download size={13} />
                  <span>DOWNLOAD RECEIPT</span>
                </button>

                <button
                  type="button"
                  className="kaiku-btn-decline mono"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={handleReplay}
                >
                  <RotateCcw size={13} />
                  <span>REPLAY</span>
                </button>
              </div>
            </div>

            <div className="kaiku-receipt-wrap">
              <canvas
                ref={receiptCanvasRef}
                className="kaiku-receipt-canvas"
                aria-label="2026 Return Receipt"
              />

              <article className="kaiku-receipt-mobile" aria-label="2026 Return Receipt">
                <div className="kaiku-receipt-mobile__frame">
                  <header className="kaiku-receipt-mobile__head">
                    <span className="kaiku-receipt-mobile__kicker mono">
                      RELAY-2126 // DECLASSIFIED RETURN ARCHIVE
                    </span>
                    <h3 className="kaiku-receipt-mobile__title">2026 RETURN RECEIPT</h3>
                    <div className="kaiku-receipt-mobile__meta mono">
                      <span>SERIAL: {serial}</span>
                      <span>DATE: {dateStr}</span>
                    </div>
                  </header>

                  <div className="kaiku-receipt-mobile__clauses">
                    {CHARTER_CLAUSES.map((clause) => {
                      const picked = clause.options.find((o) => o.id === choices[clause.id])
                      const tag = picked ? `${picked.tier.toUpperCase()} (${picked.score})` : 'UNDECIDED'
                      const label = picked ? picked.label : 'No option recorded.'
                      return (
                        <div key={clause.id} className="kaiku-receipt-mobile__clause">
                          <div className="kaiku-receipt-mobile__clause-top mono">
                            <span className="kaiku-receipt-mobile__clause-id">{clause.id.toUpperCase()}</span>
                            <span className="kaiku-receipt-mobile__clause-tag">{tag}</span>
                          </div>
                          <p className="kaiku-receipt-mobile__clause-label">{label}</p>
                        </div>
                      )
                    })}
                  </div>

                  <div
                    className="kaiku-receipt-mobile__outcome"
                    style={{ borderColor: tierInfo.accent }}
                  >
                    <span className="kaiku-receipt-mobile__outcome-label mono">2126 SKY OUTCOME</span>
                    <strong className="kaiku-receipt-mobile__outcome-val">
                      {tierInfo.tier.toUpperCase()} · SKY SCORE {liveSkyScore}/100
                    </strong>
                  </div>

                  <footer className="kaiku-receipt-mobile__foot">
                    <span className="kaiku-receipt-mobile__unsigned">The charter is not signed yet.</span>
                    <span className="kaiku-receipt-mobile__brand mono">A MESSAGE FROM 2126</span>
                  </footer>
                </div>
              </article>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
