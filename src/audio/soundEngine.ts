// Web Audio API engine: plays /audio/bgm.mp3 through AnalyserNode (with synth fallback),
// supports BGM ducking during 3D Head speech, and generates futuristic UI SFX.

class SoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private bgmGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private freqData: Uint8Array<ArrayBuffer> | null = null
  private bgmEl: HTMLAudioElement | null = null
  private bgmRunning = false
  private synthFallbackActive = false
  private muted = true
  private noiseBuffer: AudioBuffer | null = null
  private staticBuzzStop: (() => void) | null = null

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer
    }
    const len = Math.floor(ctx.sampleRate * 0.06)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buf
    return buf
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null

      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0

      this.bgmGain = this.ctx.createGain()
      this.bgmGain.gain.value = 0.65

      this.sfxGain = this.ctx.createGain()
      this.sfxGain.gain.value = 0.85

      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 64
      this.analyser.smoothingTimeConstant = 0.82
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount))

      this.bgmGain.connect(this.masterGain)
      this.sfxGain.connect(this.masterGain)
      this.masterGain.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  public getContext(): AudioContext | null {
    return this.ensureContext()
  }

  public startBgm(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.bgmGain) return

    if (!this.bgmRunning) {
      this.bgmRunning = true

      const audio = new Audio('/audio/bgm.mp3')
      audio.loop = true
      audio.preload = 'auto'
      audio.crossOrigin = 'anonymous'
      this.bgmEl = audio

      try {
        const source = ctx.createMediaElementSource(audio)
        source.connect(this.bgmGain)
      } catch {
        // Fallback if media element source already attached
      }

      audio.addEventListener('error', () => {
        if (!this.synthFallbackActive) {
          this.startSynthFallback()
        }
      })

      void audio.play().catch(() => {
        if (this.ctx?.state === 'suspended') {
          void this.ctx.resume().then(() => {
            if (!this.muted && this.bgmEl && this.bgmEl.paused) {
              void this.bgmEl.play().catch(() => {})
            }
          })
        }
      })
    } else if (this.bgmEl && this.bgmEl.paused) {
      void this.bgmEl.play().catch(() => {})
    }

    this.setMuted(false)
  }

  public restartBgm(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.bgmGain) return

    if (!this.bgmRunning || !this.bgmEl) {
      if (!this.muted) {
        this.startBgm()
      }
      return
    }

    try {
      this.bgmEl.currentTime = 0
    } catch {
      // Ignore seek before metadata loaded
    }
    if (!this.muted && this.bgmEl.paused) {
      void this.bgmEl.play().catch(() => {})
    }
  }

  private startSynthFallback(): void {
    const ctx = this.ctx
    if (!ctx || !this.bgmGain || this.synthFallbackActive) return
    this.synthFallbackActive = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    filter.Q.value = 2.2

    ;[55, 82.41, 110, 164.81].forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.value = freq
      g.gain.value = idx === 0 ? 0.3 : 0.14 / idx
      osc.connect(g)
      g.connect(filter)
      osc.start()
    })

    filter.connect(this.bgmGain)
  }

  public duckBgm(speaking: boolean): void {
    const ctx = this.ctx
    if (!ctx || !this.bgmGain) return
    const now = ctx.currentTime
    this.bgmGain.gain.cancelScheduledValues(now)
    this.bgmGain.gain.setTargetAtTime(speaking ? 0.22 : 0.65, now, 0.22)
  }

  public setMuted(mute: boolean): void {
    this.muted = mute
    if (mute) {
      this.stopStaticBuzz()
    }
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    if (!mute && this.bgmEl && this.bgmEl.paused) {
      void this.bgmEl.play().catch(() => {})
    }

    const now = ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.9, now, 0.2)
  }

  public isMuted(): boolean {
    return this.muted
  }

  public toggle(): boolean {
    if (!this.bgmRunning) {
      this.startBgm()
      return true
    }
    const nextMuted = !this.muted
    this.setMuted(nextMuted)
    return !nextMuted
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser
  }

  public getFrequencyData(): Uint8Array<ArrayBuffer> | null {
    if (!this.analyser || !this.freqData || this.muted) return null
    this.analyser.getByteFrequencyData(this.freqData)
    return this.freqData
  }

  public playHover(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    // Subtle precision micro-tick (no cheesy synth whistle)
    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(3600, now)
    bp.Q.setValueAtTime(1.8, now)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.04, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.014)

    noise.connect(bp)
    bp.connect(g)
    g.connect(this.sfxGain)
    noise.start(now)
    noise.stop(now + 0.016)
  }

  public playClick(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    // 1) Crisp physical mouse micro-switch leaf "click" (~10ms high transient)
    const leaf = ctx.createBufferSource()
    leaf.buffer = this.getNoiseBuffer(ctx)
    const leafBp = ctx.createBiquadFilter()
    leafBp.type = 'bandpass'
    leafBp.frequency.setValueAtTime(4200, now)
    leafBp.Q.setValueAtTime(0.85, now)
    const leafGain = ctx.createGain()
    leafGain.gain.setValueAtTime(0.58, now)
    leafGain.gain.exponentialRampToValueAtTime(0.001, now + 0.011)
    leaf.connect(leafBp)
    leafBp.connect(leafGain)
    leafGain.connect(this.sfxGain)
    leaf.start(now)
    leaf.stop(now + 0.013)

    // 2) Chunky acoustic housing "chunk" resonance (~22ms mid-low body burst)
    const body = ctx.createBufferSource()
    body.buffer = this.getNoiseBuffer(ctx)
    const bodyBp = ctx.createBiquadFilter()
    bodyBp.type = 'bandpass'
    bodyBp.frequency.setValueAtTime(920, now)
    bodyBp.Q.setValueAtTime(1.15, now)
    const bodyGain = ctx.createGain()
    bodyGain.gain.setValueAtTime(0.68, now)
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022)
    body.connect(bodyBp)
    bodyBp.connect(bodyGain)
    bodyGain.connect(this.sfxGain)
    body.start(now)
    body.stop(now + 0.025)

    // 3) Tight sub-tactile desk knock (~16ms weighty thump, non-musical)
    const thock = ctx.createOscillator()
    const thockLp = ctx.createBiquadFilter()
    const thockGain = ctx.createGain()
    thock.type = 'triangle'
    thock.frequency.setValueAtTime(185, now)
    thock.frequency.exponentialRampToValueAtTime(75, now + 0.014)
    thockLp.type = 'lowpass'
    thockLp.frequency.setValueAtTime(520, now)
    thockGain.gain.setValueAtTime(0.42, now)
    thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018)
    thock.connect(thockLp)
    thockLp.connect(thockGain)
    thockGain.connect(this.sfxGain)
    thock.start(now)
    thock.stop(now + 0.021)
  }

  public playPortalOpen(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime
    ;[220, 330, 440, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq * 0.75, now + i * 0.06)
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + i * 0.06 + 0.45)
      g.gain.setValueAtTime(0.001, now + i * 0.06)
      g.gain.linearRampToValueAtTime(0.11, now + i * 0.06 + 0.08)
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.65)
      osc.connect(g)
      g.connect(this.sfxGain!)
      osc.start(now + i * 0.06)
      osc.stop(now + i * 0.06 + 0.7)
    })
  }

  public playTemporalConnect(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    // Deep sub-bass carrier rise locking into 2126
    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(52, now)
    sub.frequency.exponentialRampToValueAtTime(118, now + 1.15)
    sub.frequency.exponentialRampToValueAtTime(64, now + 1.48)
    subGain.gain.setValueAtTime(0.001, now)
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.18)
    subGain.gain.linearRampToValueAtTime(0.22, now + 1.25)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.58)
    sub.connect(subGain)
    subGain.connect(this.sfxGain)
    sub.start(now)
    sub.stop(now + 1.62)

    // Shimmering harmonic relay lock sweep + final 2126 lock ping
    ;[240, 360, 540, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      const t0 = now + i * 0.24
      osc.type = i === 3 ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(freq * 0.88, t0)
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.26)
      g.gain.setValueAtTime(0.001, t0)
      g.gain.linearRampToValueAtTime(i === 3 ? 0.14 : 0.075, t0 + 0.04)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + (i === 3 ? 0.55 : 0.34))
      osc.connect(g)
      g.connect(this.sfxGain!)
      osc.start(t0)
      osc.stop(t0 + 0.58)
    })
  }

  public startStaticBuzz(): void {
    if (this.muted || this.staticBuzzStop) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    // 1.5s continuous analog RF white-noise + micro-crackle static loop ("zzzzzz")
    const len = Math.floor(ctx.sampleRate * 1.5)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      const impulse = Math.random() < 0.007 ? (Math.random() * 2 - 1) * 1.45 : (Math.random() * 2 - 1) * 0.6
      ch[i] = Math.max(-1, Math.min(1, impulse))
    }

    const noiseSrc = ctx.createBufferSource()
    noiseSrc.buffer = buf
    noiseSrc.loop = true

    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.setValueAtTime(220, now)

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1950, now)
    bp.Q.setValueAtTime(0.65, now)

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.14, now)

    // Subtle 58Hz electrical RF mains buzz blended with static hiss
    const buzzOsc = ctx.createOscillator()
    buzzOsc.type = 'sawtooth'
    buzzOsc.frequency.setValueAtTime(58, now)

    const buzzBp = ctx.createBiquadFilter()
    buzzBp.type = 'bandpass'
    buzzBp.frequency.setValueAtTime(240, now)
    buzzBp.Q.setValueAtTime(1.3, now)

    const buzzGain = ctx.createGain()
    buzzGain.gain.setValueAtTime(0.05, now)

    const masterBuzz = ctx.createGain()
    masterBuzz.gain.setValueAtTime(0.001, now)
    masterBuzz.gain.linearRampToValueAtTime(1, now + 0.06)

    noiseSrc.connect(hp)
    hp.connect(bp)
    bp.connect(noiseGain)
    noiseGain.connect(masterBuzz)

    buzzOsc.connect(buzzBp)
    buzzBp.connect(buzzGain)
    buzzGain.connect(masterBuzz)

    masterBuzz.connect(this.sfxGain)
    noiseSrc.start(now)
    buzzOsc.start(now)

    let stopped = false
    this.staticBuzzStop = () => {
      if (stopped) return
      stopped = true
      const t = ctx.currentTime
      masterBuzz.gain.cancelScheduledValues(t)
      masterBuzz.gain.setValueAtTime(masterBuzz.gain.value, t)
      masterBuzz.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
      window.setTimeout(() => {
        try {
          noiseSrc.stop()
          buzzOsc.stop()
          noiseSrc.disconnect()
          buzzOsc.disconnect()
          masterBuzz.disconnect()
        } catch {
          // Ignore already-stopped nodes
        }
      }, 65)
    }
  }

  public stopStaticBuzz(): void {
    if (!this.staticBuzzStop) return
    this.staticBuzzStop()
    this.staticBuzzStop = null
  }

  public dispose(): void {
    this.stopStaticBuzz()
    if (this.bgmEl) {
      this.bgmEl.pause()
      this.bgmEl = null
    }
  }
}

export const soundEngine = new SoundEngine()
