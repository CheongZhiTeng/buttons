import './styles/layout.css'
import './styles/switch.css'
import { AudioManager } from './audio/AudioManager'
import { SoundButton } from './components/SoundButton'
import { icon, setupIcons } from './components/icons'
import { Store } from './storage/store'
import { myinstants } from './providers/myinstants'
import type { Sound, SoundPage, SoundProvider } from './providers/types'

const provider: SoundProvider = import.meta.env.DEV
  ? (await import('../tests/fixtures/signals')).fixture
  : myinstants

const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const search = get<HTMLInputElement>('input[type=search]')
const grid = get('#grid')
const message = get('#message')
const more = get('#more')
const volume = get<HTMLInputElement>('input[type=range]')
const mute = get('#mute')
const dialog = get<HTMLDialogElement>('dialog')
const cards = new Map<string, SoundButton>()
const audio = new AudioManager(provider, renderAudio)
const store = new Store(
  provider.name,
  (type) => {
    if (type === 'prefs') renderVolume()
    else refreshSaved()
  },
  (warning) => (get('#notice').textContent = warning),
)

let favourites = false
let next: string | undefined
let current: AbortController | undefined
let debounce: number | undefined
let frame = 0

function animate() {
  cancelAnimationFrame(frame)
  if (document.hidden) return
  let running = false
  for (const channel of audio.active) {
    const media = channel.audio
    const card = cards.get(channel.sound.ref.id)
    if (card && channel.state === 'playing' && Number.isFinite(media.duration) && media.duration > 0) {
      card.position(media.currentTime / media.duration)
      running = true
    }
  }
  if (running) frame = requestAnimationFrame(animate)
}

function renderAudio() {
  let error = false
  for (const [id, card] of cards) {
    const state = audio.state(id)
    card.update(state)
    if (state === 'error') error = true
  }
  const channels = audio.active
  const status = get('#status span')
  const label = channels
    .map(({ sound, state }) => (state === 'playing' ? '' : 'Loading ') + sound.title)
    .join(', ')
  status.textContent =
    (error ? 'Playback failed. Press the switch to retry. ' : '') +
    (label || (error ? '' : 'Nothing playing'))
  status.title = status.textContent
  get('#status').classList.toggle('active', channels.length > 0)
  animate()
}

function renderVolume() {
  const { volume: level, muted } = store.prefs
  const percent = Math.round(level * 100)
  volume.value = String(percent)
  volume.style.setProperty('--level', percent + '%')
  get('#percent').textContent = percent + '%'
  mute.replaceChildren(icon(muted || !level ? 'mute' : 'volume'))
  mute.setAttribute('aria-pressed', String(muted))
  mute.title = muted ? 'Unmute' : 'Mute'
  audio.configure(store.prefs)
}

function refreshSaved() {
  get('#count').textContent = String(store.refs.length)
  for (const [id, card] of cards) card.favourite(store.has(id))
  if (favourites) {
    const focused = [...cards.values()].findIndex((c) => c.element.contains(document.activeElement))
    void load().then(() => {
      if (focused >= 0 && document.activeElement === document.body) {
        const remaining = [...cards.values()]
        if (remaining.length) remaining[Math.min(focused, remaining.length - 1)].focusStar()
        else search.focus()
      }
    })
  }
}

async function savedPage(query: string, signal: AbortSignal): Promise<SoundPage> {
  const refs = store.refs
  const resolved = new Map((await provider.resolve(refs, signal)).map((sound) => [sound.ref.id, sound]))
  const items = refs.map(
    (ref) => resolved.get(ref.id) ?? { ref, title: 'Unavailable sound', unavailable: true },
  )
  return { items: items.filter((item) => item.title.toLowerCase().includes(query.toLowerCase())) }
}

function clearCards() {
  grid.replaceChildren()
  cards.clear()
}

function addSound(sound: Sound) {
  if (cards.has(sound.ref.id)) return
  const card = new SoundButton(
    sound,
    () => void audio.play(sound),
    () => void store.toggle(sound.ref),
  )
  card.favourite(store.has(sound.ref.id))
  cards.set(sound.ref.id, card)
  grid.append(card.element)
}

function cancelSearch() {
  clearTimeout(debounce)
  current?.abort()
  grid.removeAttribute('aria-busy')
  more.hidden = true
  message.replaceChildren()
}

async function load(cursor?: string) {
  cancelSearch()
  if (!cursor) clearCards()
  if (!provider.enabled) {
    message.textContent = 'Sound discovery is unavailable pending Myinstants authorisation.'
    return
  }
  if (favourites && !store.refs.length) {
    message.textContent = 'No favourites yet. Tap the star on a sound to save it here.'
    return
  }
  const query = search.value.trim()
  current = new AbortController()
  const { signal } = current
  grid.setAttribute('aria-busy', 'true')
  const timer = window.setTimeout(() => {
    if (!signal.aborted) message.textContent = 'Loading sounds…'
  }, 180)
  try {
    const page = favourites
      ? await savedPage(query, signal)
      : await provider.search(query, cursor, signal)
    if (signal.aborted) return
    page.items.forEach(addSound)
    next = page.nextCursor
    more.hidden = !next
    message.textContent = cards.size ? '' : 'No sounds found. Try another search.'
    renderAudio()
  } catch {
    if (signal.aborted) return
    message.textContent = navigator.onLine
      ? 'Couldn’t load sounds.'
      : 'You’re offline. Check your connection.'
    const retry = document.createElement('button')
    retry.textContent = 'Try again'
    retry.onclick = () => void load(cursor)
    message.append(retry)
  } finally {
    clearTimeout(timer)
    if (!signal.aborted) grid.removeAttribute('aria-busy')
  }
}

function navigate() {
  favourites = location.hash === '#/favourites'
  const section = favourites ? 'Favourites' : 'Discover'
  get('h1').textContent = section
  document.title = section + ' · Project Buttons'
  get('#local').hidden = !favourites
  document.querySelectorAll<HTMLAnchorElement>('nav a').forEach((link) => {
    if (link.hash === '#/' + section.toLowerCase()) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  search.value = ''
  search.placeholder = favourites ? 'Search favourites…' : 'Search sounds…'
  window.scrollTo(0, 0)
  void load()
}

setupIcons()
const testing = provider.name === 'fixture'
get('#source').textContent = testing ? 'Synthetic test audio' : 'Source unavailable'
get('#explanation').textContent = testing
  ? 'Development test bench. These signals are generated locally to test playback and favourites. Myinstants access is pending.'
  : 'Sound discovery is unavailable pending Myinstants authorisation.'
get('#info').onclick = () => dialog.showModal()
get('dialog button').onclick = () => dialog.close()
search.disabled = !provider.enabled
search.oninput = () => {
  cancelSearch()
  debounce = window.setTimeout(() => void load(), 300)
}
more.onclick = () => void load(next)
mute.onclick = () => store.setPrefs({ ...store.prefs, muted: !store.prefs.muted })
volume.oninput = () => store.setPrefs({ volume: Number(volume.value) / 100, muted: false })
get('#stop').onclick = () => audio.stopAll()
const layouts = document.querySelectorAll<HTMLButtonElement>('.layout button')
layouts.forEach(
  (button) =>
    (button.onclick = () => {
      layouts.forEach((item) => item.setAttribute('aria-pressed', String(button === item)))
      grid.classList.toggle('list', button.dataset.icon === 'list')
    }),
)
window.addEventListener('hashchange', navigate)
document.addEventListener('visibilitychange', animate)
window.addEventListener('pagehide', () => {
  cancelSearch()
  audio.stopAll()
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted) void load()
})
window.addEventListener('keydown', (event) => {
  if (dialog.open || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.target === search && event.key !== 'Escape') return
  if (event.key === '/') {
    event.preventDefault()
    search.focus()
  }
  if (event.key === 'Escape') audio.stopAll()
})
refreshSaved()
renderVolume()
navigate()
