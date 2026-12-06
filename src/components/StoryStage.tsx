import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FastForward, Pause, Play } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import { storySoundscape } from '../audio/storySoundscape'
import { StorySceneVisual } from './StorySceneVisual'
import { SCENE_HIGHLIGHTS, SCENE_LEAD_SPLITS, STORY_SCENES, type CaptionHighlight } from '../story/storyScript'
import STORY_TIMINGS from '../story/storyTimings.json'

function renderSegmentHighlights(text: string, highlights?: CaptionHighlight[]) {
  if (!highlights?.length) return text

  const parts: Array<{ text: string; tone?: string }> = []
  let cursor = 0

  for (const { phrase, tone } of highlights) {
    const idx = text.indexOf(phrase, cursor)
    if (idx === -1) continue
    if (idx > cursor) parts.push({ text: text.slice(cursor, idx) })
    parts.push({ text: phrase, tone })
    cursor = idx + phrase.length
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) })
  if (!parts.length) return text

  return parts.map((part, i) =>
    part.tone ? (
      <span key={i} className={`story-kw story-kw--${part.tone}`}>
        {part.text}
      </span>
    ) : (
      <Fragment key={i}>{part.text}</Fragment>
    ),
  )
}

function splitCaptionParts(sceneId: number, lineIdx: number, text: string) {
  const key = `${sceneId}-${lineIdx}`
  const prefix = SCENE_LEAD_SPLITS[key]
  const highlights = SCENE_HIGHLIGHTS[key]

  if (prefix && text.startsWith(prefix)) {
    const rest = text.slice(prefix.length).trimStart()
    return {
      lead: prefix,
      main: rest,
      highlights,
    }
  }
  return { lead: null, main: text, highlights }
}

interface SceneTimingEntry {
  durationSec: number
  lines: { start: number; end: number }[]
}

const TIMINGS_MAP = STORY_TIMINGS as Record<string, SceneTimingEntry>

interface StoryStageProps {
  initialSceneIdx?: number
  audioEnabled: boolean
  onEnsureAudio?: () => void
  onToggleAudio?: () => void
  onProceedToDecode: () => void
}

export function StoryStage({
  initialSceneIdx = 0,
  onEnsureAudio,
  onProceedToDecode,
}: StoryStageProps) {
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const [sceneIdx, setSceneIdx] = useState(
    Math.min(Math.max(0, initialSceneIdx), STORY_SCENES.length - 1),
  )
  const [lineIdx, setLineIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [audioSyncActive, setAudioSyncActive] = useState(false)
  const [sceneElapsed, setSceneElapsed] = useState(0)
  const [showEndCredit, setShowEndCredit] = useState(false)
  const [readySceneIds, setReadySceneIds] = useState<Record<number, boolean>>({ 8: true })

  const timerRef = useRef<number>(0)
  const scene = STORY_SCENES[sceneIdx]
  const visualReady = scene.id > 7 || Boolean(readySceneIds[scene.id])
  const timingEntry = TIMINGS_MAP[String(scene.id)]
  const totalLines = scene.lines.length
  const sceneDurationSec = timingEntry ? Math.max(1, timingEntry.durationSec) : Math.max(1, scene.durationMs / 1000)
  const sceneProgress = Math.min(1, Math.max(0, sceneElapsed / sceneDurationSec))

  const handleSceneVisualReady = useCallback((id: number) => {
    setReadySceneIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }))
  }, [])

  // Preload current MP3 immediately; preload next scene MP3 once current visual feed is ready
  useEffect(() => {
    storySoundscape.preload(scene.id)
    if (visualReady && scene.id < STORY_SCENES.length) {
      storySoundscape.preload(scene.id + 1)
    }
  }, [scene.id, visualReady])

  // Force-lock voice + audio active whenever StoryStage is mounted
  useEffect(() => {
    onEnsureAudio?.()
  }, [onEnsureAudio])

  // Play continuous "no signal" static buzz (zzzzzz) only while buffering an unloaded scene visual
  useEffect(() => {
    if (!visualReady && !paused && !showEndCredit) {
      onEnsureAudio?.()
      soundEngine.startStaticBuzz()
    } else {
      soundEngine.stopStaticBuzz()
    }
    return () => {
      soundEngine.stopStaticBuzz()
    }
  }, [visualReady, paused, showEndCredit, onEnsureAudio])

  // Start or stop studio-mastered /audio/story/scene{id}.mp3 only once the scene visual is ready
  useEffect(() => {
    if (paused || showEndCredit || !visualReady) {
      if (paused) storySoundscape.pause()
      else if (!visualReady) storySoundscape.stop()
      setAudioSyncActive(false)
      return () => {
        if (!showEndCredit) storySoundscape.stop()
      }
    }

    onEnsureAudio?.()
    const startOffset = timingEntry?.lines[lineIdx]?.start ?? 0
    setAudioSyncActive(true)

    storySoundscape.playScene(
      scene.id,
      startOffset,
      {
        onTime: (sec) => {
          setSceneElapsed(sec)
          if (scene.id === 8 && sec > 16.2) {
            setShowEndCredit(true)
          }
          if (!timingEntry) return
          const foundIdx = timingEntry.lines.findIndex((span) => sec >= span.start && sec < span.end)
          if (foundIdx >= 0) {
            setLineIdx((prev) => (prev === foundIdx ? prev : foundIdx))
          }
        },
        onEnded: () => {
          setAudioSyncActive(false)
          if (sceneIdx + 1 < STORY_SCENES.length) {
            setSceneIdx((s) => s + 1)
            setLineIdx(0)
            setSceneElapsed(0)
          } else {
            setShowEndCredit(true)
          }
        },
        onAudioFailed: () => {
          setAudioSyncActive(false)
        },
      },
      true,
    )

    return () => {
      if (!showEndCredit) storySoundscape.stop()
    }
    // Re-sync only when scene, visual readiness, pause state, or end-credit state changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, scene.id, showEndCredit, visualReady])

  // Fallback timer cadence when muted audio fallback uses exact storyTimings.json durations
  useEffect(() => {
    if (paused || audioSyncActive || showEndCredit || !visualReady) return

    const span = timingEntry?.lines[lineIdx]
    const msPerLine = span
      ? Math.max(900, Math.round((span.end - span.start) * 1000))
      : Math.round(scene.durationMs / totalLines)

    timerRef.current = window.setTimeout(() => {
      if (lineIdx + 1 < totalLines) {
        setLineIdx((i) => i + 1)
      } else if (sceneIdx + 1 < STORY_SCENES.length) {
        setSceneIdx((s) => s + 1)
        setLineIdx(0)
        setSceneElapsed(0)
      } else {
        setShowEndCredit(true)
      }
    }, msPerLine)

    return () => window.clearTimeout(timerRef.current)
  }, [paused, audioSyncActive, showEndCredit, sceneIdx, lineIdx, totalLines, scene.durationMs, timingEntry])

  const jumpToNextScene = useCallback(() => {
    soundEngine.playClick()
    if (showEndCredit) {
      storySoundscape.stop()
      onProceedToDecode()
      return
    }
    if (sceneIdx + 1 < STORY_SCENES.length) {
      setSceneIdx((s) => s + 1)
      setLineIdx(0)
      setSceneElapsed(0)
    } else {
      storySoundscape.stop()
      setShowEndCredit(true)
    }
  }, [showEndCredit, sceneIdx, onProceedToDecode])

  const jumpToPrevScene = useCallback(() => {
    soundEngine.playClick()
    if (showEndCredit) {
      storySoundscape.stop()
      setShowEndCredit(false)
      setSceneIdx(STORY_SCENES.length - 1)
      setLineIdx(0)
      setSceneElapsed(0)
      return
    }
    if (sceneIdx > 0) {
      setSceneIdx((s) => s - 1)
      setLineIdx(0)
      setSceneElapsed(0)
    }
  }, [showEndCredit, sceneIdx])

  // Keyboard shortcuts: Space advances line/scene, Left/Right moves between scenes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return
      if (e.code === 'Space') {
        e.preventDefault()
        if (showEndCredit) {
          storySoundscape.stop()
          onProceedToDecode()
          return
        }
        let nextLine = lineIdx + 1
        while (nextLine < totalLines && !scene.lines[nextLine]?.trim()) {
          nextLine += 1
        }
        if (nextLine < totalLines) {
          setLineIdx(nextLine)
          const seekSec = timingEntry?.lines[nextLine]?.start
          if (seekSec !== undefined) {
            storySoundscape.seekTo(seekSec)
            setSceneElapsed(seekSec)
          }
        } else {
          jumpToNextScene()
        }
      } else if (e.key === 'ArrowRight') {
        jumpToNextScene()
      } else if (e.key === 'ArrowLeft') {
        jumpToPrevScene()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showEndCredit, lineIdx, totalLines, timingEntry, jumpToNextScene, jumpToPrevScene, onProceedToDecode, scene.lines])

  // Auto-proceed cleanly to Decode after the 6.5s closing title animation completes
  useEffect(() => {
    if (!showEndCredit) return
    const autoProceedId = window.setTimeout(() => {
      storySoundscape.stop()
      onProceedToDecode()
    }, 6500)
    return () => window.clearTimeout(autoProceedId)
  }, [showEndCredit, onProceedToDecode])

  // Movie-end black screen with rising bold all-caps title before transitioning to Decode
  if (showEndCredit) {
    return (
      <section
        id="origin"
        className="story-cinema-black"
        aria-live="polite"
        onClick={() => {
          soundEngine.playClick()
          storySoundscape.stop()
          onProceedToDecode()
        }}
        style={{ cursor: 'pointer' }}
      >
        <h1 className="story-end-title">A MESSAGE FROM 2126</h1>
      </section>
    )
  }

  const isCutoffLine = scene.id === 8 && lineIdx === 4
  const stageGlitch = !visualReady ? 'heavy' : scene.glitchLevel

  return (
    <section
      id="origin"
      className={`story-cinema-stage story-cinema-stage--${stageGlitch} ${isCutoffLine ? 'story-cinema-stage--cutoff' : ''}`}
    >
      <StorySceneVisual
        sceneId={scene.id}
        progress={sceneProgress}
        durationSec={sceneDurationSec}
        paused={paused}
        glitchLevel={scene.glitchLevel}
        reducedMotion={reducedMotion}
        onSceneVisualReady={handleSceneVisualReady}
      />

      <div className="container story-cinema-hud">
        <div className="story-subtitles-stage" aria-live="polite">
          {visualReady && scene.lines[lineIdx]?.trim() ? (() => {
            const { lead, main, highlights } = splitCaptionParts(
              scene.id,
              lineIdx,
              scene.lines[lineIdx],
            )
            return (
              <div
                key={`${scene.id}-${lineIdx}`}
                className={`story-title-card story-title-card--${scene.glitchLevel} ${isCutoffLine ? 'story-title-card--cutoff' : ''}`}
              >
                {lead ? (
                  <div className="story-title-lead-row">
                    <span className="story-title-rule story-title-rule--left" aria-hidden="true" />
                    <span className="story-title-lead">
                      {renderSegmentHighlights(lead, highlights)}
                    </span>
                    <span className="story-title-rule story-title-rule--right" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="story-title-top-rule" aria-hidden="true" />
                )}

                <p className="story-subtitle-line">
                  {renderSegmentHighlights(main, highlights)}
                </p>
              </div>
            )
          })() : null}
        </div>

        <footer className="story-cinema-controls">
          <div className="story-scene-pills" role="tablist" aria-label="Story scenes">
            {STORY_SCENES.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={idx === sceneIdx}
                className={`story-scene-pill mono ${idx === sceneIdx ? 'is-active' : idx < sceneIdx ? 'is-done' : ''}`}
                onClick={() => {
                  soundEngine.playClick()
                  setSceneIdx(idx)
                  setLineIdx(0)
                  setSceneElapsed(0)
                }}
              >
                0{sc.id}
              </button>
            ))}
          </div>

          <div className="story-cinema-actions">
            <button
              type="button"
              className="story-ghost-btn mono"
              onClick={() => {
                soundEngine.playClick()
                setPaused((p) => !p)
              }}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              <span>{paused ? 'RESUME' : 'PAUSE'}</span>
            </button>

            <button
              type="button"
              className="btn-chamfer"
              onClick={jumpToNextScene}
              onMouseEnter={() => soundEngine.playHover()}
            >
              <FastForward size={14} />
              <span>{sceneIdx === 0 ? 'SKIP COLD OPEN' : sceneIdx < STORY_SCENES.length - 1 ? 'NEXT SCENE' : 'PROCEED TO DECODE'}</span>
            </button>
          </div>
        </footer>
      </div>
    </section>
  )
}
