import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Clock, Play } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import { getSkyTierInfo } from '../data/charter.js'
import { ArchivistConsultOverlay } from './ArchivistConsultOverlay'
import { CharterRoom } from './CharterRoom.jsx'
import {
  playDecryptSequenceAudio,
  playParityMismatchTone,
  playSoftTypeClick,
  playUnlockTone,
  stopDecryptSequenceAudio,
} from './decodeAudio'

interface DecodeStageProps {
  onGoToStory: () => void
}

type DecodePhase = 'locked' | 'decrypting' | 'glitch' | 'cards'

export interface DecodeStoredState {
  unlocked?: boolean
  stage2Complete: boolean
  charterChoices: Record<string, string>
  skyScore: number | null
}

export const DECODE_STORAGE_KEY = 'm2126_decode_state'

// Clears persisted browser storage on page load/refresh so reloading the site always resets Decode progress,
// while keeping state in memory when switching SPA tabs without refreshing.
let memoryDecodeState: DecodeStoredState = {
  unlocked: false,
  stage2Complete: false,
  charterChoices: {},
  skyScore: null,
}

if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(DECODE_STORAGE_KEY)
  } catch {
    // Ignore storage access errors
  }
}

export function readDecodeState(): DecodeStoredState {
  return {
    ...memoryDecodeState,
    charterChoices: { ...memoryDecodeState.charterChoices },
  }
}

export function writeDecodeState(next: DecodeStoredState): void {
  memoryDecodeState = {
    ...next,
    charterChoices: { ...next.charterChoices },
  }
}

const TARGET_DIGITS = ['7', '4', '9']
const DECRYPT_DURATION_MS = 2500
const GLITCH_DURATION_MS = 340
const DECRYPT_HEADING = 'DECRYPTING...'
const ORBIT_SWEEP_CIRC = 2 * Math.PI * 214

export function DecodeStage({ onGoToStory }: DecodeStageProps) {
  const [savedState, setSavedState] = useState<DecodeStoredState>(() => readDecodeState())
  const [passDigits, setPassDigits] = useState<string[]>(['', '', ''])
  const [phase, setPhase] = useState<DecodePhase>(() =>
    readDecodeState().unlocked ? 'cards' : 'locked',
  )
  const [decryptPct, setDecryptPct] = useState(0)
  const [typedHeading, setTypedHeading] = useState('')
  const [errorShake, setErrorShake] = useState(false)
  const [parityMismatch, setParityMismatch] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [consultOpen, setConsultOpen] = useState(false)
  const [charterOpen, setCharterOpen] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const timeoutsRef = useRef<number[]>([])
  const rafRef = useRef<number>(0)
  const sfxMuted = soundEngine.isMuted()
  const mutedRef = useRef(sfxMuted)
  mutedRef.current = sfxMuted

  const updateStoredState = useCallback(
    (updater: (prev: DecodeStoredState) => DecodeStoredState) => {
      setSavedState((prev) => {
        const next = updater(prev)
        writeDecodeState(next)
        return next
      })
    },
    [],
  )

  const clearScheduled = useCallback(() => {
    stopDecryptSequenceAudio()
    timeoutsRef.current.forEach((id) => window.clearTimeout(id))
    timeoutsRef.current = []
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => {
      mq.removeEventListener('change', sync)
      clearScheduled()
    }
  }, [clearScheduled])

  const startDecryptSequence = useCallback(() => {
    clearScheduled()
    setErrorShake(false)
    setParityMismatch(false)
    setPhase('decrypting')
    setDecryptPct(0)
    playDecryptSequenceAudio(mutedRef.current, DECRYPT_DURATION_MS)

    if (reducedMotion) {
      setTypedHeading(DECRYPT_HEADING)
      setDecryptPct(100)
      const doneId = window.setTimeout(() => {
        playUnlockTone(mutedRef.current)
        updateStoredState((prev) => ({ ...prev, unlocked: true }))
        setPhase('cards')
      }, DECRYPT_DURATION_MS)
      timeoutsRef.current.push(doneId)
      return
    }

    setTypedHeading('')

    let hIdx = 0

    const typeNext = () => {
      if (hIdx < DECRYPT_HEADING.length) {
        hIdx += 1
        setTypedHeading(DECRYPT_HEADING.slice(0, hIdx))
        const id = window.setTimeout(typeNext, 56)
        timeoutsRef.current.push(id)
      }
    }
    typeNext()

    const startTime = performance.now()
    const tickProgress = (now: number) => {
      const elapsed = now - startTime
      const pct = Math.min(100, (elapsed / DECRYPT_DURATION_MS) * 100)
      setDecryptPct(pct)
      if (elapsed < DECRYPT_DURATION_MS) {
        rafRef.current = requestAnimationFrame(tickProgress)
      }
    }
    rafRef.current = requestAnimationFrame(tickProgress)

    const glitchId = window.setTimeout(() => {
      setDecryptPct(100)
      setPhase('glitch')
      const revealId = window.setTimeout(() => {
        playUnlockTone(mutedRef.current)
        updateStoredState((prev) => ({ ...prev, unlocked: true }))
        setPhase('cards')
      }, GLITCH_DURATION_MS)
      timeoutsRef.current.push(revealId)
    }, DECRYPT_DURATION_MS)

    timeoutsRef.current.push(glitchId)
  }, [clearScheduled, reducedMotion, updateStoredState])

  const submitPasskey = useCallback(
    (vals: string[]) => {
      const ok =
        vals[0] === TARGET_DIGITS[0] &&
        vals[1] === TARGET_DIGITS[1] &&
        vals[2] === TARGET_DIGITS[2]

      if (ok) {
        startDecryptSequence()
      } else {
        playParityMismatchTone(mutedRef.current)
        setParityMismatch(true)
        setErrorShake(false)
        requestAnimationFrame(() => setErrorShake(true))
      }
    },
    [startDecryptSequence],
  )

  const handlePassBoxChange = (idx: number, raw: string) => {
    const char = raw.replace(/\D/g, '').slice(-1)
    playSoftTypeClick(sfxMuted)
    setErrorShake(false)
    setParityMismatch(false)

    const next = [...passDigits]
    next[idx] = char
    setPassDigits(next)

    if (char && idx < 2) {
      inputRefs.current[idx + 1]?.focus()
    }
    if (next.every((d) => d.length === 1)) {
      const id = window.setTimeout(() => submitPasskey(next), 180)
      timeoutsRef.current.push(id)
    }
  }

  const handlePassBoxKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !passDigits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus()
    } else if (e.key === 'Enter') {
      submitPasskey(passDigits)
    }
  }

  const handleBackToLock = () => {
    clearScheduled()
    playSoftTypeClick(sfxMuted)
    updateStoredState((prev) => ({ ...prev, unlocked: false }))
    setPhase('locked')
    setPassDigits(['', '', ''])
    setParityMismatch(false)
    setErrorShake(false)
  }

  const stage2Done = savedState.stage2Complete
  const stage3Done = savedState.skyScore !== null
  const stage3Tier = stage3Done ? getSkyTierInfo(savedState.skyScore ?? 0) : null
  const isUnlocking = phase === 'decrypting' || phase === 'glitch'

  return (
    <section id="decode" className="section grid-backdrop section--view-full kaiku-decode-shell">
      <div className="container">
        {phase !== 'cards' && (
          <div
            className={`kaiku-passkey-stage ${errorShake ? 'is-shaking' : ''} ${parityMismatch ? 'is-mismatch' : ''} ${isUnlocking ? 'is-unlocking' : ''} ${phase === 'glitch' ? 'is-glitching' : ''}`}
          >
            <div className="kaiku-passkey-flank mono" aria-hidden="true">
              <span className="kaiku-passkey-flank__box" />
              <span>LOG 749 ZX _</span>
              <span className="kaiku-passkey-flank__line" />
            </div>

            <div className="kaiku-passkey-center">
              {/* Outer primary dotted reticle + opposing cyan/warning arcs (exact idle look) */}
              <svg className="kaiku-reticle-ring kaiku-orbit--outer" viewBox="0 0 520 520" aria-hidden="true">
                <circle
                  cx="260"
                  cy="260"
                  r="236"
                  fill="none"
                  stroke={parityMismatch ? 'rgba(255, 92, 92, 0.36)' : 'rgba(242, 240, 234, 0.25)'}
                  strokeWidth="1.2"
                  strokeDasharray="2 7"
                />
                <circle
                  cx="260"
                  cy="260"
                  r="250"
                  fill="none"
                  stroke={parityMismatch ? 'rgba(255, 92, 92, 0.85)' : 'rgba(0, 240, 181, 0.52)'}
                  strokeWidth="2"
                  strokeDasharray="110 680"
                  strokeDashoffset="40"
                />
                <circle
                  cx="260"
                  cy="260"
                  r="250"
                  fill="none"
                  stroke={parityMismatch ? 'rgba(255, 92, 92, 0.85)' : 'rgba(0, 240, 181, 0.52)'}
                  strokeWidth="2"
                  strokeDasharray="110 680"
                  strokeDashoffset="432"
                />
              </svg>

              {/* Crimson shockwave pulse when a wrong code triggers PARITY MISMATCH */}
              {errorShake && parityMismatch && (
                <div className="kaiku-mismatch-ring" aria-hidden="true" />
              )}

              {/* Multiple counter-rotating orbits emerge out of that single ring only during decryption */}
              {isUnlocking && (
                <>
                  <div className="kaiku-orbit-layer kaiku-orbit-layer--halo" aria-hidden="true">
                    <svg className="kaiku-reticle-ring kaiku-orbit--halo" viewBox="0 0 560 560">
                      <circle
                        cx="280"
                        cy="280"
                        r="268"
                        fill="none"
                        stroke="rgba(0, 240, 181, 0.34)"
                        strokeWidth="1.2"
                        strokeDasharray="36 58 10 58"
                      />
                    </svg>
                  </div>

                  <div className="kaiku-orbit-layer kaiku-orbit-layer--mid" aria-hidden="true">
                    <svg className="kaiku-reticle-ring kaiku-orbit--mid" viewBox="0 0 520 520">
                      <circle
                        cx="260"
                        cy="260"
                        r="224"
                        fill="none"
                        stroke="rgba(0, 240, 181, 0.72)"
                        strokeWidth="1.6"
                        strokeDasharray="64 42 18 42"
                      />
                    </svg>
                  </div>

                  <div className="kaiku-orbit-layer kaiku-orbit-layer--inner" aria-hidden="true">
                    <svg className="kaiku-reticle-ring kaiku-orbit--inner" viewBox="0 0 520 520">
                      <circle
                        cx="260"
                        cy="260"
                        r="196"
                        fill="none"
                        stroke="rgba(242, 240, 234, 0.44)"
                        strokeWidth="1.2"
                        strokeDasharray="3 9"
                      />
                      <circle
                        cx="260"
                        cy="260"
                        r="182"
                        fill="none"
                        stroke="rgba(0, 240, 181, 0.58)"
                        strokeWidth="1.8"
                        strokeDasharray="48 92"
                      />
                    </svg>
                  </div>

                  <div className="kaiku-orbit-layer kaiku-orbit-layer--core" aria-hidden="true">
                    <svg className="kaiku-reticle-ring kaiku-orbit--core" viewBox="0 0 520 520">
                      <circle
                        cx="260"
                        cy="260"
                        r="164"
                        fill="none"
                        stroke="rgba(0, 240, 181, 0.48)"
                        strokeWidth="1.2"
                        strokeDasharray="24 38 8 38"
                      />
                    </svg>
                  </div>

                  <svg className="kaiku-reticle-ring kaiku-orbit--progress" viewBox="0 0 520 520" aria-hidden="true">
                    <circle
                      cx="260"
                      cy="260"
                      r="214"
                      fill="none"
                      stroke="var(--c-cyan)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeDasharray={ORBIT_SWEEP_CIRC}
                      strokeDashoffset={ORBIT_SWEEP_CIRC * (1 - decryptPct / 100)}
                      transform="rotate(-90 260 260)"
                    />
                  </svg>
                </>
              )}

              <div className="kaiku-passkey-inner">
                <h2 className="kaiku-passkey-heading">
                  {isUnlocking ? (
                    <span className="kaiku-decrypt-label mono" role="status" aria-live="polite">
                      {typedHeading}
                      <span className="kaiku-cursor" aria-hidden="true">_</span>
                    </span>
                  ) : (
                    'ENTER PASSKEY'
                  )}
                </h2>

                <div
                  className={`kaiku-passkey-boxes ${errorShake ? 'is-shaking' : ''}`}
                  role="group"
                  aria-label="Encrypted passkey"
                >
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      readOnly={isUnlocking}
                      value={passDigits[idx]}
                      onChange={(e) => handlePassBoxChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePassBoxKeyDown(idx, e)}
                      aria-label={`Passkey digit ${idx + 1}`}
                      className={`kaiku-passkey-box mono ${parityMismatch ? 'is-error' : ''} ${isUnlocking ? 'is-locked-ok' : ''}`}
                    />
                  ))}
                </div>

                {isUnlocking ? (
                  <div className="kaiku-orbit-progress">
                    <div className="kaiku-decrypt-bar" aria-hidden="true">
                      <div
                        className="kaiku-decrypt-bar__fill"
                        style={{ width: `${decryptPct}%` }}
                      />
                    </div>
                    <span className="kaiku-decrypt-pct mono">{Math.round(decryptPct)}%</span>
                  </div>
                ) : (
                  <>
                    <p className="kaiku-passkey-sub mono">
                      ENTER THE PASSCODE FROM THE STORY
                      <br />
                      OR{' '}
                      <button
                        type="button"
                        className="kaiku-passkey-clue-link mono"
                        onClick={() => {
                          playSoftTypeClick(sfxMuted)
                          setShowHint((h) => !h)
                        }}
                      >
                        REVEAL CLUE
                      </button>
                    </p>

                    {showHint && (
                      <div className="kaiku-passkey-hint mono">
                        <span>LISTEN TO THE FINAL NUMBERS BEFORE SIGNAL LOSS IN SCENE 08</span>
                        <button
                          type="button"
                          className="btn-chamfer kaiku-passkey-redirect"
                          onClick={() => {
                            playSoftTypeClick(sfxMuted)
                            onGoToStory()
                          }}
                        >
                          <Play size={11} />
                          <span>WATCH SCENE 08</span>
                        </button>
                      </div>
                    )}

                    {parityMismatch && (
                      <div className="kaiku-mismatch-wrap">
                        <p className="decode-error mono" role="status">
                          PARITY MISMATCH
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="kaiku-passkey-flank kaiku-passkey-flank--right mono" aria-hidden="true">
              <span className="kaiku-passkey-flank__line" />
              <span>PARITY BRIDGE // 1.42 THz</span>
              <span className="kaiku-passkey-flank__box" />
            </div>

            <div className="kaiku-passkey-foot mono" aria-hidden="true">
              <span>CIPHER: AES-256 ENCRYPTED</span>
              <span>CONNECTED: {isUnlocking ? 1 : 0} · ENGINE: RELAY-2126</span>
            </div>
          </div>
        )}

        {phase === 'cards' && (
          <div className="kaiku-circuit-frame is-connected">
            <div className="kaiku-top-bar">
              <button
                type="button"
                className="kaiku-back-btn mono"
                onClick={handleBackToLock}
              >
                <span className="kaiku-back-btn__circle">
                  <ArrowLeft size={14} />
                </span>
                <span>LOCK TERMINAL</span>
              </button>
            </div>

            <div className="kaiku-stages-grid">
              {/* STAGE 1: COMPLETED */}
              <div className="kaiku-stage-slot">
                <div className="kaiku-stage-tab kaiku-stage-tab--muted mono">
                  <Check size={11} strokeWidth={2.5} />
                  <span>COMPLETED</span>
                </div>
                <div className="kaiku-stage-card kaiku-stage-card--muted">
                  <span className="kaiku-stage-num mono">STAGE 1</span>
                  <h3>BEGIN YOUR JOURNEY</h3>
                  <span className="kaiku-stage-tick" aria-hidden="true" />

                  <div className="kaiku-stage-field mono">
                    <span>OBJECTIVE:</span>
                    <p>INTERCEPT 2126 STORY TRANSMISSION AND RECOVER THE PARITY PASSKEY.</p>
                  </div>
                  <div className="kaiku-stage-field mono">
                    <span>DATE:</span>
                    <p>DECEMBER 01, 2026</p>
                  </div>
                  <div className="kaiku-stage-field mono">
                    <span>POINT OF CONTACT:</span>
                    <p>CLARA VOSS, SIGNAL ARCHIVE</p>
                  </div>

                  <div className="kaiku-stage-foot mono">■ LOG 765 A _</div>
                </div>
              </div>

              {/* STAGE 2: IN PROGRESS -> COMPLETED */}
              <div className={`kaiku-stage-slot ${!stage2Done ? 'is-featured' : ''}`}>
                <div
                  className={`kaiku-stage-tab ${stage2Done ? 'kaiku-stage-tab--muted' : 'kaiku-stage-tab--active'} mono`}
                >
                  {stage2Done && <Check size={11} strokeWidth={2.5} />}
                  <span>{stage2Done ? 'COMPLETED' : 'IN PROGRESS'}</span>
                </div>
                <div
                  className={`kaiku-stage-card ${stage2Done ? 'kaiku-stage-card--muted' : 'kaiku-stage-card--active'}`}
                >
                  <span className="kaiku-stage-num mono">STAGE 2</span>
                  <h3>ARCHIVIST CONSULTATION</h3>
                  <span className={`kaiku-stage-tick ${!stage2Done ? 'is-accent' : ''}`} aria-hidden="true" />

                  <div className="kaiku-stage-field mono">
                    <span>OBJECTIVE:</span>
                    <p>DIRECT SILENT RADIO-TERMINAL CONSULTATION BEFORE COURSE LOCK.</p>
                  </div>
                  <div className="kaiku-stage-field mono">
                    <span>DATE:</span>
                    <p>DECEMBER 06, 2026</p>
                  </div>
                  <div className="kaiku-stage-field mono">
                    <span>POINT OF CONTACT:</span>
                    <p>THE ARCHIVIST // 2126 RELAY</p>
                  </div>

                  {!stage2Done ? (
                    <button
                      type="button"
                      className="btn-chamfer kaiku-proceed-btn"
                      onClick={() => {
                        playSoftTypeClick(sfxMuted)
                        setConsultOpen(true)
                      }}
                    >
                      <span>PROCEED</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="kaiku-btn-decline mono"
                      onClick={() => {
                        playSoftTypeClick(sfxMuted)
                        setConsultOpen(true)
                      }}
                    >
                      REPLAY TERMINAL
                    </button>
                  )}

                  <div className="kaiku-stage-foot mono">■ LOG 567 G _</div>
                </div>
              </div>

              {/* STAGE 3: PENDING -> IN PROGRESS AFTER STAGE 2 -> COMPLETED AFTER CHARTER */}
              <div className={`kaiku-stage-slot ${stage2Done && !stage3Done ? 'is-featured' : ''}`}>
                <div
                  className={`kaiku-stage-tab ${stage2Done && !stage3Done ? 'kaiku-stage-tab--active' : 'kaiku-stage-tab--muted'} mono`}
                >
                  {stage3Done ? (
                    <Check size={11} strokeWidth={2.5} />
                  ) : !stage2Done ? (
                    <Clock size={11} strokeWidth={2.2} />
                  ) : null}
                  <span>
                    {stage3Done ? 'COMPLETED' : stage2Done ? 'IN PROGRESS' : 'PENDING'}
                  </span>
                </div>
                <div
                  className={`kaiku-stage-card ${stage2Done && !stage3Done ? 'kaiku-stage-card--active' : 'kaiku-stage-card--muted'}`}
                >
                  <span className="kaiku-stage-num mono">STAGE 3</span>
                  <h3>2026 RETURN ARCHIVE</h3>
                  <span
                    className={`kaiku-stage-tick ${stage2Done && !stage3Done ? 'is-accent' : ''}`}
                    aria-hidden="true"
                  />

                  <div className="kaiku-stage-field mono">
                    <span>OBJECTIVE:</span>
                    <p>DECLASSIFIED 2026 CHARTER — LOCK FIVE CLAUSES &amp; MINT RETURN RECEIPT.</p>
                  </div>
                  <div className="kaiku-stage-field mono">
                    <span>{stage3Done ? '2126 SKY SCORE:' : 'DATE:'}</span>
                    <p>
                      {stage3Done && stage3Tier
                        ? `${savedState.skyScore}/100 · ${stage3Tier.tier.toUpperCase()}`
                        : 'DECEMBER 18, 2026'}
                    </p>
                  </div>
                  <div className="kaiku-stage-field mono">
                    <span>POINT OF CONTACT:</span>
                    <p>THE CHARTER ROOM // 2026</p>
                  </div>

                  {stage2Done && !stage3Done && (
                    <button
                      type="button"
                      className="btn-chamfer kaiku-proceed-btn"
                      onClick={() => {
                        soundEngine.playClick()
                        setCharterOpen(true)
                      }}
                    >
                      <span>PROCEED</span>
                    </button>
                  )}

                  {stage3Done && (
                    <button
                      type="button"
                      className="kaiku-btn-decline mono"
                      onClick={() => {
                        soundEngine.playClick()
                        setCharterOpen(true)
                      }}
                    >
                      VIEW RECEIPT
                    </button>
                  )}

                  <div className="kaiku-stage-foot mono">■ LOG 231 B _</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {consultOpen && (
        <ArchivistConsultOverlay
          sfxMuted={sfxMuted}
          reducedMotion={reducedMotion}
          onComplete={() => {
            updateStoredState((prev) => ({ ...prev, stage2Complete: true }))
          }}
          onClose={() => setConsultOpen(false)}
        />
      )}

      {charterOpen && (
        <CharterRoom
          initialChoices={savedState.charterChoices}
          reducedMotion={reducedMotion}
          onComplete={(choices, skyScore) => {
            updateStoredState((prev) => ({
              ...prev,
              charterChoices: choices,
              skyScore,
            }))
          }}
          onReplay={() => {
            updateStoredState((prev) => ({
              ...prev,
              charterChoices: {},
              skyScore: null,
            }))
          }}
          onClose={() => setCharterOpen(false)}
        />
      )}
    </section>
  )
}
