export type ProviderName = 'fixture' | 'myinstants'
export interface SoundReference {
  provider: ProviderName
  id: string
}
export interface Sound {
  ref: SoundReference
  title: string
  duration?: number
  peaks?: number[]
  category?: string
  uploader?: string
  sourceUrl?: string
  unavailable?: boolean
}
export interface SoundPage {
  items: Sound[]
  nextCursor?: string
}
export interface PlaybackDescriptor {
  url: string
  release: () => void
}
export interface SoundProvider {
  name: ProviderName
  enabled: boolean
  search(query: string, cursor: string | undefined, signal: AbortSignal): Promise<SoundPage>
  resolve(refs: SoundReference[], signal: AbortSignal): Promise<Sound[]>
  getPlayback(ref: SoundReference, signal: AbortSignal): PlaybackDescriptor | Promise<PlaybackDescriptor>
}

export function sourceLink(value?: string) {
  if (!value || !URL.canParse(value)) return
  const url = new URL(value)
  if (url.origin === 'https://www.myinstants.com' && !url.username && !url.password) return url.href
}
