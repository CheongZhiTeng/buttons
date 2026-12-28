import type { SoundProvider } from './types'

function blocked(): never {
  throw new Error('Myinstants access awaits authorisation.')
}

export const myinstants: SoundProvider = {
  name: 'myinstants',
  enabled: false,
  search: blocked,
  resolve: blocked,
  getPlayback: blocked,
}
