import { soundEngine } from './soundEngine'

export interface StoryPlaybackCallbacks {
  onTime?: (sec: number) => void
  onEnded?: () => void
  onAudioFailed?: () => void
}

// Handles studio-mastered /audio/story/scene1..scene8.mp3 playback using the unlocked WebAudio
// AudioContext + decoded AudioBuffer cache (with HTMLAudioElement fallback), ensuring immediate
// playback on initial open across desktop and mobile without autoplay-blocking.
class StorySoundscape {
  private bufferCache = new Map<number, AudioBuffer>()
  private bufferPromises = new Map<number, Promise<AudioBuffer | null>>()
  private activeSource: AudioBufferSourceNode | null = null
  private activeBuffer: AudioBuffer | null = null
  private activeCallbacks: StoryPlaybackCallbacks = {}
  private activeSceneId: number | null = null
  private startCtxTime = 0
  private fallbackPlayer: HTMLAudioElement | null = null
  private raf = 0
  private token = 0
  private unlockCleanup: (() => void) | null = null

  private clearUnlockListener(): void {
    if (this.unlockCleanup) {
      this.unlockCleanup()
      this.unlockCleanup = null
    }
  }

  private async loadBuffer(ctx: AudioContext, sceneId: number): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(sceneId)
    if (cached) return cached

    const inFlight = this.bufferPromises.get(sceneId)
    if (inFlight) return inFlight

    const pending = fetch(`/audio/story/scene${sceneId}.mp3`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((raw) => (raw ? ctx.decodeAudioData(raw) : null))
      .then((decoded) => {
        if (decoded) {
          this.bufferCache.set(sceneId, decoded)
        }
        return decoded
      })
      .catch(() => null)
      .finally(() => {
        this.bufferPromises.delete(sceneId)
      })

    this.bufferPromises.set(sceneId, pending)
    return pending
  }

  public preload(sceneId: number): void {
    const ctx = soundEngine.getContext()
    if (ctx) {
      void this.loadBuffer(ctx, sceneId)
      return
    }
    if (!this.fallbackPlayer) {
      this.fallbackPlayer = new Audio(`/audio/story/scene${sceneId}.mp3`)
      this.fallbackPlayer.preload = 'auto'
    }
  }

  public stop(): void {
    this.token++
    this.clearUnlockListener()
    cancelAnimationFrame(this.raf)
    soundEngine.duckBgm(false)

    if (this.activeSource) {
      try {
        this.activeSource.onended = null
        this.activeSource.stop()
        this.activeSource.disconnect()
      } catch {
        // Ignore already-stopped source
      }
      this.activeSource = null
    }
    this.activeBuffer = null
    this.activeSceneId = null

    if (this.fallbackPlayer) {
      this.fallbackPlayer.pause()
      this.fallbackPlayer.onended = null
    }
  }

  public pause(): void {
    this.token++
    this.clearUnlockListener()
    cancelAnimationFrame(this.raf)
    soundEngine.duckBgm(false)

    if (this.activeSource) {
      try {
        this.activeSource.onended = null
        this.activeSource.stop()
        this.activeSource.disconnect()
      } catch {
        // Ignore already-stopped source
      }
      this.activeSource = null
    }

    if (this.fallbackPlayer) {
      this.fallbackPlayer.pause()
    }
  }

  public seekTo(sec: number): void {
    const targetSec = Math.max(0, sec)
    if (this.activeBuffer && this.activeSceneId !== null && this.activeSource) {
      const sceneId = this.activeSceneId
      const cbs = this.activeCallbacks
      this.playScene(sceneId, targetSec, cbs, true)
      return
    }
    if (this.fallbackPlayer) {
      try {
        this.fallbackPlayer.currentTime = targetSec
      } catch {
        // Ignore seek before metadata loaded
      }
    }
  }

  private startBufferPlayback(
    ctx: AudioContext,
    sceneId: number,
    buffer: AudioBuffer,
    startSec: number,
    callbacks: StoryPlaybackCallbacks,
    token: number,
  ): void {
    if (token !== this.token) return

    const offset = startSec > 0 ? Math.min(startSec, Math.max(0, buffer.duration - 0.05)) : 0
    const source = ctx.createBufferSource()
    source.buffer = buffer

    const gain = ctx.createGain()
    gain.gain.value = 1
    source.connect(gain)
    gain.connect(ctx.destination)

    this.activeSource = source
    this.activeBuffer = buffer
    this.activeCallbacks = callbacks
    this.activeSceneId = sceneId
    this.startCtxTime = ctx.currentTime - offset

    source.onended = () => {
      if (token !== this.token) return
      cancelAnimationFrame(this.raf)
      this.activeSource = null
      this.activeBuffer = null
      this.activeSceneId = null
      soundEngine.duckBgm(false)
      callbacks.onEnded?.()
    }

    const syncLoop = () => {
      if (token !== this.token || !this.activeSource) return
      const elapsed = Math.min(buffer.duration, Math.max(0, ctx.currentTime - this.startCtxTime))
      callbacks.onTime?.(elapsed)
      this.raf = requestAnimationFrame(syncLoop)
    }

    const begin = () => {
      if (token !== this.token || this.activeSource !== source) return
      this.startCtxTime = ctx.currentTime - offset
      soundEngine.duckBgm(true)
      source.start(0, offset)
      this.raf = requestAnimationFrame(syncLoop)
    }

    if (ctx.state === 'running') {
      begin()
      return
    }

    void ctx
      .resume()
      .then(() => {
        if (token !== this.token) return
        if (ctx.state === 'running') {
          this.clearUnlockListener()
          begin()
          return
        }
        throw new Error('Context suspended')
      })
      .catch(() => {
        if (token !== this.token) return
        // Fall back to persistent HTMLAudioElement or gesture unlock
        const retryOnGesture = () => {
          this.clearUnlockListener()
          void ctx.resume().then(() => begin()).catch(() => {
            this.playHtmlFallback(sceneId, startSec, callbacks, true, token)
          })
        }
        window.addEventListener('pointerdown', retryOnGesture, { capture: true, once: true })
        window.addEventListener('keydown', retryOnGesture, { capture: true, once: true })
        this.unlockCleanup = () => {
          window.removeEventListener('pointerdown', retryOnGesture, { capture: true })
          window.removeEventListener('keydown', retryOnGesture, { capture: true })
        }
      })
  }

  private playHtmlFallback(
    sceneId: number,
    startSec: number,
    callbacks: StoryPlaybackCallbacks,
    forcePlay: boolean,
    token: number,
  ): void {
    if (token !== this.token) return
    const audio = this.fallbackPlayer ?? new Audio()
    this.fallbackPlayer = audio
    audio.src = `/audio/story/scene${sceneId}.mp3`
    audio.preload = 'auto'
    audio.volume = 1
    audio.muted = false

    const applyStartOffset = () => {
      if (startSec > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.min(startSec, Math.max(0, audio.duration - 0.1))
      }
    }

    const syncLoop = () => {
      if (token !== this.token || this.fallbackPlayer !== audio) return
      callbacks.onTime?.(audio.currentTime)
      if (!audio.paused && !audio.ended) {
        this.raf = requestAnimationFrame(syncLoop)
      }
    }

    audio.addEventListener(
      'error',
      () => {
        if (token !== this.token) return
        this.clearUnlockListener()
        soundEngine.duckBgm(false)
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
      callbacks.onEnded?.()
    }

    const attemptPlay = () => {
      if (token !== this.token) return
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
          callbacks.onAudioFailed?.()
        })
    }

    attemptPlay()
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
    const ctx = soundEngine.getContext()
    if (!ctx) {
      this.playHtmlFallback(sceneId, startSec, callbacks, forcePlay, token)
      return
    }

    if (ctx.state === 'suspended') {
      void ctx.resume()
    }

    void this.loadBuffer(ctx, sceneId).then((buffer) => {
      if (token !== this.token) return
      if (buffer) {
        this.startBufferPlayback(ctx, sceneId, buffer, startSec, callbacks, token)
      } else {
        this.playHtmlFallback(sceneId, startSec, callbacks, forcePlay, token)
      }
    })
  }
}

export const storySoundscape = new StorySoundscape()
