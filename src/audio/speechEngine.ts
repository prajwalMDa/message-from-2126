import { soundEngine } from './soundEngine'
import type { BotId } from '../data/transmissions'

// Hybrid Speech Engine:
// 1) Checks /audio/speech/<clipId>.mp3 first (works automatically if studio voice MP3s are dropped in)
// 2) Falls back cleanly to tuned browser speechSynthesis (male/female voice selection + prosody)
// 3) Emits real-time speakingEnergy (0..1) for 3D Hologram rim-glow & jaw animation + ducks BGM.

type EnergyListener = (energy: number, speaking: boolean, botId: BotId | null) => void

class SpeechEngine {
  private listeners = new Set<EnergyListener>()
  private activeBot: BotId | null = null
  private speaking = false
  private currentAudio: HTMLAudioElement | null = null
  private currentSource: AudioBufferSourceNode | null = null
  private bufferCache = new Map<string, AudioBuffer>()
  private speechAnalyser: AnalyserNode | null = null
  private speechGain: GainNode | null = null
  private bassShelf: BiquadFilterNode | null = null
  private presencePeak: BiquadFilterNode | null = null
  private speechFreqData: Uint8Array<ArrayBuffer> | null = null
  private synthRaf = 0
  private lastBoundaryBoost = 0
  private stopToken = 0

  private ensureSpeechGraph(ctx: AudioContext): {
    input: AudioNode
    analyser: AnalyserNode
    gain: GainNode
    freqData: Uint8Array<ArrayBuffer>
  } {
    if (
      this.bassShelf &&
      this.presencePeak &&
      this.speechAnalyser &&
      this.speechGain &&
      this.speechFreqData
    ) {
      return {
        input: this.bassShelf,
        analyser: this.speechAnalyser,
        gain: this.speechGain,
        freqData: this.speechFreqData,
      }
    }

    // Studio vocal chain: warm high-bass chest boost + crisp 3.2kHz presence + live FFT analyser
    const bassShelf = ctx.createBiquadFilter()
    bassShelf.type = 'lowshelf'
    bassShelf.frequency.value = 120
    bassShelf.gain.value = 3.6

    const presencePeak = ctx.createBiquadFilter()
    presencePeak.type = 'peaking'
    presencePeak.frequency.value = 3200
    presencePeak.Q.value = 1.0
    presencePeak.gain.value = 1.8

    const analyser = ctx.createAnalyser()
    analyser.fftSize = 128
    analyser.smoothingTimeConstant = 0.62

    const gain = ctx.createGain()
    gain.gain.value = soundEngine.isMuted() ? 0 : 1.05

    bassShelf.connect(presencePeak)
    presencePeak.connect(analyser)
    analyser.connect(gain)
    gain.connect(ctx.destination)

    this.bassShelf = bassShelf
    this.presencePeak = presencePeak
    this.speechAnalyser = analyser
    this.speechGain = gain
    this.speechFreqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))

    return {
      input: bassShelf,
      analyser,
      gain,
      freqData: this.speechFreqData,
    }
  }

  public subscribe(listener: EnergyListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  public preloadClips(clipIds: string[]): void {
    const ctx = soundEngine.getContext()
    if (!ctx) return
    for (const clipId of clipIds) {
      if (this.bufferCache.has(clipId)) continue
      void fetch(`/audio/speech/${clipId}.mp3`)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((raw) => (raw ? ctx.decodeAudioData(raw) : null))
        .then((decoded) => {
          if (decoded) this.bufferCache.set(clipId, decoded)
        })
        .catch(() => {})
    }
  }

  private emit(energy: number): void {
    this.listeners.forEach((fn) => fn(energy, this.speaking, this.activeBot))
  }

  private pickVoice(botId: BotId): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
    const voices = window.speechSynthesis.getVoices()
    if (!voices.length) return null

    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
    const pool = english.length ? english : voices

    if (botId === 'vector') {
      return (
        pool.find((v) =>
          /david|daniel|mark|george|alex|guy|ryan|male/i.test(v.name),
        ) ?? pool[0]
      )
    }

    return (
      pool.find((v) =>
        /zira|samantha|aria|jenny|libby|sonia|victoria|karen|female|natural/i.test(v.name),
      ) ??
      pool[1] ??
      pool[0]
    )
  }

  public stop(): void {
    this.stopToken++
    this.speaking = false
    this.activeBot = null
    cancelAnimationFrame(this.synthRaf)

    if (this.currentSource) {
      try {
        this.currentSource.onended = null
        this.currentSource.stop()
        this.currentSource.disconnect()
      } catch {
        // Ignore already-stopped source
      }
      this.currentSource = null
    }

    if (this.currentAudio) {
      this.currentAudio.pause()
      this.currentAudio.src = ''
      this.currentAudio = null
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }

    soundEngine.duckBgm(false)
    this.emit(0)
  }

  public speak(botId: BotId, text: string, optionalClipId?: string): void {
    this.stop()
    const token = this.stopToken
    this.speaking = true
    this.activeBot = botId
    soundEngine.duckBgm(true)

    if (optionalClipId) {
      void this.tryMp3First(botId, text, optionalClipId, token)
    } else {
      this.runSpeechSynthesis(botId, text, token)
    }
  }

  private async tryMp3First(
    botId: BotId,
    text: string,
    clipId: string,
    token: number,
  ): Promise<void> {
    const ctx = soundEngine.getContext()
    if (!ctx) {
      this.playHtmlAudioFallback(botId, text, clipId, token)
      return
    }

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      let decoded = this.bufferCache.get(clipId)
      if (!decoded) {
        const res = await fetch(`/audio/speech/${clipId}.mp3`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const raw = await res.arrayBuffer()
        if (token !== this.stopToken) return
        decoded = await ctx.decodeAudioData(raw)
        this.bufferCache.set(clipId, decoded)
      }

      if (token !== this.stopToken || !this.speaking) return

      const graph = this.ensureSpeechGraph(ctx)
      const isHoverReveal = clipId.endsWith('-hover')
      // Shape subtle live bass emphasis per messenger (deep revealing chest weight on hover cards)
      if (this.bassShelf) {
        const bassGain = isHoverReveal
          ? botId === 'vector'
            ? 5.6
            : 3.8
          : botId === 'vector'
            ? 4.2
            : 2.6
        this.bassShelf.gain.setTargetAtTime(bassGain, ctx.currentTime, 0.03)
      }

      const source = ctx.createBufferSource()
      source.buffer = decoded
      source.connect(graph.input)
      this.currentSource = source

      source.onended = () => {
        if (token !== this.stopToken) return
        this.currentSource = null
        this.speaking = false
        cancelAnimationFrame(this.synthRaf)
        soundEngine.duckBgm(false)
        this.emit(0)
      }

      const pump = () => {
        if (token !== this.stopToken || !this.speaking) return
        if (this.speechGain) {
          const targetGain = soundEngine.isMuted() ? 0 : 1.05
          this.speechGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.04)
        }
        graph.analyser.getByteFrequencyData(graph.freqData)
        // Focus bins 1..8 (~85Hz–1.2kHz fundamental vowel power) for tight syllable jaw sync
        let sum = 0
        for (let i = 1; i <= 8; i++) sum += graph.freqData[i]
        const energy = Math.min(1, sum / (8 * 140))
        this.emit(energy)
        this.synthRaf = requestAnimationFrame(pump)
      }

      source.start(0)
      this.synthRaf = requestAnimationFrame(pump)
    } catch {
      if (token !== this.stopToken) return
      this.runSpeechSynthesis(botId, text, token)
    }
  }

  private playHtmlAudioFallback(botId: BotId, text: string, clipId: string, token: number): void {
    const audio = new Audio(`/audio/speech/${clipId}.mp3`)
    this.currentAudio = audio
    let fallbackTriggered = false
    const fallback = () => {
      if (fallbackTriggered || token !== this.stopToken) return
      fallbackTriggered = true
      this.currentAudio = null
      this.runSpeechSynthesis(botId, text, token)
    }
    audio.addEventListener('error', fallback, { once: true })
    audio.addEventListener(
      'canplaythrough',
      () => {
        if (token !== this.stopToken || fallbackTriggered) return
        this.startEnvelopeLoop(token)
        void audio.play().catch(fallback)
      },
      { once: true },
    )
    audio.addEventListener(
      'ended',
      () => {
        if (token !== this.stopToken) return
        this.speaking = false
        cancelAnimationFrame(this.synthRaf)
        soundEngine.duckBgm(false)
        this.emit(0)
      },
      { once: true },
    )
    audio.load()
  }

  private runSpeechSynthesis(botId: BotId, text: string, token: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.simulateTimedSpeech(text, token)
      return
    }

    const utter = new SpeechSynthesisUtterance(text)
    const voice = this.pickVoice(botId)
    if (voice) utter.voice = voice

    // Distinct vocal cadence for Direct Male vs Calm Warm Female
    if (botId === 'vector') {
      utter.pitch = 0.88
      utter.rate = 1.04
    } else {
      utter.pitch = 1.08
      utter.rate = 0.94
    }
    utter.volume = soundEngine.isMuted() ? 0 : 0.95

    utter.onboundary = () => {
      this.lastBoundaryBoost = performance.now()
    }

    utter.onend = () => {
      if (token !== this.stopToken) return
      this.speaking = false
      cancelAnimationFrame(this.synthRaf)
      soundEngine.duckBgm(false)
      this.emit(0)
    }

    utter.onerror = () => {
      if (token !== this.stopToken) return
      cancelAnimationFrame(this.synthRaf)
      this.simulateTimedSpeech(text, token)
    }

    this.startEnvelopeLoop(token)
    setTimeout(() => {
      if (token !== this.stopToken) return
      try {
        window.speechSynthesis.resume()
        window.speechSynthesis.speak(utter)
      } catch {
        this.simulateTimedSpeech(text, token)
      }
    }, 35)
  }

  private startEnvelopeLoop(token: number): void {
    const tick = (now: number) => {
      if (token !== this.stopToken || !this.speaking) return
      const msSinceWord = now - this.lastBoundaryBoost
      // Crisp syllable articulation locked to onboundary word events with organic rhythmic fallback
      const hasRecentBoundary = this.lastBoundaryBoost > 0 && msSinceWord < 360
      const wordAttack =
        msSinceWord < 220
          ? Math.sin((msSinceWord / 220) * Math.PI)
          : hasRecentBoundary
            ? 0.22
            : 0.45 + 0.55 * Math.abs(Math.sin(now * 0.0095))
      const cadence = 0.45 + 0.55 * Math.sin(now * 0.024)
      const syllabic = 0.14 + 0.86 * wordAttack * (0.4 + 0.6 * cadence)
      const energy = Math.min(1, syllabic)
      this.emit(energy)
      this.synthRaf = requestAnimationFrame(tick)
    }
    this.synthRaf = requestAnimationFrame(tick)
  }

  private simulateTimedSpeech(text: string, token: number): void {
    const duration = Math.max(2500, text.length * 52)
    const start = performance.now()
    const tick = (now: number) => {
      if (token !== this.stopToken) return
      if (now - start >= duration) {
        this.speaking = false
        soundEngine.duckBgm(false)
        this.emit(0)
        return
      }
      const energy = 0.35 + 0.5 * Math.abs(Math.sin(now * 0.015))
      this.emit(energy)
      this.synthRaf = requestAnimationFrame(tick)
    }
    this.synthRaf = requestAnimationFrame(tick)
  }
}

export const speechEngine = new SpeechEngine()
