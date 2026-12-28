import type { Sound, SoundProvider, PlaybackDescriptor } from '../providers/types'
import { defaults, type Preferences } from '../storage/store'

type Channel = {
  sound: Sound
  request: AbortController
  audio: HTMLAudioElement
  state: 'loading' | 'playing'
  descriptor?: PlaybackDescriptor
  timeout?: number
}
export type State = Channel['state'] | 'idle' | 'error'

export class AudioManager {
  private channels = new Map<string, Channel>()
  private errors = new Set<string>()
  private prefs = defaults

  constructor(
    private provider: SoundProvider,
    private render: () => void,
  ) {}

  get active() {
    return Array.from(this.channels.values())
  }
  state(id: string): State {
    return this.channels.get(id)?.state ?? (this.errors.has(id) ? 'error' : 'idle')
  }

  private apply(audio: HTMLAudioElement) {
    audio.volume = this.prefs.volume
    audio.muted = this.prefs.muted || this.prefs.volume === 0
  }

  configure(prefs: Preferences) {
    this.prefs = prefs
    for (const { audio } of this.active) this.apply(audio)
  }

  private dispose(id: string) {
    const channel = this.channels.get(id)
    if (!channel) return
    this.channels.delete(id)
    clearTimeout(channel.timeout)
    channel.request.abort()
    const { audio } = channel
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    channel.descriptor?.release()
  }

  stopAll() {
    for (const id of this.channels.keys()) this.dispose(id)
    this.errors.clear()
    this.render()
  }

  async play(sound: Sound) {
    if (!this.provider.enabled || sound.unavailable) return
    const id = sound.ref.id
    this.dispose(id)
    this.errors.delete(id)
    if (this.channels.size >= 3) this.dispose(this.active[0].sound.ref.id)

    const audio = new Audio()
    const request = new AbortController()
    const { signal } = request
    const channel: Channel = { sound, request, audio, state: 'loading' }
    this.channels.set(id, channel)
    const finish = (failed: boolean) => {
      if (signal.aborted) return
      this.dispose(id)
      if (failed) this.errors.add(id)
      this.render()
    }
    channel.timeout = window.setTimeout(() => finish(true), 12000)
    audio.addEventListener(
      'playing',
      () => {
        clearTimeout(channel.timeout)
        channel.state = 'playing'
        this.render()
      },
      { signal },
    )
    audio.addEventListener('ended', () => finish(false), { signal })
    audio.addEventListener('error', () => finish(true), { signal })
    this.render()
    try {
      const result = this.provider.getPlayback(sound.ref, signal)
      const descriptor = result instanceof Promise ? await result : result
      if (signal.aborted) return descriptor.release()
      channel.descriptor = descriptor
      this.apply(audio)
      audio.src = descriptor.url
      await audio.play()
    } catch {
      finish(true)
    }
  }
}
