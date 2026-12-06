import { soundEngine } from './soundEngine'

export interface StoryPlaybackCallbacks {
  onTime?: (sec: number) => void
  onEnded?: () => void
  onAudioFailed?: () => void
}

// Handles studio-mastered /audio/story/scene1..scene8.mp3 playback with pause/resume,
// offset seeking, and time-sync callbacks for exact subtitle synchronization.
class StorySoundscape {
  private audioEl: HTMLAudioElement | null = null
  private preloaded = new Map<number, HTMLAudioElement>()
  private raf = 0
  private token = 0
  private unlockCleanup: (() => void) | null = null

  private clearUnlockListener(): void {
    if (this.unlockCleanup) {
      this.unlockCleanup()
      this.unlockCleanup = null
    }
  }

  public preload(sceneId: number): void {
    if (this.preloaded.has(sceneId)) return
    const audio = new Audio(`/audio/story/scene${sceneId}.mp3`)
    audio.preload = 'auto'
    this.preloaded.set(sceneId, audio)
  }

  public stop(): void {
    this.token++
    this.clearUnlockListener()
    cancelAnimationFrame(this.raf)
    soundEngine.duckBgm(false)
    if (this.audioEl) {
      this.audioEl.pause()
      this.audioEl.onended = null
      this.audioEl = null
    }
  }

  public pause(): void {
    this.clearUnlockListener()
    cancelAnimationFrame(this.raf)
    soundEngine.duckBgm(false)
    if (this.audioEl) {
      this.audioEl.pause()
    }
  }

  public seekTo(sec: number): void {
    if (this.audioEl) {
      try {
        this.audioEl.currentTime = Math.max(0, sec)
      } catch {
        // Ignore seek before metadata loaded
      }
    }
  }

  public playScene(
    sceneId: number,
    startSec = 0,
    callbacks: StoryPlaybackCallbacks = {},
    forcePlay = false,
  ): void {
    this.stop()
    if (!forcePlay && soundEngine.isMuted()) {
      callbacks.onAudioFailed?.()
      return
    }
    if (forcePlay && soundEngine.isMuted()) {
      soundEngine.setMuted(false)
    }

    const token = this.token
    const audio = new Audio(`/audio/story/scene${sceneId}.mp3`)
    audio.preload = 'auto'
    audio.volume = 1
    audio.muted = false
    this.audioEl = audio

    const applyStartOffset = () => {
      if (startSec > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.min(startSec, Math.max(0, audio.duration - 0.1))
      }
    }

    const syncLoop = () => {
      if (token !== this.token || !this.audioEl) return
      callbacks.onTime?.(this.audioEl.currentTime)
      if (!this.audioEl.paused && !this.audioEl.ended) {
        this.raf = requestAnimationFrame(syncLoop)
      }
    }

    audio.addEventListener(
      'error',
      () => {
        if (token !== this.token) return
        this.clearUnlockListener()
        soundEngine.duckBgm(false)
        this.audioEl = null
        callbacks.onAudioFailed?.()
      },
      { once: true },
    )

    if (audio.readyState >= 1) {
      applyStartOffset()
    } else {
      audio.addEventListener(
        'loadedmetadata',
        () => {
          if (token !== this.token) return
          applyStartOffset()
        },
        { once: true },
      )
    }

    audio.onended = () => {
      if (token !== this.token) return
      this.clearUnlockListener()
      cancelAnimationFrame(this.raf)
      soundEngine.duckBgm(false)
      this.audioEl = null
      callbacks.onEnded?.()
    }

    const attemptPlay = () => {
      if (token !== this.token || !this.audioEl) return
      soundEngine.duckBgm(true)
      void audio
        .play()
        .then(() => {
          if (token !== this.token) return
          this.clearUnlockListener()
          this.raf = requestAnimationFrame(syncLoop)
        })
        .catch(() => {
          if (token !== this.token) return
          soundEngine.duckBgm(false)
          if (forcePlay) {
            // Retry automatically on first user gesture if browser blocks autoplay
            const retryOnGesture = () => {
              this.clearUnlockListener()
              attemptPlay()
            }
            window.addEventListener('pointerdown', retryOnGesture, { capture: true, once: true })
            window.addEventListener('keydown', retryOnGesture, { capture: true, once: true })
            this.unlockCleanup = () => {
              window.removeEventListener('pointerdown', retryOnGesture, { capture: true })
              window.removeEventListener('keydown', retryOnGesture, { capture: true })
            }
            return
          }
          this.audioEl = null
          callbacks.onAudioFailed?.()
        })
    }

    attemptPlay()
  }
}

export const storySoundscape = new StorySoundscape()
