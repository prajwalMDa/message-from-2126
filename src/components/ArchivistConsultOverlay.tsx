import { useCallback, useEffect, useRef, useState } from 'react'
import { Radio, Terminal, X } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import {
  CONSULT_CUTOFF_LINES,
  CONSULT_OPENING_LINE,
  CONSULT_OPTIONS,
  type ConsultOption,
} from '../data/consult.js'
import { playParityMismatchTone, playSoftTypeClick } from './decodeAudio'

interface TranscriptEntry {
  id: string
  speaker: 'ARCHIVIST' | 'YOU' | 'SYSTEM'
  text: string
  cutoff?: boolean
}

interface ArchivistConsultOverlayProps {
  sfxMuted: boolean
  reducedMotion: boolean
  onComplete: () => void
  onClose: () => void
}

const MAX_ROUNDS = 3
const WINDOW_SECONDS = 90

export function ArchivistConsultOverlay({
  sfxMuted,
  reducedMotion,
  onComplete,
  onClose,
}: ArchivistConsultOverlayProps) {
  const [entries, setEntries] = useState<TranscriptEntry[]>([])
  const [typingSpeaker, setTypingSpeaker] = useState<'ARCHIVIST' | 'SYSTEM' | null>('ARCHIVIST')
  const [typingText, setTypingText] = useState('')
  const [roundsDone, setRoundsDone] = useState(0)
  const [askedIds, setAskedIds] = useState<string[]>([])
  const [secondsLeft, setSecondsLeft] = useState(WINDOW_SECONDS)
  const [pendingReply, setPendingReply] = useState(false)
  const [isGlitching, setIsGlitching] = useState(false)
  const [terminated, setTerminated] = useState(false)

  const feedRef = useRef<HTMLDivElement>(null)
  const timeoutsRef = useRef<number[]>([])
  const mutedRef = useRef(sfxMuted)
  const terminatedRef = useRef(false)
  const completedEmittedRef = useRef(false)

  mutedRef.current = sfxMuted

  const clearTypingTimers = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id))
    timeoutsRef.current = []
  }, [])

  // Auto-scroll terminal log cleanly as text types
  useEffect(() => {
    const el = feedRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [entries, typingText, terminated])

  const typeMessage = useCallback(
    (
      speaker: 'ARCHIVIST' | 'SYSTEM',
      fullText: string,
      onDone: () => void,
      stepMs = 18,
    ) => {
      clearTypingTimers()
      if (reducedMotion) {
        setTypingSpeaker(null)
        setTypingText('')
        setEntries((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, speaker, text: fullText },
        ])
        onDone()
        return
      }

      setTypingSpeaker(speaker)
      setTypingText('')
      let idx = 0

      const step = () => {
        idx += 1
        const nextSlice = fullText.slice(0, idx)
        setTypingText(nextSlice)
        if (nextSlice[idx - 1]?.trim()) {
          playSoftTypeClick(mutedRef.current)
        }
        if (idx < fullText.length) {
          const id = window.setTimeout(step, stepMs)
          timeoutsRef.current.push(id)
        } else {
          setTypingSpeaker(null)
          setTypingText('')
          setEntries((prev) => [
            ...prev,
            { id: `${Date.now()}-${Math.random()}`, speaker, text: fullText },
          ])
          onDone()
        }
      }

      const startId = window.setTimeout(step, stepMs)
      timeoutsRef.current.push(startId)
    },
    [clearTypingTimers, reducedMotion],
  )

  const triggerCutoffSequence = useCallback(() => {
    if (terminatedRef.current) return
    terminatedRef.current = true
    clearTypingTimers()
    setPendingReply(false)
    setTypingSpeaker(null)
    setTypingText('')
    setIsGlitching(true)
    playParityMismatchTone(mutedRef.current)

    const glitchDelay = reducedMotion ? 0 : 420
    const tId = window.setTimeout(() => {
      setIsGlitching(false)
      typeMessage(
        'ARCHIVIST',
        CONSULT_CUTOFF_LINES[0],
        () => {
          playParityMismatchTone(mutedRef.current)
          setEntries((prev) => [
            ...prev,
            {
              id: `cutoff-${Date.now()}`,
              speaker: 'SYSTEM',
              text: CONSULT_CUTOFF_LINES[1],
              cutoff: true,
            },
          ])
          setTerminated(true)
          if (!completedEmittedRef.current) {
            completedEmittedRef.current = true
            onComplete()
          }
        },
        16,
      )
    }, glitchDelay)
    timeoutsRef.current.push(tId)
  }, [clearTypingTimers, onComplete, reducedMotion, typeMessage])

  // Opening greeting + cleanup on unmount
  useEffect(() => {
    typeMessage('ARCHIVIST', CONSULT_OPENING_LINE, () => {}, 16)
    return () => {
      clearTypingTimers()
    }
  }, [clearTypingTimers, typeMessage])

  // 90-second carrier window countdown
  useEffect(() => {
    if (terminated) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id)
          triggerCutoffSequence()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [terminated, triggerCutoffSequence])

  // Lock outer page scroll while modal is open and restore cleanly on close/unmount
  useEffect(() => {
    const htmlEl = document.documentElement
    const bodyEl = document.body
    const prevHtmlOverflow = htmlEl.style.overflow
    const prevBodyOverflow = bodyEl.style.overflow
    htmlEl.style.overflow = 'hidden'
    bodyEl.style.overflow = 'hidden'
    return () => {
      htmlEl.style.overflow = prevHtmlOverflow
      bodyEl.style.overflow = prevBodyOverflow
    }
  }, [])

  // Escape closes overlay cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleSelectOption = (option: ConsultOption) => {
    if (
      typingSpeaker !== null ||
      pendingReply ||
      terminated ||
      terminatedRef.current ||
      askedIds.includes(option.id)
    ) {
      return
    }
    soundEngine.playClick()

    const nextRound = roundsDone + 1
    setRoundsDone(nextRound)
    setAskedIds((prev) => (prev.includes(option.id) ? prev : [...prev, option.id]))
    setEntries((prev) => [
      ...prev,
      { id: `you-${Date.now()}`, speaker: 'YOU', text: option.prompt },
    ])
    setPendingReply(true)

    const delayId = window.setTimeout(
      () => {
        if (terminatedRef.current) return
        setPendingReply(false)
        typeMessage(
          'ARCHIVIST',
          option.reply,
          () => {
            if (nextRound >= MAX_ROUNDS) {
              const pauseId = window.setTimeout(() => {
                triggerCutoffSequence()
              }, reducedMotion ? 120 : 480)
              timeoutsRef.current.push(pauseId)
            }
          },
          17,
        )
      },
      reducedMotion ? 0 : 500,
    )
    timeoutsRef.current.push(delayId)
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')
  const busy = typingSpeaker !== null || pendingReply || isGlitching || terminated

  return (
    <div
      className={`kaiku-consult-overlay ${isGlitching ? 'is-glitching' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Archivist Consultation Silent Radio Terminal"
    >
      <div className="kaiku-consult-shell">
        <header className="kaiku-consult-header mono">
          <div className="kaiku-consult-title">
            <Radio size={14} className="kaiku-consult-icon" />
            <span>STAGE 2 // ARCHIVIST CONSULTATION</span>
          </div>

          <div className="kaiku-consult-metrics">
            <span className="kaiku-consult-pill">
              ROUND {Math.min(roundsDone, MAX_ROUNDS)}/{MAX_ROUNDS}
            </span>
            <span className={`kaiku-consult-pill ${secondsLeft <= 15 ? 'is-urgent' : ''}`}>
              CARRIER {mm}:{ss}
            </span>

            <button
              type="button"
              className="kaiku-consult-close"
              onClick={() => {
                soundEngine.playClick()
                onClose()
              }}
              onMouseEnter={() => soundEngine.playHover()}
              aria-label="Close terminal overlay"
            >
              <X size={15} />
            </button>
          </div>
        </header>

        <div className="kaiku-consult-feed mono" ref={feedRef}>
          {entries.map((entry) => (
            <div
              key={entry.id}
              className={`kaiku-consult-line ${entry.speaker === 'YOU' ? 'is-you' : ''} ${entry.cutoff ? 'is-cutoff' : ''}`}
            >
              <span className="kaiku-consult-tag">
                {entry.speaker === 'YOU'
                  ? 'YOU >'
                  : entry.speaker === 'SYSTEM'
                    ? 'SYS //'
                    : 'ARCHIVIST >'}
              </span>
              <span className="kaiku-consult-text">{entry.text}</span>
            </div>
          ))}

          {typingSpeaker && (
            <div className="kaiku-consult-line is-typing">
              <span className="kaiku-consult-tag">
                {typingSpeaker === 'SYSTEM' ? 'SYS //' : 'ARCHIVIST >'}
              </span>
              <span className="kaiku-consult-text">
                {typingText}
                <span className="kaiku-cursor" aria-hidden="true">_</span>
              </span>
            </div>
          )}
        </div>

        <footer className="kaiku-consult-footer">
          {!terminated ? (
            <div className="kaiku-consult-options" aria-label="Consultation prompts">
              <div className="kaiku-consult-prompt-label mono">
                <Terminal size={12} />
                <span>SELECT TRANSMISSION ({MAX_ROUNDS - roundsDone} REMAINING):</span>
              </div>
              <div className="kaiku-consult-btn-row">
                {CONSULT_OPTIONS.map((opt) => {
                  const alreadyAsked = askedIds.includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busy || alreadyAsked}
                      aria-pressed={alreadyAsked}
                      className={`kaiku-consult-option mono ${alreadyAsked ? 'is-selected' : 'is-unselected'}`}
                      onMouseEnter={() => {
                        if (!busy && !alreadyAsked) soundEngine.playHover()
                      }}
                      onClick={() => handleSelectOption(opt)}
                    >
                      <span className="kaiku-consult-option__prompt">{opt.prompt}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="kaiku-consult-ended">
              <span className="mono kaiku-consult-ended__note">
                STAGE 2 MARKED COMPLETED · STAGE 3 UNLOCKED
              </span>
              <button
                type="button"
                className="btn-chamfer"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  onClose()
                }}
              >
                <span>CONTINUE TO STAGE 3</span>
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>
  )
}
