// Synthesized countdown beeps and shutter click (no audio assets), plus vibration.
let audioCtx = null

function getAudio() {
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  try {
    if (!audioCtx) audioCtx = new Ctor()
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
    return audioCtx
  } catch {
    return null
  }
}

function beep(ctx, freq, duration, gain = 0.14) {
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const vol = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, t)
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.012)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(vol)
  vol.connect(ctx.destination)
  osc.start(t)
  osc.stop(t + duration + 0.02)
}

function click(ctx, delay, gain) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.05))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2
  }
  const src = ctx.createBufferSource()
  const band = ctx.createBiquadFilter()
  const vol = ctx.createGain()
  src.buffer = buffer
  band.type = 'bandpass'
  band.frequency.value = 2400
  band.Q.value = 0.9
  vol.gain.value = gain
  src.connect(band)
  band.connect(vol)
  vol.connect(ctx.destination)
  src.start(ctx.currentTime + delay)
}

function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Vibration is optional; some browsers throw when it is blocked.
  }
}

const SHUTTER_VIBRATION = [18, 40, 28]

// Call from a tap handler: the AudioContext must be created inside a user gesture.
export function playTick(n, { sound = true, haptics = true } = {}) {
  if (sound) {
    const ctx = getAudio()
    if (ctx) beep(ctx, n === 1 ? 1046 : 880, n === 1 ? 0.18 : 0.09)
  }
  if (haptics) vibrate(12)
}

export function playShutter({ sound = true, haptics = true } = {}) {
  if (sound) {
    const ctx = getAudio()
    if (ctx) {
      click(ctx, 0, 0.22)
      click(ctx, 0.055, 0.11)
    }
  }
  if (haptics) vibrate(SHUTTER_VIBRATION)
}
