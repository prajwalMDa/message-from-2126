// Synthesized Web Audio mechanical key-click SFX for DECODE typed text and passkey inputs.
// Strictly non-vocal (crisp switch transient + keycap knock + subtle relay tones).

let audioCtx: AudioContext | null = null
let cachedNoiseBuffer: AudioBuffer | null = null
let lastClickMs = 0

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    audioCtx = new AudioCtx()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer
  }
  const length = Math.floor(ctx.sampleRate * 0.045)
  const buf = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < length; i++) {
    // Exponentially shaped crisp impulse-biased white noise for authentic switch snap
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008))
  }
  cachedNoiseBuffer = buf
  return buf
}

export function playSoftTypeClick(muted: boolean): void {
  if (muted) return
  const nowMs = performance.now()
  if (nowMs - lastClickMs < 46) return
  lastClickMs = nowMs

  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  const noiseBuf = getNoiseBuffer(ctx)

  // 1) Smooth damped linear-switch body thock (warm 460–620 Hz bandpass, no harsh treble)
  const body = ctx.createBufferSource()
  body.buffer = noiseBuf
  const bodyFilter = ctx.createBiquadFilter()
  bodyFilter.type = 'bandpass'
  bodyFilter.frequency.setValueAtTime(460 + Math.random() * 140, now)
  bodyFilter.Q.setValueAtTime(0.95, now)
  const bodyGain = ctx.createGain()
  bodyGain.gain.setValueAtTime(0.16, now)
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024)

  body.connect(bodyFilter)
  bodyFilter.connect(bodyGain)
  bodyGain.connect(ctx.destination)
  body.start(now)
  body.stop(now + 0.026)

  // 2) Soft low-end keycap desk thump (smooth 170 -> 82 Hz rounded sine drop)
  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(165 + Math.random() * 24, now)
  thump.frequency.exponentialRampToValueAtTime(80, now + 0.022)
  const thumpGain = ctx.createGain()
  thumpGain.gain.setValueAtTime(0.085, now)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024)

  thump.connect(thumpGain)
  thumpGain.connect(ctx.destination)
  thump.start(now)
  thump.stop(now + 0.026)
}

export function playParityMismatchTone(muted: boolean): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(980, now)
  filter.Q.setValueAtTime(2.0, now)
  filter.connect(ctx.destination)

  // Double-stutter security rejection buzz ("bzzt-bzzt")
  ;[0, 0.13].forEach((offset, idx) => {
    const t = now + offset
    const oscA = ctx.createOscillator()
    const oscB = ctx.createOscillator()
    const gain = ctx.createGain()

    oscA.type = 'sawtooth'
    oscB.type = 'square'
    const base = idx === 0 ? 158 : 124
    oscA.frequency.setValueAtTime(base, t)
    oscA.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.095)
    oscB.frequency.setValueAtTime(base * 1.04, t)
    oscB.frequency.exponentialRampToValueAtTime(base * 0.7, t + 0.095)

    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.14, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.105)

    oscA.connect(gain)
    oscB.connect(gain)
    gain.connect(filter)

    oscA.start(t)
    oscB.start(t)
    oscA.stop(t + 0.11)
    oscB.stop(t + 0.11)
  })
}

export function playUnlockTone(muted: boolean): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  ;[520, 780, 1040].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = now + i * 0.065
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.08, t)
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.24)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.26)
  })
}

export function playRelayPulse(muted: boolean): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  ;[660, 880].forEach((freq, i) => {
    const t = now + i * 0.055
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.032, t)
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.1)
  })
}

let activeDecryptStop: (() => void) | null = null

export function stopDecryptSequenceAudio(): void {
  if (activeDecryptStop) {
    activeDecryptStop()
    activeDecryptStop = null
  }
}

// Synthesizes a 2.5s sci-fi orbital lock decryption sweep + accelerating tumbler engagement ticks
export function playDecryptSequenceAudio(muted: boolean, durationMs = 2500): void {
  stopDecryptSequenceAudio()
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return

  const dur = Math.max(0.6, durationMs / 1000)
  const now = ctx.currentTime
  const master = ctx.createGain()
  master.gain.setValueAtTime(0.001, now)
  master.gain.linearRampToValueAtTime(0.22, now + 0.14)
  master.gain.setValueAtTime(0.22, now + dur - 0.18)
  master.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.08)
  master.connect(ctx.destination)

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(220, now)
  filter.frequency.exponentialRampToValueAtTime(1950, now + dur)
  filter.Q.setValueAtTime(2.6, now)
  filter.connect(master)

  // Rising dual orbital lock turbine hum
  const oscA = ctx.createOscillator()
  oscA.type = 'sawtooth'
  oscA.frequency.setValueAtTime(98, now)
  oscA.frequency.exponentialRampToValueAtTime(248, now + dur)
  const gainA = ctx.createGain()
  gainA.gain.setValueAtTime(0.16, now)
  oscA.connect(gainA)
  gainA.connect(filter)

  const oscB = ctx.createOscillator()
  oscB.type = 'triangle'
  oscB.frequency.setValueAtTime(147, now)
  oscB.frequency.exponentialRampToValueAtTime(372, now + dur)
  const gainB = ctx.createGain()
  gainB.gain.setValueAtTime(0.22, now)
  oscB.connect(gainB)
  gainB.connect(filter)

  oscA.start(now)
  oscB.start(now)
  oscA.stop(now + dur + 0.1)
  oscB.stop(now + dur + 0.1)

  // Sequential orbital tumbler lock pings accelerating toward alignment
  const tickOffsets = [0.16, 0.42, 0.68, 0.94, 1.18, 1.4, 1.6, 1.78, 1.94, 2.08, 2.2, 2.31, 2.4]
  const scheduledOscs: OscillatorNode[] = [oscA, oscB]

  tickOffsets.forEach((offset, idx) => {
    if (offset >= dur) return
    const t = now + offset
    const ping = ctx.createOscillator()
    const pingGain = ctx.createGain()
    const freq = 540 + idx * 72

    ping.type = 'sine'
    ping.frequency.setValueAtTime(freq, t)
    ping.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.045)

    pingGain.gain.setValueAtTime(0.08, t)
    pingGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065)

    ping.connect(pingGain)
    pingGain.connect(master)
    ping.start(t)
    ping.stop(t + 0.07)
    scheduledOscs.push(ping)
  })

  activeDecryptStop = () => {
    try {
      master.disconnect()
      scheduledOscs.forEach((o) => {
        try {
          o.stop()
        } catch {
          // Ignore already stopped oscillator
        }
      })
    } catch {
      // Ignore cleanup errors
    }
  }
}
