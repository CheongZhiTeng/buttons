import type { SoundProvider, Sound } from '../../src/providers/types'

// Deterministic envelopes drive both the static thumbnails and the PCM test signals.
const names = [
  'Pulse Drive',
  'Echo Scan',
  'Ion Burst',
  'Soft Landing',
  'Phase Shift',
  'Signal Lost',
  'Steel Click',
  'Reactor Core',
  'Air Lock',
  'Data Stream',
  'Deep Impact',
  'Power Up',
  'Orbit Sweep',
  'Static Field',
  'Crystal Ping',
  'Relay Switch',
  'Low Pressure',
  'Beacon',
  'Drone Pass',
  'Short Circuit',
  'Cargo Lift',
  'Spark',
  'Beam Trace',
  'Wind Tunnel',
  'Return Signal',
  'Shutdown',
]

function envelope(seed: number) {
  let random = seed
  const next = () => (random = (random * 16807) % 2147483647) / 2147483647
  const pulses = Array.from({ length: 2 + (seed % 5) }, () => ({
    at: next() * 0.8 + 0.1,
    width: 0.035 + next() * 0.17,
  }))
  const levels = Array.from({ length: 57 }, (_, i) => {
    const x = i / 56
    const value = pulses.reduce(
      (total, pulse) => total + Math.exp(-(((x - pulse.at) / pulse.width) ** 2)),
      0.12,
    )
    return value * (0.28 + next() * 0.72)
  })
  return levels.map((n) => n / Math.max(...levels))
}

const signals = names.map((title, index) => ({
  ref: { provider: 'fixture' as const, id: String(index) },
  title,
  peaks: envelope((index + 1) * 13731),
  duration: 1 + ((index * 7 + 2) % 5),
  category: ['Pulse', 'Sweep', 'Impact', 'Noise', 'Chime'][index % 5],
}))

function renderSignal(sound: (typeof signals)[number]) {
  const rate = 16000
  const count = rate * sound.duration
  const buffer = new ArrayBuffer(44 + count * 2)
  const wav = new DataView(buffer)
  const tag = (offset: number, value: string) =>
    Array.from(value).forEach((c, i) => wav.setUint8(offset + i, c.charCodeAt(0)))
  tag(0, 'RIFF')
  wav.setUint32(4, 36 + count * 2, true)
  tag(8, 'WAVEfmt ')
  wav.setUint32(16, 16, true)
  wav.setUint16(20, 1, true)
  wav.setUint16(22, 1, true)
  wav.setUint32(24, rate, true)
  wav.setUint32(28, rate * 2, true)
  wav.setUint16(32, 2, true)
  wav.setUint16(34, 16, true)
  tag(36, 'data')
  wav.setUint32(40, count * 2, true)
  const index = Number(sound.ref.id)
  const hz = 120 + index * 17
  let noise = 0
  for (let i = 0; i < count; i++) {
    const t = i / rate
    const bin = (i / count) * (sound.peaks.length - 1)
    const k = Math.floor(bin)
    const level = sound.peaks[k] + (sound.peaks[k + 1] - sound.peaks[k]) * (bin - k)
    const phase = t * 2 * Math.PI * hz
    noise = noise * 0.85 + (Math.random() - 0.5) * 0.3
    const wave = [
      Math.sin(phase) * Math.cos(t * 14),
      Math.sin(phase * (0.6 + t / sound.duration)),
      Math.sin(phase * 0.4 + 60 * (1 - Math.exp(-12 * t))) + noise,
      noise * 2,
      (Math.sin(phase) + Math.sin(phase * 2.41)) * 0.5,
    ][index % 5]
    const ramp = Math.min(1, i / 320, (count - i) / 1200)
    wav.setInt16(44 + 2 * i, wave * ramp * level * 8000, true)
  }
  const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
  return { url, release: () => URL.revokeObjectURL(url) }
}

export const fixture: SoundProvider = {
  name: 'fixture',
  enabled: true,
  async search(query, cursor, signal) {
    await new Promise((resolve) => setTimeout(resolve, 120))
    signal.throwIfAborted()
    const results = signals.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()))
    const start = Number(cursor ?? 0)
    const end = start + 24
    return {
      items: results.slice(start, end),
      nextCursor: end < results.length ? String(end) : undefined,
    }
  },
  async resolve(refs, signal) {
    signal.throwIfAborted()
    return refs.map(({ id }) => signals[Number(id)]).filter(Boolean) as Sound[]
  },
  getPlayback(ref) {
    return renderSignal(signals[Number(ref.id)])
  },
}
