import type { ProviderName, SoundReference } from '../providers/types'

export interface Preferences {
  volume: number
  muted: boolean
}
export const defaults: Preferences = { volume: 0.3, muted: false }
export const limit = 500

export function parseRefs(value: unknown, provider: ProviderName): SoundReference[] {
  if (!Array.isArray(value)) throw new Error('Invalid collection')
  const ids = new Set<string>()
  for (const item of value) {
    if (
      item?.provider === provider &&
      typeof item.id === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(item.id)
    )
      ids.add(item.id)
    if (ids.size === limit) break
  }
  return Array.from(ids, (id) => ({ provider, id }))
}

export function parsePrefs(value: Partial<Preferences>): Preferences {
  const { volume, muted } = value
  if (typeof volume !== 'number' || !(volume >= 0 && volume <= 1) || typeof muted !== 'boolean')
    throw new Error('Invalid settings')
  return { volume, muted }
}

export class Store {
  refs: SoundReference[] = []
  prefs = defaults
  private memory = new Set<string>()
  private favKey: string
  private prefsKey: string

  constructor(
    private provider: ProviderName,
    private update: (type: 'prefs' | 'refs') => void,
    private warn: (message: string) => void,
  ) {
    const prefix = provider === 'fixture' ? 'endfield.buttons.test.' : 'endfield.buttons.'
    this.favKey = prefix + 'favourites.v1'
    this.prefsKey = prefix + 'preferences.v1'
    this.read(this.favKey)
    this.read(this.prefsKey)
    window.addEventListener('storage', (event) => {
      if (event.storageArea !== localStorage) return
      if (!event.key || event.key === this.favKey) {
        this.read(this.favKey)
        this.update('refs')
      }
      if (!event.key || event.key === this.prefsKey) {
        this.read(this.prefsKey)
        this.update('prefs')
      }
    })
  }

  private fallback(key: string) {
    this.memory.add(key)
    this.warn('Browser storage is unavailable or incompatible. Changes will only last for this session.')
  }

  private read(key: string) {
    if (this.memory.has(key)) return
    try {
      const raw = localStorage.getItem(key)
      const parsed = raw === null ? undefined : JSON.parse(raw)
      if (raw !== null && parsed?.version !== 1) throw new Error('Unknown version')
      if (key === this.favKey) this.refs = parsed ? parseRefs(parsed.items, this.provider) : []
      else this.prefs = parsed ? parsePrefs(parsed) : defaults
    } catch {
      this.fallback(key)
    }
  }

  private write(key: string, data: object) {
    if (this.memory.has(key)) return
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, ...data }))
    } catch {
      this.fallback(key)
    }
  }

  setPrefs(prefs: Preferences) {
    this.prefs = parsePrefs(prefs)
    this.write(this.prefsKey, this.prefs)
    this.update('prefs')
  }

  has(id: string) {
    return this.refs.some((ref) => ref.id === id)
  }

  async toggle(ref: SoundReference) {
    const change = () => {
      this.read(this.favKey)
      if (this.has(ref.id)) this.refs = this.refs.filter((item) => item.id !== ref.id)
      else if (this.refs.length >= limit) return this.warn('Remove a favourite before adding another.')
      else this.refs.unshift({ provider: this.provider, id: ref.id })
      this.write(this.favKey, { items: this.refs })
      this.update('refs')
    }
    if (navigator.locks) {
      try {
        await navigator.locks.request(this.favKey, change)
        return
      } catch (error) {
        if (!(error instanceof DOMException)) throw error
      }
    }
    change()
  }
}
