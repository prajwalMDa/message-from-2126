import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { ArrowDown, ArrowUpRight, Download, FileText, X } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import { type BotId } from '../data/transmissions'
import { DISCOVERY_STAGES, type DiscoveryStage } from '../discoveries/discoveryStages'
import { INVENTION_DOCS_BY_ID } from '../discoveries/inventionDocs'

gsap.registerPlugin(ScrollTrigger)

interface DiscoveriesLongPageProps {
  onAskMessenger?: (botId: BotId) => void
}

function DiscoveryFrameImg({
  src,
  alt,
  className,
}: {
  src: string
  alt: string
  className?: string
}) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth > 0) {
      setLoaded(true)
    }
  }, [src])

  return (
    <>
      {!loaded && (
        <span className="disc-media-loader mono" aria-hidden="true">
          <span className="disc-media-loader__dot" />
          <span>BUFFERING ARCHIVE SCAN...</span>
        </span>
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={`${className ? `${className} ` : ''}${loaded ? 'is-img-loaded' : 'is-img-loading'}`}
        loading="eager"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </>
  )
}

export function DiscoveriesLongPage(_props: DiscoveriesLongPageProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const horizWrapRef = useRef<HTMLElement | null>(null)
  const horizTrackRef = useRef<HTMLDivElement>(null)
  const horizRailFillRef = useRef<HTMLDivElement>(null)
  const cinemaPinRef = useRef<HTMLElement | null>(null)
  const lenisRef = useRef<Lenis | null>(null)

  const [docStage, setDocStage] = useState<DiscoveryStage | null>(null)
  const [hasOpenedDoc, setHasOpenedDoc] = useState(false)

  useEffect(() => {
    const lenis = lenisRef.current
    if (docStage) {
      lenis?.stop()
      const htmlEl = document.documentElement
      const bodyEl = document.body
      const prevHtmlOverflow = htmlEl.style.overflow
      const prevBodyOverflow = bodyEl.style.overflow
      const prevBodyPaddingRight = bodyEl.style.paddingRight
      const scrollbarWidth = Math.max(0, window.innerWidth - htmlEl.clientWidth)

      htmlEl.style.overflow = 'hidden'
      bodyEl.style.overflow = 'hidden'
      if (scrollbarWidth > 0) {
        bodyEl.style.paddingRight = `${scrollbarWidth}px`
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setDocStage(null)
      }
      window.addEventListener('keydown', onKeyDown)
      return () => {
        window.removeEventListener('keydown', onKeyDown)
        htmlEl.style.overflow = prevHtmlOverflow
        bodyEl.style.overflow = prevBodyOverflow
        bodyEl.style.paddingRight = prevBodyPaddingRight
        lenisRef.current?.start()
      }
    }
    lenis?.start()
    return undefined
  }, [docStage])

  const openDocumentation = (stage: DiscoveryStage) => {
    soundEngine.playClick()
    setHasOpenedDoc(true)
    setDocStage(stage)
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobileScroll = window.innerWidth < 900 || window.matchMedia('(hover: none) and (pointer: coarse)').matches

    ScrollTrigger.config({ ignoreMobileResize: true })

    // Use Lenis silky momentum on desktop; keep native touch scrolling on mobile for crisp gesture response
    let lenis: Lenis | null = null
    let tick: ((time: number) => void) | null = null
    if (!isMobileScroll && !reducedMotion) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      })
      lenisRef.current = lenis
      lenis.on('scroll', () => ScrollTrigger.update())
      tick = (time: number) => lenis?.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    } else {
      lenisRef.current = null
    }

    const ctx = gsap.context(() => {
      if (reducedMotion) {
        return
      }

      const mm = gsap.matchMedia()

      // Desktop choreography (>= 900px) — unchanged rich parallax, wipes & pinned stages
      mm.add('(min-width: 900px)', () => {
        const heroInner = root.querySelector('.disc-hero__inner') as HTMLElement | null
        if (heroInner) {
          gsap.from(heroInner.children, {
            y: 34,
            opacity: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          })

          gsap.to(heroInner, {
            yPercent: -20,
            scale: 0.94,
            opacity: 0.12,
            ease: 'none',
            scrollTrigger: {
              trigger: '.disc-hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 1.15,
            },
          })
        }

        gsap.utils.toArray<HTMLElement>('.disc-reveal').forEach((block) => {
          const items = block.querySelectorAll(':scope > :not(.disc-year-outline)')
          gsap.fromTo(
            items.length ? items : block,
            { y: 42, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.82,
              stagger: 0.085,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: block,
                start: 'top 84%',
                toggleActions: 'play none none reverse',
              },
            },
          )
        })

        gsap.utils.toArray<HTMLElement>('.disc-year-outline').forEach((yearEl) => {
          gsap.fromTo(
            yearEl,
            { y: 38, letterSpacing: '-0.02em' },
            {
              y: -44,
              letterSpacing: '-0.055em',
              ease: 'none',
              scrollTrigger: {
                trigger: yearEl.closest('section') ?? yearEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.15,
              },
            },
          )
        })

        gsap.utils.toArray<HTMLElement>('.disc-parallax-img').forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.16, yPercent: 7 },
            {
              scale: 1.0,
              yPercent: -7,
              ease: 'none',
              scrollTrigger: {
                trigger: img.closest('.disc-media-frame') ?? img,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.15,
              },
            },
          )
        })

        const heroClip = root.querySelector('.disc-clip-expand') as HTMLElement | null
        if (heroClip) {
          gsap.fromTo(
            heroClip,
            {
              clipPath: 'inset(16% 18% 16% 18% round 28px)',
              rotateX: 8,
              scale: 0.94,
              transformPerspective: 1400,
            },
            {
              clipPath: 'inset(0% 0% 0% 0% round 8px)',
              rotateX: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: heroClip,
                start: 'top 90%',
                end: 'center 46%',
                scrub: 1.15,
              },
            },
          )
        }

        const splitS2 = root.querySelector('.disc-split--s2') as HTMLElement | null
        if (splitS2) {
          const textCol = splitS2.querySelector('.disc-split__text')
          const mediaCol = splitS2.querySelector('.disc-tilt-media')
          const tlS2 = gsap.timeline({
            scrollTrigger: {
              trigger: splitS2,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.15,
            },
          })
          if (textCol) {
            tlS2.fromTo(textCol, { y: 48 }, { y: -38, duration: 1, ease: 'none' }, 0)
          }
          if (mediaCol) {
            tlS2
              .fromTo(
                mediaCol,
                {
                  y: -44,
                  clipPath: 'inset(0% 100% 0% 0% round 14px)',
                  rotateY: -10,
                  transformPerspective: 1200,
                },
                {
                  y: 0,
                  clipPath: 'inset(0% 0% 0% 0% round 8px)',
                  rotateY: -2,
                  duration: 0.45,
                  ease: 'none',
                },
                0.08,
              )
              .to(mediaCol, { y: 46, rotateY: 2, duration: 0.47, ease: 'none' }, 0.53)
          }
        }

        const splitS4 = root.querySelector('.disc-split--s4') as HTMLElement | null
        if (splitS4) {
          const mediaCol = splitS4.querySelector('.disc-media-frame')
          const textCol = splitS4.querySelector('.disc-split__text')
          if (mediaCol) {
            gsap.fromTo(
              mediaCol,
              { clipPath: 'inset(100% 0% 0% 0% round 12px)', x: -42 },
              {
                clipPath: 'inset(0% 0% 0% 0% round 8px)',
                x: 0,
                ease: 'none',
                scrollTrigger: {
                  trigger: splitS4,
                  start: 'top 88%',
                  end: 'center 48%',
                  scrub: 1.15,
                },
              },
            )
          }
          if (textCol) {
            gsap.fromTo(
              textCol,
              { x: 42 },
              {
                x: 0,
                ease: 'none',
                scrollTrigger: {
                  trigger: splitS4,
                  start: 'top 88%',
                  end: 'center 48%',
                  scrub: 1.15,
                },
              },
            )
          }
        }

        const insetTarget = root.querySelector('.disc-inset-shrink') as HTMLElement | null
        if (insetTarget) {
          gsap.fromTo(
            insetTarget,
            { clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1.05 },
            {
              clipPath: 'inset(3% 5% 3% 5% round 14px)',
              scale: 0.96,
              ease: 'none',
              scrollTrigger: {
                trigger: insetTarget,
                start: 'top 78%',
                end: 'bottom 32%',
                scrub: 1.15,
              },
            },
          )
        }

        const finaleRings = root.querySelector('.disc-finale__rings') as HTMLElement | null
        const finaleFrame = root.querySelector('.disc-media-frame--finale') as HTMLElement | null
        if (finaleRings) {
          gsap.fromTo(
            finaleRings,
            { scale: 0.55, rotation: -35, opacity: 0.25 },
            {
              scale: 1.16,
              rotation: 28,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '.disc-band--finale',
                start: 'top 85%',
                end: 'center center',
                scrub: 1.15,
              },
            },
          )
        }
        if (finaleFrame) {
          gsap.fromTo(
            finaleFrame,
            { scale: 0.9, filter: 'brightness(0.72)' },
            {
              scale: 1,
              filter: 'brightness(1.04)',
              ease: 'none',
              scrollTrigger: {
                trigger: '.disc-band--finale',
                start: 'top 85%',
                end: 'center center',
                scrub: 1.15,
              },
            },
          )
        }

        const cinemaSection = cinemaPinRef.current
        const cinemaFrame = cinemaSection?.querySelector('.disc-media-frame--cinema')
        const beamEl = cinemaSection?.querySelector('.disc-optical-sweep')
        const overlayEl = cinemaSection?.querySelector('.disc-cinema-overlay')

        if (cinemaSection && cinemaFrame && beamEl) {
          const tl3 = gsap.timeline({
            scrollTrigger: {
              trigger: cinemaSection,
              start: 'top top',
              end: '+=920',
              pin: true,
              scrub: 1.15,
              anticipatePin: 1,
            },
          })

          tl3
            .fromTo(
              cinemaFrame,
              { scale: 0.92, clipPath: 'inset(6% 4% 6% 4% round 18px)' },
              { scale: 1, clipPath: 'inset(0% 0% 0% 0% round 8px)', duration: 0.36, ease: 'none' },
              0,
            )
            .fromTo(
              beamEl,
              { xPercent: -130, opacity: 0.95 },
              { xPercent: 280, opacity: 1, duration: 0.72, ease: 'none' },
              0.14,
            )

          if (overlayEl) {
            tl3.fromTo(
              overlayEl,
              { y: 24, opacity: 0.55 },
              { y: 0, opacity: 1, duration: 0.35, ease: 'none' },
              0.22,
            )
          }
        }

        const wrap = horizWrapRef.current
        const track = horizTrackRef.current
        if (wrap && track) {
          const slides = track.querySelectorAll<HTMLElement>('.disc-horiz-slide')
          const s1El = slides[0]
          const s2El = slides[1]
          const s1Img = s1El?.querySelector('img')
          const s2Img = s2El?.querySelector('img')
          const s2Copy = s2El?.querySelector('.disc-horiz-slide__copy')

          const tlHoriz = gsap.timeline({
            scrollTrigger: {
              trigger: wrap,
              start: 'top top',
              end: '+=1500',
              pin: true,
              scrub: 1.15,
              anticipatePin: 1,
            },
          })

          tlHoriz.to(track, { xPercent: -50, duration: 1, ease: 'none' }, 0)

          if (horizRailFillRef.current) {
            tlHoriz.fromTo(
              horizRailFillRef.current,
              { scaleX: 0.08 },
              { scaleX: 1, duration: 1, ease: 'none' },
              0,
            )
          }
          if (s1El) {
            tlHoriz.to(s1El, { scale: 0.93, opacity: 0.42, duration: 0.85, ease: 'none' }, 0.1)
          }
          if (s1Img) {
            tlHoriz.to(s1Img, { scale: 1.08, duration: 1, ease: 'none' }, 0)
          }
          if (s2El) {
            tlHoriz.fromTo(
              s2El,
              { scale: 0.92, opacity: 0.48 },
              { scale: 1, opacity: 1, duration: 0.75, ease: 'none' },
              0.2,
            )
          }
          if (s2Img) {
            tlHoriz.fromTo(s2Img, { scale: 1.14 }, { scale: 1, duration: 0.9, ease: 'none' }, 0.1)
          }
          if (s2Copy) {
            tlHoriz.fromTo(
              s2Copy,
              { x: 56, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.5, ease: 'none' },
              0.38,
            )
          }
        }
      })

      // Mobile-native card choreography (< 900px): distinct per-chapter scroll animations tailored for portrait layout
      mm.add('(max-width: 899px)', () => {
        const heroInner = root.querySelector('.disc-hero__inner') as HTMLElement | null
        if (heroInner) {
          gsap.from(heroInner.children, {
            y: 26,
            opacity: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          })

          gsap.to(heroInner, {
            y: -28,
            scale: 0.94,
            opacity: 0.22,
            ease: 'none',
            scrollTrigger: {
              trigger: '.disc-hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.4,
            },
          })
        }

        // Editorial copy cascade + tag slide-in (once: true so text never stays hidden on fast swipes)
        gsap.utils.toArray<HTMLElement>('.disc-reveal, .disc-horiz-slide__copy').forEach((block) => {
          const tag = block.querySelector('.disc-tag')
          if (tag) {
            gsap.fromTo(
              tag,
              { x: -18, opacity: 0 },
              {
                x: 0,
                opacity: 1,
                duration: 0.5,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: block,
                  start: 'top 90%',
                  once: true,
                },
              },
            )
          }

          const items = block.querySelectorAll(':scope > :not(.disc-year-outline):not(.disc-tag)')
          gsap.fromTo(
            items.length ? items : block,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.07,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: block,
                start: 'top 89%',
                once: true,
              },
            },
          )
        })

        // Kinetic horizontal year watermark drift (pure GPU transform, zero font-reflow jitter)
        gsap.utils.toArray<HTMLElement>('.disc-year-outline').forEach((yearEl) => {
          gsap.fromTo(
            yearEl,
            { xPercent: -7 },
            {
              xPercent: 7,
              ease: 'none',
              scrollTrigger: {
                trigger: yearEl,
                start: 'top 94%',
                end: 'bottom 8%',
                scrub: 0.45,
              },
            },
          )
        })

        // Inner optical zoom + vertical parallax on all hardware images
        gsap.utils.toArray<HTMLElement>('.disc-media-frame > img').forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.12, yPercent: 3.5 },
            {
              scale: 1,
              yPercent: -3.5,
              ease: 'none',
              scrollTrigger: {
                trigger: img.closest('.disc-media-frame') ?? img,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.4,
              },
            },
          )
        })

        // Chapter 1 · 2034: 3D Pitch + Iris Aperture Expand
        const ch1Clip = root.querySelector('.disc-clip-expand') as HTMLElement | null
        if (ch1Clip) {
          gsap.fromTo(
            ch1Clip,
            {
              clipPath: 'inset(10% 5% 10% 5% round 22px)',
              rotateX: 11,
              scale: 0.88,
              transformPerspective: 1100,
            },
            {
              clipPath: 'inset(0% 0% 0% 0% round 8px)',
              rotateX: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: ch1Clip,
                start: 'top 92%',
                end: 'center 54%',
                scrub: 0.45,
              },
            },
          )
        }

        // Chapter 2 · 2078: Horizontal Blade Wipe + Orbital Yaw Swing (stays cleanly below its heading)
        const ch2Card = root.querySelector('.disc-split--s2 .disc-tilt-media') as HTMLElement | null
        if (ch2Card) {
          gsap.fromTo(
            ch2Card,
            {
              clipPath: 'inset(0% 0% 0% 100% round 14px)',
              rotateY: 8,
              scale: 0.94,
              transformPerspective: 1100,
            },
            {
              clipPath: 'inset(0% 0% 0% 0% round 8px)',
              rotateY: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: ch2Card,
                start: 'top 92%',
                end: 'center 54%',
                scrub: 0.45,
              },
            },
          )
        }

        // Chapter 3 · 2054: Cinema Frame Zoom + Optical Laser Sweep (touch-native, no scroll pin)
        const ch3Frame = root.querySelector('.disc-media-frame--cinema') as HTMLElement | null
        if (ch3Frame) {
          gsap.fromTo(
            ch3Frame,
            { scale: 0.91 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: ch3Frame,
                start: 'top 92%',
                end: 'center 55%',
                scrub: 0.4,
              },
            },
          )
        }

        const beamEl = root.querySelector('.disc-optical-sweep') as HTMLElement | null
        if (beamEl) {
          gsap.fromTo(
            beamEl,
            { xPercent: -120 },
            {
              xPercent: 240,
              ease: 'none',
              scrollTrigger: {
                trigger: beamEl.parentElement,
                start: 'top 88%',
                end: 'bottom 18%',
                scrub: 0.25,
              },
            },
          )
        }

        // Chapter 4 · 2049: Silver Vertical Curtain Reveal
        const ch4Card = root.querySelector('.disc-split--s4 .disc-media-frame') as HTMLElement | null
        if (ch4Card) {
          gsap.fromTo(
            ch4Card,
            {
              clipPath: 'inset(100% 0% 0% 0% round 14px)',
              scale: 0.95,
            },
            {
              clipPath: 'inset(0% 0% 0% 0% round 8px)',
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: ch4Card,
                start: 'top 92%',
                end: 'center 54%',
                scrub: 0.45,
              },
            },
          )
        }

        // Chapters 5 & 6 · 2063 & 2041: Alternating 3D Card Deck Flip-Up
        gsap.utils.toArray<HTMLElement>('.disc-media-frame--slide').forEach((slideCard, idx) => {
          gsap.fromTo(
            slideCard,
            {
              rotateX: 9,
              rotateZ: idx % 2 === 0 ? -1.8 : 1.8,
              scale: 0.9,
              y: 24,
              transformPerspective: 1100,
            },
            {
              rotateX: 0,
              rotateZ: 0,
              scale: 1,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: slideCard,
                start: 'top 92%',
                end: 'center 54%',
                scrub: 0.45,
              },
            },
          )
        })

        // Chapter 7 · 2094: Mars Monument Aperture Expand
        const ch7Inset = root.querySelector('.disc-inset-shrink') as HTMLElement | null
        if (ch7Inset) {
          gsap.fromTo(
            ch7Inset,
            {
              clipPath: 'inset(6% 4% 6% 4% round 22px)',
              scale: 0.89,
            },
            {
              clipPath: 'inset(0% 0% 0% 0% round 10px)',
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: ch7Inset,
                start: 'top 92%',
                end: 'center 52%',
                scrub: 0.45,
              },
            },
          )
        }
      })

      ScrollTrigger.sort()
    }, root)

    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 180)

    return () => {
      window.clearTimeout(refreshId)
      ctx.revert()
      ScrollTrigger.getAll().forEach((st) => st.kill())
      if (tick) gsap.ticker.remove(tick)
      lenis?.destroy()
      lenisRef.current = null
    }
  }, [])

  const s1 = DISCOVERY_STAGES[0]
  const s2 = DISCOVERY_STAGES[1]
  const s3 = DISCOVERY_STAGES[2]
  const s4 = DISCOVERY_STAGES[3]
  const s5 = DISCOVERY_STAGES[4]
  const s6 = DISCOVERY_STAGES[5]
  const s7 = DISCOVERY_STAGES[6]

  return (
    <div id="discoveries" ref={rootRef} className="disc-long">
      {/* INTRO HERO BAND */}
      <header className="disc-hero">
        <div className="container disc-hero__inner">
          <h1 className="display disc-hero__headline">
            Seven shifts that carried humanity into the next century.
          </h1>
          <p className="disc-hero__lead">
            Recovered hardware scans and field archives transmitted back from the Coalition Observatory.
            Scroll smoothly through each chapter from the first quiet battery breakthrough to homes on Mars.
          </p>
          <div className="disc-hero__cue mono">
            <span>SCROLL TO DISCOVER</span>
            <ArrowDown size={14} className="disc-cue-arrow" />
          </div>
        </div>
      </header>

      {/* CHAPTER 1 · 2034 · WEEK-LONG BATTERY (Shutter Clip-Expand + 3D Pitch) */}
      <section className="disc-band disc-band--dark">
        <div className="container">
          <div className="disc-band__head disc-reveal">
            <span className="disc-year-outline display">2034</span>
            <div>
              <span className="mono disc-tag">01 / 07 · {s1.specLabel} — {s1.specValue}</span>
              <h2 className="disc-title">{s1.title}</h2>
              <p className="disc-desc">{s1.description}</p>
              <div className="disc-doc-actions disc-doc-actions--first">
                <button
                  type="button"
                  className="disc-doc-btn mono"
                  onClick={() => openDocumentation(s1)}
                  onMouseEnter={() => soundEngine.playHover()}
                >
                  <FileText size={14} />
                  <span>View Documentation</span>
                  <ArrowUpRight size={14} />
                </button>
                {!hasOpenedDoc && (
                  <div className="disc-doc-hint" aria-hidden="true">
                    <div className="holo-archive-hand-hint__pointer">
                      <span className="holo-archive-hand-hint__ripple disc-doc-hint__ripple" />
                      <svg
                        className="holo-archive-hand-hint__svg disc-doc-hint__svg"
                        width="30"
                        height="30"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M9.5 3.5a1.5 1.5 0 0 1 3 0v7.5h1.2a1.5 1.5 0 0 1 1.5 1.5v.5h1.1a1.5 1.5 0 0 1 1.5 1.5v.7h.9a1.4 1.4 0 0 1 1.4 1.4V18a5.5 5.5 0 0 1-5.5 5.5h-2.1a5 5 0 0 1-4.1-2.15l-2.8-4.05a1.4 1.4 0 0 1 2.22-1.7L9.5 17V3.5Z" />
                      </svg>
                    </div>
                    <span className="holo-archive-hand-hint__label disc-doc-hint__label mono">
                      CLICK TO OPEN DOCUMENT
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="disc-media-frame disc-media-frame--wide disc-clip-expand">
            <DiscoveryFrameImg
              src={s1.imageSrc}
              alt={s1.title}
              className="disc-parallax-img"
            />
          </div>
        </div>
      </section>

      {/* CHAPTER 2 · COUNTER-MOVING SPLIT + WIPE REVEAL */}
      <section className="disc-band disc-band--charcoal">
        <div className="container disc-split disc-split--s2">
          <div className="disc-split__text disc-reveal">
            <span className="disc-year-outline display">{s2.year}</span>
            <span className="mono disc-tag">02 / 07 · {s2.specLabel} — {s2.specValue}</span>
            <h2 className="disc-title">{s2.title}</h2>
            <p className="disc-desc">{s2.description}</p>
            <div className="disc-doc-actions">
              <button
                type="button"
                className="disc-doc-btn mono"
                onClick={() => openDocumentation(s2)}
                onMouseEnter={() => soundEngine.playHover()}
              >
                <FileText size={14} />
                <span>View Documentation</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
          <div className="disc-media-frame disc-tilt-media">
            <DiscoveryFrameImg
              src={s2.imageSrc}
              alt={s2.title}
              className="disc-parallax-img"
            />
          </div>
        </div>
      </section>

      {/* CHAPTER 3 · CINEMA OPTICAL SCAN */}
      <section
        className="disc-band disc-band--void disc-band--cinema-pin"
        ref={cinemaPinRef}
      >
        <div className="container">
          <div className="disc-media-frame disc-media-frame--cinema">
            <DiscoveryFrameImg
              src={s3.imageSrc}
              alt={s3.title}
              className="disc-parallax-img"
            />
            <div className="disc-optical-sweep" aria-hidden="true" />
            <div className="disc-cinema-overlay">
              <div className="disc-reveal">
                <span className="mono disc-tag">03 / 07 · {s3.year} · {s3.specLabel} — {s3.specValue}</span>
                <h2 className="disc-title disc-title--lg">{s3.title}</h2>
                <p className="disc-desc">{s3.description}</p>
                <div className="disc-doc-actions">
                  <button
                    type="button"
                    className="disc-doc-btn mono"
                    onClick={() => openDocumentation(s3)}
                    onMouseEnter={() => soundEngine.playHover()}
                  >
                    <FileText size={14} />
                    <span>View Documentation</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER 4 · SILVER CURTAIN CONTRAST BAND */}
      <section className="disc-band disc-band--silver">
        <div className="container disc-split disc-split--reverse disc-split--s4">
          <div className="disc-media-frame">
            <DiscoveryFrameImg
              src={s4.imageSrc}
              alt={s4.title}
              className="disc-parallax-img"
            />
          </div>
          <div className="disc-split__text disc-reveal">
            <span className="disc-year-outline disc-year-outline--dark display">{s4.year}</span>
            <span className="mono disc-tag disc-tag--dark">04 / 07 · {s4.specLabel} — {s4.specValue}</span>
            <h2 className="disc-title disc-title--dark">{s4.title}</h2>
            <p className="disc-desc disc-desc--dark">{s4.description}</p>
            <div className="disc-doc-actions">
              <button
                type="button"
                className="disc-doc-btn disc-doc-btn--dark mono"
                onClick={() => openDocumentation(s4)}
                onMouseEnter={() => soundEngine.playHover()}
              >
                <FileText size={14} />
                <span>View Documentation</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTERS 5 & 6 · STICKY HORIZONTAL GALLERY SCRUB */}
      <section
        className="disc-horiz-section"
        ref={horizWrapRef}
      >
        <div className="container disc-horiz-header">
          <div className="disc-horiz-header__top">
            <div>
              <span className="mono disc-tag">05 &amp; 06 · {s5.year} — {s6.year} · SHELTER &amp; SPEECH</span>
              <h2 className="disc-title">Rebuilding how we live — and removing every barrier between us.</h2>
            </div>
            <div className="disc-horiz-rail" aria-hidden="true">
              <div className="disc-horiz-rail__fill" ref={horizRailFillRef} />
            </div>
          </div>
        </div>

        <div className="disc-horiz-track" ref={horizTrackRef}>
          {[s5, s6].map((item, idx) => (
            <article key={item.id} className="disc-horiz-slide">
              <div className="disc-media-frame disc-media-frame--slide">
                <DiscoveryFrameImg src={item.imageSrc} alt={item.title} />
              </div>
              <div className="disc-horiz-slide__copy">
                <span className="mono disc-tag">
                  0{5 + idx} / 07 · {item.year} · {item.specLabel} — {item.specValue}
                </span>
                <h3 className="disc-title">{item.title}</h3>
                <p className="disc-desc">{item.description}</p>
                <div className="disc-doc-actions">
                  <button
                    type="button"
                    className="disc-doc-btn mono"
                    onClick={() => openDocumentation(item)}
                    onMouseEnter={() => soundEngine.playHover()}
                  >
                    <FileText size={14} />
                    <span>View Documentation</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CHAPTER 7 · 2094 · HOMES ON MARS (Full-Bleed-to-Inset Pullback) */}
      <section className="disc-band disc-band--dark">
        <div className="disc-inset-wrap">
          <div className="disc-media-frame disc-media-frame--full disc-inset-shrink">
            <DiscoveryFrameImg
              src={s7.imageSrc}
              alt={s7.title}
              className="disc-parallax-img"
            />
          </div>
        </div>
        <div className="container disc-inset-caption disc-reveal">
          <span className="disc-year-outline display">{s7.year}</span>
          <div>
            <span className="mono disc-tag">07 / 07 · {s7.specLabel} — {s7.specValue}</span>
            <h2 className="disc-title">{s7.title}</h2>
            <p className="disc-desc">{s7.description}</p>
            <div className="disc-doc-actions">
              <button
                type="button"
                className="disc-doc-btn mono"
                onClick={() => openDocumentation(s7)}
                onMouseEnter={() => soundEngine.playHover()}
              >
                <FileText size={14} />
                <span>View Documentation</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* TECHNICAL PDF DOCUMENTATION MODAL */}
      {docStage && (() => {
        const doc = INVENTION_DOCS_BY_ID[docStage.id]
        return (
          <div
            className="disc-doc-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`${docStage.title} documentation`}
            onClick={() => setDocStage(null)}
          >
            <div className="disc-doc-modal" onClick={(e) => e.stopPropagation()}>
              <header className="disc-doc-modal__head">
                <div>
                  <span className="mono disc-doc-modal__code">
                    {doc.docCode} // {docStage.year}
                  </span>
                  <h3 className="disc-doc-modal__title">{docStage.title}</h3>
                </div>
                <div className="disc-doc-modal__tools">
                  <a
                    href={doc.pdfPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="disc-doc-modal__action mono"
                    onClick={() => soundEngine.playClick()}
                  >
                    <ArrowUpRight size={14} />
                    <span>Open PDF</span>
                  </a>
                  <a
                    href={doc.pdfPath}
                    download={doc.fileName}
                    className="disc-doc-modal__action disc-doc-modal__action--primary mono"
                    onClick={() => soundEngine.playClick()}
                  >
                    <Download size={14} />
                    <span>Download PDF</span>
                  </a>
                  <button
                    type="button"
                    className="disc-doc-modal__close"
                    aria-label="Close documentation"
                    onClick={() => {
                      soundEngine.playClick()
                      setDocStage(null)
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </header>

              <div className="disc-doc-modal__body">
                <iframe
                  src={`${doc.pdfPath}#view=FitH`}
                  title={`${docStage.title} PDF Dossier`}
                  className="disc-doc-modal__frame"
                />
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
