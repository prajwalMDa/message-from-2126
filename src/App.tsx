import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Folder, Maximize2, X } from 'lucide-react'
import { soundEngine } from './audio/soundEngine'
import { speechEngine } from './audio/speechEngine'
import { storySoundscape } from './audio/storySoundscape'
import { BotPortraitPreview } from './components/BotPortraitPreview'
import { CardVoiceSignal } from './components/CardVoiceSignal'
import { CustomCursor } from './components/CustomCursor'
import { DecodeStage } from './components/DecodeStage'
import { Footer } from './components/Footer'
import { Header, type PageSection } from './components/Header'
import { preloadHologramModel } from './components/HologramHead3D'
import { DiscoveriesLongPage } from './components/DiscoveriesLongPage'
import { MessengerStage } from './components/MessengerStage'
import { PortalCapsule3D } from './components/PortalCapsule3D'
import { Preloader } from './components/Preloader'
import { ReticleRings } from './components/ReticleRings'
import { StoryStage } from './components/StoryStage'
import { TextScramble } from './components/TextScramble'
import { BOTS, TRANSMISSION_FILES, type BotId, type TransmissionFile } from './data/transmissions'

export function App() {
  const [entered, setEntered] = useState(false)
  const [activeSection, setActiveSection] = useState<PageSection>('portal')
  const [transitioning, setTransitioning] = useState(false)
  const [capsuleOpened, setCapsuleOpened] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(false)
  const [isTouch, setIsTouch] = useState(false)

  const [activeBot, setActiveBot] = useState<BotId>('vector')
  const [activeFile, setActiveFile] = useState<TransmissionFile>(TRANSMISSION_FILES[0])
  const [bootSignal, setBootSignal] = useState(0)
  const [storyInitialScene, setStoryInitialScene] = useState(0)
  const [hoveredBot, setHoveredBot] = useState<BotId | null>(null)
  const [divingBot, setDivingBot] = useState<BotId | null>(null)
  const [startShaking, setStartShaking] = useState(false)
  const [showMobileFsPrompt, setShowMobileFsPrompt] = useState(false)
  const cardsOverlayRef = useRef<HTMLDivElement>(null)
  const lastHoverSfxRef = useRef(0)

  const triggerStartShake = useCallback(() => {
    setStartShaking(false)
    requestAnimationFrame(() => setStartShaking(true))
  }, [])

  const triggerCardHover = (botId: BotId) => {
    if (divingBot) return
    const switchingBot = hoveredBot !== botId
    setHoveredBot(botId)
    const now = performance.now()
    if (switchingBot && !soundEngine.isMuted()) {
      speechEngine.speak(botId, BOTS[botId].hoverSpeech, `${botId}-hover`)
    }
    if (now - lastHoverSfxRef.current < 220) return
    lastHoverSfxRef.current = now
    soundEngine.playHover()
  }

  const handleCardPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isTouch || e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    const hx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1
    const hy = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1
    e.currentTarget.style.setProperty('--hx', hx.toFixed(3))
    e.currentTarget.style.setProperty('--hy', hy.toFixed(3))
  }

  const handleCardPointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.setProperty('--hx', '0')
    e.currentTarget.style.setProperty('--hy', '0')
    setHoveredBot(null)
    if (activeSection === 'portal') {
      speechEngine.stop()
    }
  }

  useEffect(() => {
    const compact = window.innerWidth <= 768 || window.matchMedia('(hover: none) and (pointer: coarse)').matches
    setIsTouch(window.matchMedia('(hover: none), (pointer: coarse)').matches)
    if (compact && !document.fullscreenElement) {
      setShowMobileFsPrompt(true)
    }
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    return () => soundEngine.dispose()
  }, [])

  // Always snap scroll cleanly to top (y=0) whenever switching pages, bypassing CSS smooth scroll
  useLayoutEffect(() => {
    const html = document.documentElement
    const prevBehavior = html.style.scrollBehavior
    html.style.scrollBehavior = 'auto'
    window.scrollTo(0, 0)
    html.scrollTop = 0
    document.body.scrollTop = 0

    const raf = requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      html.scrollTop = 0
      document.body.scrollTop = 0
      html.style.scrollBehavior = prevBehavior
    })

    return () => {
      cancelAnimationFrame(raf)
      html.style.scrollBehavior = prevBehavior
    }
  }, [activeSection])

  // Track cursor in sync with PortalCapsule3D rotation so emerged cards stay projected on the capsule axis
  useEffect(() => {
    if (!capsuleOpened || activeSection !== 'portal' || isTouch) return
    const pointer = { x: 0, y: 0 }
    const smooth = { x: 0, y: 0 }
    let raf = 0
    let last = performance.now()
    let settled = true

    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
      pointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1
      settled = false
    }
    const onLeave = () => {
      pointer.x = 0
      pointer.y = 0
      settled = false
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!settled) {
        const factor = 1 - Math.exp(-4.5 * dt)
        smooth.x += (pointer.x - smooth.x) * factor
        smooth.y += (pointer.y - smooth.y) * factor
        if (Math.abs(pointer.x - smooth.x) < 0.0008 && Math.abs(pointer.y - smooth.y) < 0.0008) {
          smooth.x = pointer.x
          smooth.y = pointer.y
          settled = true
        }
        const el = cardsOverlayRef.current
        if (el) {
          el.style.transform = `perspective(1200px) translate3d(${(smooth.x * 12).toFixed(2)}px, ${(-smooth.y * 6).toFixed(2)}px, 0) rotateY(${(smooth.x * 5.0).toFixed(2)}deg) rotateX(${(smooth.y * 2.4).toFixed(2)}deg)`
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [capsuleOpened, activeSection, isTouch])

  const ensureAudioOn = useCallback(() => {
    if (!audioEnabled || soundEngine.isMuted()) {
      soundEngine.startBgm()
      setAudioEnabled(true)
    }
  }, [audioEnabled])

  const handleToggleAudio = () => {
    if (activeSection === 'origin') {
      ensureAudioOn()
      soundEngine.playClick()
      return
    }
    const nowActive = soundEngine.toggle()
    setAudioEnabled(nowActive)
  }

  const navigateTo = useCallback(
    (section: PageSection, storySceneIdx = 0) => {
      if (!capsuleOpened && section !== 'portal') {
        triggerStartShake()
        return
      }
      if (section === 'origin') {
        setStoryInitialScene(storySceneIdx)
        ensureAudioOn()
        soundEngine.restartBgm()
        storySoundscape.preload(storySceneIdx + 1)
      }
      if (section !== 'messages') {
        speechEngine.stop()
      }
      if (section === activeSection) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      setTransitioning(true)
      window.setTimeout(() => {
        setActiveSection(section)
        window.scrollTo({ top: 0, behavior: 'auto' })
        window.setTimeout(() => setTransitioning(false), 180)
      }, 170)
    },
    [activeSection, capsuleOpened, ensureAudioOn, triggerStartShake],
  )

  const handleEnterSystem = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname)
    }
    setShowMobileFsPrompt(false)
    setEntered(true)
    setAudioEnabled(!soundEngine.isMuted())
  }

  const handleEnableMobileFullscreen = async () => {
    soundEngine.playClick()
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // Ignore fullscreen denial on unsupported mobile browsers (e.g. iOS Safari)
    } finally {
      setShowMobileFsPrompt(false)
    }
  }

  useEffect(() => {
    const syncFs = () => {
      if (document.fullscreenElement) setShowMobileFsPrompt(false)
    }
    document.addEventListener('fullscreenchange', syncFs)
    return () => document.removeEventListener('fullscreenchange', syncFs)
  }, [])

  // Lock body scroll during Preloader
  useEffect(() => {
    document.body.style.overflow = entered ? '' : 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [entered])

  const handleOpenPortal = useCallback(() => {
    if (!entered) return
    ensureAudioOn()
    soundEngine.playPortalOpen()
    speechEngine.preloadClips(['vector-hover', 'lyra-hover', 'vector-intro', 'lyra-intro'])
    storySoundscape.preload(1)
    setCapsuleOpened(true)
  }, [entered, ensureAudioOn])

  const handleChooseMessengerFromCapsule = (botId: BotId) => {
    if (divingBot) return
    ensureAudioOn()
    speechEngine.stop()
    speechEngine.preloadClips([`${botId}-intro`])
    preloadHologramModel(botId)
    soundEngine.playClick()
    soundEngine.playTemporalConnect()
    setActiveBot(botId)
    const firstFile = TRANSMISSION_FILES.find((f) => f.botId === botId) ?? TRANSMISSION_FILES[0]
    setActiveFile(firstFile)
    setDivingBot(botId)
    window.setTimeout(() => {
      setBootSignal((n) => n + 1)
      setActiveSection('messages')
      window.scrollTo({ top: 0, behavior: 'auto' })
      setDivingBot(null)
    }, 440)
  }

  // [SPACE] triggers capsule open only when on the Portal view before opening
  useEffect(() => {
    if (!entered || activeSection !== 'portal' || capsuleOpened || showMobileFsPrompt) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const activeTag = document.activeElement?.tagName
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'BUTTON' || activeTag === 'A') return
        e.preventDefault()
        handleOpenPortal()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [entered, activeSection, capsuleOpened, handleOpenPortal])

  const isLightHeader = activeSection === 'portal'
  const navLocked = activeSection === 'portal' && !capsuleOpened

  return (
    <>
      <CustomCursor />
      {!entered && <Preloader onEnter={handleEnterSystem} />}

      {!entered && showMobileFsPrompt && (
        <div
          className="mobile-fs-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-fs-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mobile-fs-modal">
            <div className="mobile-fs-head">
              <span className="mobile-fs-kicker mono">DISPLAY CALIBRATION // MOBILE</span>
              <button
                type="button"
                className="mobile-fs-close"
                aria-label="Close recommendation"
                onClick={() => {
                  soundEngine.playClick()
                  setShowMobileFsPrompt(false)
                }}
              >
                <X size={18} />
              </button>
            </div>
            <h2 id="mobile-fs-title" className="mobile-fs-title">
              FULLSCREEN RECOMMENDED
            </h2>
            <p className="mobile-fs-copy">
              For smoother framing, clearer buttons, and unobstructed 3D holograms, fullscreen mode is recommended. You can toggle it anytime from <strong>MENU → FULLSCREEN</strong>.
            </p>
            <div className="mobile-fs-actions">
              <button
                type="button"
                className="btn-chamfer"
                onClick={() => void handleEnableMobileFullscreen()}
              >
                <Maximize2 size={15} strokeWidth={2.2} />
                <span>ENTER FULLSCREEN</span>
              </button>
              <button
                type="button"
                className="mobile-fs-dismiss mono"
                onClick={() => {
                  soundEngine.playClick()
                  setShowMobileFsPrompt(false)
                }}
              >
                CONTINUE IN BROWSER
              </button>
            </div>
          </div>
        </div>
      )}

      {divingBot && <div className="portal-dive-veil" aria-hidden="true" />}

      {transitioning && (
        <div className="stage-glitch-transition" aria-hidden="true">
          <span className="mono">SWITCHING CARRIER CHANNEL...</span>
        </div>
      )}

      <Header
        activeSection={activeSection}
        onNavigate={navigateTo}
        audioEnabled={audioEnabled}
        audioLocked={activeSection === 'origin'}
        onToggleAudio={handleToggleAudio}
        lightTheme={isLightHeader}
        locked={navLocked}
        onLockedAttempt={triggerStartShake}
      />

      <main className="single-stage-main">
        {/* VIEW 1: PORTAL CAPSULE + FROSTED MESSENGER CARDS (kept mounted to preserve 3D state cleanly) */}
        <section
          id="portal"
          className={`capsule-stage ${entered ? 'capsule-stage--entered' : ''} ${capsuleOpened ? 'capsule-stage--opened' : ''} ${divingBot ? `capsule-stage--diving capsule-stage--diving-${divingBot}` : ''} ${activeSection !== 'portal' ? 'stage-hidden' : ''}`}
          aria-hidden={activeSection !== 'portal'}
        >
            <div
              className={`capsule-stage__bg-type ${capsuleOpened ? 'capsule-stage__bg-type--top' : ''}`}
              aria-hidden="true"
            >
              <span className="display capsule-bg-word">
                {capsuleOpened ? 'CHOOSE YOUR 2126 MESSENGER' : 'MESSAGE 2126'}
              </span>
              {!capsuleOpened && (
                <span className="mono capsule-bg-sub">
                  <TextScramble
                    text="CROSS-CENTURY COMMUNICATION PORTAL // 2026 ↔ 2126"
                    triggerKey={entered ? 'active' : 'wait'}
                    durationMs={1000}
                  />
                </span>
              )}
            </div>

            {capsuleOpened && (
              <div className="capsule-cards-overlay" ref={cardsOverlayRef}>
                <button
                  type="button"
                  className="capsule-card-slot capsule-card-slot--left"
                  onClick={() => handleChooseMessengerFromCapsule('vector')}
                  onPointerEnter={() => triggerCardHover('vector')}
                  onPointerMove={handleCardPointerMove}
                  onPointerLeave={handleCardPointerLeave}
                  data-tooltip="PERSONAL SESSION"
                >
                  {[3, 2, 1].map((layer) => (
                    <div
                      key={layer}
                      className={`glass-folder-echo glass-folder-echo--left glass-folder-echo--${layer}`}
                      aria-hidden="true"
                    >
                      <div className="glass-folder-card__tab">
                        <Folder size={11} strokeWidth={1.8} />
                        <span>VECTOR-2126</span>
                      </div>
                    </div>
                  ))}
                  <div className={`glass-folder-card glass-folder-card--cyan glass-folder-card--left ${hoveredBot === 'vector' ? 'is-broadcasting' : ''}`}>
                    <div className="glass-folder-card__tab">
                      <Folder size={11} strokeWidth={1.8} />
                      <span>VECTOR-2126</span>
                    </div>
                    <div className="glass-folder-card__viewport">
                      <BotPortraitPreview botId="vector" active={activeSection === 'portal' && capsuleOpened} />
                      <CardVoiceSignal botId="vector" active={hoveredBot === 'vector'} />
                      <div className="glass-folder-card__hud">
                        <span className="mono glass-folder-card__log">
                          ■{' '}
                          <TextScramble
                            text="LOG 01-10 · CYAN"
                            triggerKey={hoveredBot === 'vector' ? 'hover-v' : capsuleOpened ? 'open-v' : 'closed-v'}
                            durationMs={hoveredBot === 'vector' ? 520 : 850}
                          />
                        </span>
                        <span className="mono glass-folder-card__specs">
                          2049 QUANTUM ARCHITECT,
                          <br />
                          DIRECT &amp; PRECISE ANALYST.
                          <br />
                          TECH · SPACE · SCIENCE
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="capsule-card-slot capsule-card-slot--right"
                  onClick={() => handleChooseMessengerFromCapsule('lyra')}
                  onPointerEnter={() => triggerCardHover('lyra')}
                  onPointerMove={handleCardPointerMove}
                  onPointerLeave={handleCardPointerLeave}
                  data-tooltip="PERSONAL SESSION"
                >
                  {[3, 2, 1].map((layer) => (
                    <div
                      key={layer}
                      className={`glass-folder-echo glass-folder-echo--right glass-folder-echo--${layer}`}
                      aria-hidden="true"
                    >
                      <div className="glass-folder-card__tab">
                        <Folder size={11} strokeWidth={1.8} />
                        <span>LYRA-2126</span>
                      </div>
                    </div>
                  ))}
                  <div className={`glass-folder-card glass-folder-card--amber glass-folder-card--right ${hoveredBot === 'lyra' ? 'is-broadcasting' : ''}`}>
                    <div className="glass-folder-card__tab">
                      <Folder size={11} strokeWidth={1.8} />
                      <span>LYRA-2126</span>
                    </div>
                    <div className="glass-folder-card__viewport">
                      <BotPortraitPreview botId="lyra" active={activeSection === 'portal' && capsuleOpened} />
                      <CardVoiceSignal botId="lyra" active={hoveredBot === 'lyra'} />
                      <div className="glass-folder-card__hud">
                        <span className="mono glass-folder-card__log">
                          ■{' '}
                          <TextScramble
                            text="LOG 11-20 · AMBER"
                            triggerKey={hoveredBot === 'lyra' ? 'hover-l' : capsuleOpened ? 'open-l' : 'closed-l'}
                            durationMs={hoveredBot === 'lyra' ? 520 : 950}
                          />
                        </span>
                        <span className="mono glass-folder-card__specs">
                          2068 BIOSPHERE ARCHIVIST,
                          <br />
                          CALM &amp; WARM CHRONICLER.
                          <br />
                          ENV · HEALTH · SOCIETY
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            )}

            <div className="capsule-stage__center">
              <ReticleRings opened={capsuleOpened} lightTheme={true} />
              <PortalCapsule3D
                entered={entered}
                opened={capsuleOpened}
                active={activeSection === 'portal'}
                onActivate={handleOpenPortal}
              />
            </div>

            {!capsuleOpened && (
              <div className="capsule-stage__cta-wrap">
                <button
                  type="button"
                  className={`space-trigger-outline ${startShaking ? 'is-shaking' : ''}`}
                  onClick={handleOpenPortal}
                  onMouseEnter={() => soundEngine.playHover()}
                  onAnimationEnd={() => setStartShaking(false)}
                  data-tooltip="Open 2126 Portal Capsule"
                >
                  <span>{isTouch ? 'TAP' : 'PRESS'}</span>
                  {!isTouch && <span className="space-trigger__keycap-light">SPACE</span>}
                  <span>TO START</span>
                </button>
              </div>
            )}

            <div className="capsule-stage__bottom-bar">
              <div className="telemetry-strip">
                <div className="barcode-box" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div className="mono telemetry-meta">
                  <strong>TEAM PARADOX // PRAJWAL M D &amp; PRATHIK M</strong>
                  <span>2026 ↔ 2126 CROSS-CENTURY PORTAL</span>
                </div>
              </div>
            </div>
          </section>

        {/* VIEW 2: FULL-VIEWPORT 2126 FILES + HOLOGRAPHIC HEAD STAGE */}
        {activeSection === 'messages' && (
          <MessengerStage
            activeBot={activeBot}
            activeFile={activeFile}
            audioEnabled={audioEnabled}
            onToggleAudio={handleToggleAudio}
            onSelectBot={setActiveBot}
            onSelectFile={setActiveFile}
            onEnsureAudio={ensureAudioOn}
            bootSignal={bootSignal}
          />
        )}

        {/* VIEW 3: FUTURE DISCOVERIES (LONG EDITORIAL ANIMATED 2D SHOWCASE) */}
        {activeSection === 'discoveries' && (
          <DiscoveriesLongPage
            onAskMessenger={(botId) => {
              ensureAudioOn()
              setActiveBot(botId)
              const firstFile = TRANSMISSION_FILES.find((f) => f.botId === botId) ?? TRANSMISSION_FILES[0]
              setActiveFile(firstFile)
              setBootSignal((n) => n + 1)
              navigateTo('messages')
            }}
          />
        )}

        {/* VIEW 4: THE STORY BEHIND THE TRANSMISSION */}
        {activeSection === 'origin' && (
          <StoryStage
            key={storyInitialScene}
            initialSceneIdx={storyInitialScene}
            audioEnabled={audioEnabled}
            onEnsureAudio={ensureAudioOn}
            onToggleAudio={handleToggleAudio}
            onProceedToDecode={() => navigateTo('decode')}
          />
        )}

        {/* VIEW 5: CLASSIFIED PASSKEY DECODE & REPLY CAPSULE (PART 5) */}
        {activeSection === 'decode' && (
          <DecodeStage onGoToStory={() => navigateTo('origin', 7)} />
        )}
      </main>

      {activeSection !== 'portal' && activeSection !== 'messages' && (
        <Footer onNavigate={navigateTo} />
      )}
    </>
  )
}
