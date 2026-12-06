import { useEffect, useRef, useState } from 'react'
import { ChevronDown, FastForward, FolderOpen, Play, RefreshCw, Square, Volume2, VolumeX, X } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import { speechEngine } from '../audio/speechEngine'
import { BOTS, TRANSMISSION_FILES, type BotId, type TransmissionFile } from '../data/transmissions'
import { FloatingFolderRail } from './FloatingFolderRail'
import { HologramHead3D, type HologramLoadState } from './HologramHead3D'
import { TextScramble } from './TextScramble'

interface MessengerStageProps {
  activeBot: BotId
  activeFile: TransmissionFile
  audioEnabled: boolean
  onToggleAudio: () => void
  onSelectBot: (botId: BotId) => void
  onSelectFile: (file: TransmissionFile) => void
  onEnsureAudio: () => void
  bootSignal?: number
}

let archiveHintShownOnce = false
let controlsHintShownOnce = false

function PointingHandIcon({ accentHex, className = '' }: { accentHex: string; className?: string }) {
  return (
    <svg
      className={className}
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color: '#ffffff', filter: `drop-shadow(0 0 10px ${accentHex})` }}
    >
      <path d="M9.5 3.5a1.5 1.5 0 0 1 3 0v7.5h1.2a1.5 1.5 0 0 1 1.5 1.5v.5h1.1a1.5 1.5 0 0 1 1.5 1.5v.7h.9a1.4 1.4 0 0 1 1.4 1.4V18a5.5 5.5 0 0 1-5.5 5.5h-2.1a5 5 0 0 1-4.1-2.15l-2.8-4.05a1.4 1.4 0 0 1 2.22-1.7L9.5 17V3.5Z" />
    </svg>
  )
}

export function MessengerStage({
  activeBot,
  activeFile,
  audioEnabled,
  onToggleAudio,
  onSelectBot,
  onSelectFile,
  onEnsureAudio,
  bootSignal = 0,
}: MessengerStageProps) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const speakingEnergyRef = useRef(0)
  const glowRef = useRef<HTMLDivElement>(null)
  const [captionText, setCaptionText] = useState(() =>
    bootSignal > 0 ? BOTS[activeBot].introSpeech : activeFile.speechScript,
  )
  const [captionKey, setCaptionKey] = useState(0)
  const [railOpen, setRailOpen] = useState(false)
  const [switchSignal, setSwitchSignal] = useState(0)
  const projectionSignal = bootSignal > 0 || switchSignal > 0 ? bootSignal * 10000 + switchSignal + 1 : 0
  const [hudReady, setHudReady] = useState(projectionSignal === 0)
  const [holoLoad, setHoloLoad] = useState<HologramLoadState>({ active: false, pct: null, phase: 'ready' })
  const [showArchiveHint, setShowArchiveHint] = useState(false)
  const [showControlsHint, setShowControlsHint] = useState(false)
  const waveCanvasRef = useRef<HTMLCanvasElement>(null)
  const skipNextFileSyncRef = useRef(projectionSignal > 0)
  const wasIntroSpeakingRef = useRef(false)
  const wasFileSpeakingRef = useRef(false)
  const isFileSpeechRef = useRef(false)
  const latestCtxRef = useRef({ activeBot, activeFile })
  latestCtxRef.current = { activeBot, activeFile }

  const bot = BOTS[activeBot]
  const isIntroMode = captionText === bot.introSpeech
  const isIntroRef = useRef(isIntroMode)
  isIntroRef.current = isIntroMode
  const botFiles = TRANSMISSION_FILES.filter((f) => f.botId === activeBot)
  const currentIdx = Math.max(
    0,
    botFiles.findIndex((f) => f.id === activeFile.id),
  )

  useEffect(() => {
    if (activeFile.botId !== activeBot) {
      const firstForBot = TRANSMISSION_FILES.find((f) => f.botId === activeBot)
      if (firstForBot) onSelectFile(firstForBot)
    }
  }, [activeBot, activeFile.botId, onSelectFile])

  useEffect(() => {
    const unsub = speechEngine.subscribe((energy, speaking) => {
      speakingEnergyRef.current = energy
      if (glowRef.current) {
        glowRef.current.style.transform = `scale(${(1 + energy * 0.12).toFixed(3)})`
      }
      setIsSpeaking((prev) => (prev === speaking ? prev : speaking))

      if (speaking && isIntroRef.current && !archiveHintShownOnce) {
        wasIntroSpeakingRef.current = true
      } else if (!speaking && wasIntroSpeakingRef.current) {
        wasIntroSpeakingRef.current = false
        if (!archiveHintShownOnce && isIntroRef.current) {
          archiveHintShownOnce = true
          setShowArchiveHint(true)
        }
      }

      if (speaking && isFileSpeechRef.current && !controlsHintShownOnce) {
        wasFileSpeakingRef.current = true
      } else if (!speaking && wasFileSpeakingRef.current) {
        wasFileSpeakingRef.current = false
        isFileSpeechRef.current = false
        if (!controlsHintShownOnce) {
          controlsHintShownOnce = true
          setShowControlsHint(true)
        }
      }
    })
    return () => {
      unsub()
      speechEngine.stop()
    }
  }, [])

  useEffect(() => {
    setHudReady(projectionSignal === 0)
  }, [projectionSignal])

  const hudRevealedForBootRef = useRef(0)
  const handleModelMaterialized = () => {
    if (projectionSignal === 0 || hudRevealedForBootRef.current === projectionSignal) return
    hudRevealedForBootRef.current = projectionSignal
    const ctx = latestCtxRef.current
    const intro = BOTS[ctx.activeBot].introSpeech
    setHudReady(true)
    setCaptionText(intro)
    setCaptionKey((k) => k + 1)
    speechEngine.speak(ctx.activeBot, intro, `${ctx.activeBot}-intro`)
  }

  useEffect(() => {
    if (skipNextFileSyncRef.current) {
      skipNextFileSyncRef.current = false
      return
    }
    setCaptionText(activeFile.speechScript)
    setCaptionKey((k) => k + 1)
  }, [activeFile])

  // Dense multi-filament organic white audio waveform (spiky spatial contour)
  useEffect(() => {
    const canvas = waveCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    const draw = (now: number) => {
      const w = canvas.width
      const h = canvas.height
      const t = now * 0.0042
      ctx.clearRect(0, 0, w, h)

      const ampScale = isSpeaking ? 0.52 + speakingEnergyRef.current * 0.95 : audioEnabled ? 0.34 : 0.1
      const strands = 7

      for (let l = 0; l < strands; l++) {
        ctx.beginPath()
        const alpha = l === 0 ? 0.88 : Math.max(0.14, 0.58 - l * 0.07)
        ctx.strokeStyle = `rgba(245, 245, 248, ${alpha})`
        ctx.lineWidth = l === 0 ? 1.15 : 0.75

        for (let x = 0; x <= w; x += 2) {
          const norm = x / w
          const envelope = Math.sin(norm * Math.PI) ** 2.1
          const harmonics =
            Math.sin(norm * 24 + t * (1.1 + l * 0.22) + l) *
            Math.cos(norm * 13 - t * 0.85 + l * 0.4) *
            Math.sin(norm * 47 + t * 2.1 - l * 0.7)
          const jitter = Math.sin(norm * 89 - t * 3.4 + l * 1.9) * 0.32
          const y = h / 2 + (harmonics + jitter) * envelope * (h * 0.46) * ampScale
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [isSpeaking, audioEnabled])

  const dismissArchiveHint = () => {
    archiveHintShownOnce = true
    wasIntroSpeakingRef.current = false
    setShowArchiveHint(false)
  }

  const dismissControlsHint = () => {
    controlsHintShownOnce = true
    wasFileSpeakingRef.current = false
    setShowControlsHint(false)
  }

  const openTransmission = (file: TransmissionFile) => {
    dismissArchiveHint()
    dismissControlsHint()
    onEnsureAudio()
    soundEngine.playClick()
    isFileSpeechRef.current = true
    onSelectFile(file)
    setCaptionText(file.speechScript)
    setCaptionKey((k) => k + 1)
    speechEngine.speak(activeBot, file.speechScript, file.id)
    setRailOpen(false)
  }

  const handlePlayCurrent = () => {
    dismissArchiveHint()
    dismissControlsHint()
    onEnsureAudio()
    soundEngine.playClick()
    isFileSpeechRef.current = true
    setCaptionText(activeFile.speechScript)
    setCaptionKey((k) => k + 1)
    speechEngine.speak(activeBot, activeFile.speechScript, activeFile.id)
  }

  const handleNextTransmission = () => {
    dismissArchiveHint()
    dismissControlsHint()
    const nextFile =
      captionText === bot.introSpeech
        ? botFiles[0]
        : botFiles[(currentIdx + 1) % botFiles.length]
    openTransmission(nextFile)
  }

  const handleSwitchBot = () => {
    dismissArchiveHint()
    dismissControlsHint()
    isFileSpeechRef.current = false
    speechEngine.stop()
    const nextBot: BotId = activeBot === 'vector' ? 'lyra' : 'vector'
    onEnsureAudio()
    soundEngine.playClick()
    skipNextFileSyncRef.current = true
    setHudReady(false)
    setSwitchSignal((n) => n + 1)
    onSelectBot(nextBot)
    const firstFile = TRANSMISSION_FILES.find((f) => f.botId === nextBot) ?? TRANSMISSION_FILES[0]
    onSelectFile(firstFile)
    setCaptionText(BOTS[nextBot].introSpeech)
  }

  const handleAskFollowUp = (idx: number) => {
    dismissArchiveHint()
    dismissControlsHint()
    isFileSpeechRef.current = false
    const qa = activeFile.followUps[idx]
    if (!qa) return
    onEnsureAudio()
    soundEngine.playClick()
    setCaptionText(qa.answerSpeech)
    setCaptionKey((k) => k + 1)
    speechEngine.speak(activeBot, qa.answerSpeech, `${activeFile.id}-q${idx + 1}`)
  }

  return (
    <section id="messages" className={`holo-stage ${!hudReady ? 'holo-stage--projecting' : ''}`}>
      {/* Top-Left: Luminous Lavender/White Switch Bot Orb */}
      <button
        type="button"
        className="switch-orb-btn"
        onClick={handleSwitchBot}
        onMouseEnter={() => soundEngine.playHover()}
        data-tooltip={`Switch to ${activeBot === 'vector' ? 'LYRA-2126' : 'VECTOR-2126'}`}
      >
        <span
          className="switch-orb-btn__circle"
          style={{
            boxShadow: `0 0 34px ${activeBot === 'vector' ? 'rgba(167, 139, 250, 0.85)' : 'rgba(255, 159, 67, 0.85)'}, 0 0 12px rgba(255, 255, 255, 0.75)`,
          }}
        >
          <RefreshCw size={15} />
        </span>
        <span className="mono switch-orb-btn__label">
          SWITCH MESSENGER
        </span>
      </button>

      {/* Top-Center: Minimal Coordinate + Fine Tick Ruler + Clean Drawer Trigger */}
      <div className="holo-top-ruler">
        <div className="mono holo-ruler-readout">
          {isIntroMode
            ? `2126 // ${bot.callsign} RELAY STANDBY`
            : `2126.${activeFile.yearMilestone} · ${activeFile.code}`}
        </div>
        <div className="tick-ruler" aria-hidden="true">
          {Array.from({ length: 37 }).map((_, i) => (
            <span key={i} className={i % 6 === 0 ? 'tick-tall' : ''} />
          ))}
        </div>
        <div className="holo-ruler-btn-wrap">
          <button
            type="button"
            className={`holo-ruler-cursor-btn mono ${railOpen ? 'holo-ruler-cursor-btn--open' : ''} ${showArchiveHint && !railOpen ? 'holo-ruler-cursor-btn--hint' : ''}`}
            style={{ borderColor: railOpen || showArchiveHint ? bot.accentHex : undefined }}
            onClick={() => {
              soundEngine.playClick()
              dismissArchiveHint()
              setRailOpen((prev) => !prev)
            }}
            onMouseEnter={() => soundEngine.playHover()}
            data-tooltip={`Browse ${bot.callsign} files (${botFiles.length})`}
            aria-expanded={railOpen}
          >
            <span className="holo-ruler-dot" style={{ background: bot.accentHex }} aria-hidden="true" />
            <FolderOpen size={14} />
            <span>{railOpen ? 'HIDE ARCHIVE RAIL' : `${bot.callsign} ARCHIVE (${currentIdx + 1}/${botFiles.length})`}</span>
            <ChevronDown size={14} className={`holo-ruler-chevron ${railOpen ? 'is-rotated' : ''}`} />
          </button>

          {showArchiveHint && !railOpen && (
            <div className="holo-archive-hand-hint" aria-hidden="true">
              <div className="holo-archive-hand-hint__pointer">
                <span
                  className="holo-archive-hand-hint__ripple"
                  style={{ borderColor: bot.accentHex }}
                />
                <PointingHandIcon
                  accentHex={bot.accentHex}
                  className="holo-archive-hand-hint__svg"
                />
              </div>
              <span
                className="holo-archive-hand-hint__label mono"
                style={{ borderColor: `${bot.accentHex}88`, color: bot.accentHex }}
              >
                OPEN FILE HERE
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Animated Hologram Archive Rail Drawer */}
      <div
        className={`holo-rail-drawer ${railOpen ? 'holo-rail-drawer--open' : ''}`}
        role="region"
        aria-label={`${bot.callsign} Classified Archives`}
        aria-hidden={!railOpen}
      >
        <div className="holo-rail-drawer__head">
          <span className="mono">{bot.callsign} PRIVATE DOSSIERS // {bot.domains.join(' · ').toUpperCase()}</span>
          <button
            type="button"
            className="holo-rail-close mono"
            onClick={() => {
              soundEngine.playClick()
              setRailOpen(false)
            }}
          >
            <X size={13} />
            <span>CLOSE</span>
          </button>
        </div>
        <FloatingFolderRail
          activeBot={activeBot}
          activeFile={activeFile}
          railOpen={railOpen}
          onOpenFile={openTransmission}
        />
      </div>

      {/* Wide Delicate Circular Targeting Reticle Framing the Center 3D Bust */}
      <svg className="holo-reticle-bg" viewBox="0 0 800 800" aria-hidden="true">
        <circle
          cx="400"
          cy="400"
          r="356"
          fill="none"
          stroke="rgba(242,240,234,0.20)"
          strokeWidth="1.1"
          strokeDasharray="2 7"
        />
        <circle
          cx="400"
          cy="400"
          r="332"
          fill="none"
          stroke="rgba(242,240,234,0.10)"
          strokeWidth="1"
        />
        <path
          d="M 86 232 A 348 348 0 0 0 86 568"
          fill="none"
          stroke="rgba(242,240,234,0.32)"
          strokeWidth="1.35"
        />
        <path
          d="M 714 232 A 348 348 0 0 1 714 568"
          fill="none"
          stroke="rgba(242,240,234,0.32)"
          strokeWidth="1.35"
        />
        <line x1="0" y1="400" x2="64" y2="400" stroke="rgba(242,240,234,0.22)" />
        <line x1="736" y1="400" x2="800" y2="400" stroke="rgba(242,240,234,0.22)" />
      </svg>

      {/* Center Spatial Frame: Bare Left Waveform | Hero 3D Bust | Clean Right Editorial Copy */}
      <div className="holo-spatial-grid">
        {/* Left: Minimal MUTE + Organic Jagged White Waveform */}
        <div className="holo-left-wave">
          <button
            type="button"
            className="bare-mute-btn mono"
            onClick={onToggleAudio}
            onMouseEnter={() => soundEngine.playHover()}
          >
            {audioEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
            <span>{audioEnabled ? 'MUTE' : 'UNMUTE'}</span>
          </button>
          <canvas ref={waveCanvasRef} width={175} height={74} className="organic-wave-canvas" />
        </div>

        {/* Center: Hero 3D Bust with Soft Lavender-White Halo */}
        <div className="holo-center-bust">
          <div
            ref={glowRef}
            className="holo-radial-glow"
            style={{
              background:
                activeBot === 'vector'
                  ? 'radial-gradient(circle at 50% 42%, rgba(157, 125, 255, 0.28) 0%, rgba(157, 125, 255, 0.10) 36%, transparent 66%)'
                  : 'radial-gradient(circle at 50% 42%, rgba(255, 159, 67, 0.24) 0%, rgba(192, 132, 252, 0.08) 36%, transparent 66%)',
            }}
            aria-hidden="true"
          />
          <HologramHead3D
            botId={activeBot}
            speakingEnergy={0}
            speakingEnergyRef={speakingEnergyRef}
            isSpeaking={isSpeaking}
            textActive={false}
            bootSignal={projectionSignal}
            onMaterialized={handleModelMaterialized}
            onLoadStateChange={setHoloLoad}
          />
        </div>

        {(!hudReady || holoLoad.active) && (
          <div className="holo-boot-whisper mono" aria-live="polite">
            <div className="holo-boot-whisper__row">
              <span
                className="holo-boot-whisper__dot"
                style={{ backgroundColor: bot.accentHex, boxShadow: `0 0 10px ${bot.accentHex}` }}
              />
              <span>
                {holoLoad.active
                  ? holoLoad.phase === 'parsing'
                    ? `CALIBRATING MESH // ${bot.callsign}`
                    : holoLoad.pct !== null
                      ? `DOWNLOADING HOLOGRAM // ${bot.callsign} · ${holoLoad.pct}%`
                      : `DOWNLOADING HOLOGRAM // ${bot.callsign}`
                  : `ESTABLISHING HOLOGRAPHIC RELAY // ${bot.callsign}`}
              </span>
            </div>
            {holoLoad.active && (
              <div className="holo-boot-whisper__bar" aria-hidden="true">
                <div
                  className={`holo-boot-whisper__fill ${holoLoad.pct === null ? 'is-indeterminate' : ''}`}
                  style={{
                    backgroundColor: bot.accentHex,
                    width: holoLoad.pct !== null ? `${holoLoad.pct}%` : '45%',
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* Right: Crisp Editorial Typography + Fixed Structured Control & Q&A Box */}
        <div className="holo-right-copy">
          <blockquote className="holo-editorial-quote">
            <TextScramble
              text={captionText}
              triggerKey={captionKey}
              durationMs={1950}
              mode="binary"
              accentHex={bot.accentHex}
              binaryPacketCode={
                captionText === bot.introSpeech
                  ? `${bot.callsign} // RELAY READY`
                  : `${activeFile.code} · ${activeFile.yearMilestone}`
              }
            />
          </blockquote>

          <div className={`holo-control-box ${showControlsHint ? 'holo-control-box--hint' : ''}`}>
            <div className="holo-control-box__top">
              <button
                type="button"
                className="holo-control-cell holo-control-cell--left"
                onClick={
                  isSpeaking
                    ? () => {
                        soundEngine.playClick()
                        speechEngine.stop()
                      }
                    : handlePlayCurrent
                }
                onMouseEnter={() => soundEngine.playHover()}
                data-tooltip={
                  isSpeaking
                    ? 'Stop speech'
                    : isIntroMode
                      ? `Start ${botFiles[0].code}`
                      : 'Listen to 2126 voice'
                }
              >
                <span className="holo-orb-cue__ring">
                  {isSpeaking ? <Square size={12} /> : <Play size={13} />}
                </span>
                <span className="mono holo-control-cell__label">
                  {isSpeaking ? 'STOP AUDIO' : isIntroMode ? 'START FILE 01' : 'LISTEN'}
                </span>
                {showControlsHint && !isIntroMode && (
                  <span className="holo-ctrl-hint holo-ctrl-hint--listen" aria-hidden="true">
                    <PointingHandIcon accentHex={bot.accentHex} className="holo-ctrl-hint__hand" />
                  </span>
                )}
              </button>

              {isIntroMode ? (
                <button
                  type="button"
                  className="holo-control-cell holo-control-cell--right"
                  onClick={() => {
                    soundEngine.playClick()
                    dismissArchiveHint()
                    setRailOpen((prev) => !prev)
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  data-tooltip={`Browse ${bot.callsign} files (${botFiles.length})`}
                >
                  <span className="holo-orb-cue__ring holo-orb-cue__ring--next">
                    <FolderOpen size={13} />
                  </span>
                  <span className="mono holo-control-cell__label">
                    {railOpen ? 'CLOSE ARCHIVE' : 'OPEN ARCHIVES'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="holo-control-cell holo-control-cell--right"
                  onClick={handleNextTransmission}
                  onMouseEnter={() => soundEngine.playHover()}
                  data-tooltip="Next 2126 dossier"
                >
                  <span className="holo-orb-cue__ring holo-orb-cue__ring--next">
                    <FastForward size={13} />
                  </span>
                  <span className="mono holo-control-cell__label">NEXT FILE</span>
                  {showControlsHint && (
                    <span className="holo-ctrl-hint holo-ctrl-hint--next" aria-hidden="true">
                      <PointingHandIcon accentHex={bot.accentHex} className="holo-ctrl-hint__hand" />
                    </span>
                  )}
                </button>
              )}
            </div>

            {!isIntroMode && (
              <div className="holo-control-box__questions">
                {activeFile.followUps.map((qa, idx) => (
                  <button
                    key={qa.question}
                    type="button"
                    className="holo-control-qa mono"
                    onClick={() => handleAskFollowUp(idx)}
                    onMouseEnter={() => soundEngine.playHover()}
                  >
                    <span className="holo-control-qa__arrow" aria-hidden="true">↳</span>
                    <span>{qa.question}</span>
                    {showControlsHint && (
                      <span
                        className="holo-ctrl-hint holo-ctrl-hint--qa"
                        style={{ animationDelay: `${0.16 + idx * 0.14}s` }}
                        aria-hidden="true"
                      >
                        <PointingHandIcon accentHex={bot.accentHex} className="holo-ctrl-hint__hand" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
