import { afterEach, expect, it, vi } from 'vitest'
import { AudioManager } from '../../src/audio/AudioManager'
import { myinstants } from '../../src/providers/myinstants'
import type { PlaybackDescriptor, Sound } from '../../src/providers/types'

class Media extends EventTarget {
  pause() {}
  load() {}
  removeAttribute() {}
  play = vi.fn()
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('expires delayed media, releases stale descriptors, and preserves a replacement', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('Audio', Media)
  const sound: Sound = { ref: { provider: 'fixture', id: 'abc' }, title: 'Test' }
  const first = Promise.withResolvers<PlaybackDescriptor>()
  const release = vi.fn()
  const getPlayback = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValue({ url: 'blob:second', release })
  const audio = new AudioManager({ ...myinstants, enabled: true, getPlayback }, vi.fn())
  const stale = audio.play(sound)
  await audio.play(sound)
  first.resolve({ url: 'blob:first', release })
  await stale
  expect(release).toHaveBeenCalledTimes(1)
  expect(audio.state('abc')).toBe('loading')
  vi.advanceTimersByTime(12000)
  expect(audio.state('abc')).toBe('error')
  expect(release).toHaveBeenCalledTimes(2)
})
