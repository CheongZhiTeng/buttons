import { icon } from './icons'
import { sourceLink, type Sound } from '../providers/types'
import type { State } from '../audio/AudioManager'

export class SoundButton {
  readonly element = document.createElement('article')
  private trigger = document.createElement('button')
  private star = document.createElement('button')
  private indicator = document.createElement('span')
  private progress = document.createElement('span')
  private detail = document.createElement('span')

  constructor(
    readonly sound: Sound,
    play: () => void,
    toggle: () => void,
  ) {
    const { trigger, star, element } = this
    trigger.className = 'switch'
    trigger.disabled = !!sound.unavailable
    trigger.innerHTML = `<span class="rim"><span class="inset"><span class="cap">
      <span class="lamp"></span><span class="signal"></span><span class="duration"></span>
    </span></span></span>`
    const cap = trigger.querySelector('.cap')!
    const signal = cap.querySelector('.signal')!
    if (sound.peaks) {
      for (const peak of sound.peaks) {
        const bar = document.createElement('i')
        bar.style.height = Math.max(5, Math.min(100, peak * 100)) + '%'
        signal.append(bar)
      }
    } else signal.append(icon('wave'))
    if (sound.duration) {
      const seconds = Math.ceil(sound.duration)
      cap.querySelector('.duration')!.textContent =
        Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    }
    this.indicator.className = 'indicator'
    this.progress.className = 'progress'
    cap.append(this.indicator, this.progress)
    trigger.onclick = () => {
      play()
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      cap
        .getAnimations()
        .filter((anim) => anim.id === 'release')
        .forEach((anim) => anim.cancel())
      cap.animate([{ transform: 'translateY(4px)' }, { transform: 'translateY(0)' }], {
        id: 'release',
        duration: 240,
        easing: 'cubic-bezier(.2,1.45,.4,1)',
      })
      const ripple = document.createElement('span')
      ripple.className = 'ripple'
      cap.append(ripple)
      ripple.animate(
        [
          { transform: 'scale(.1)', opacity: 0.35 },
          { transform: 'scale(1.25)', opacity: 0 },
        ],
        { duration: 320, easing: 'ease-out' },
      ).onfinish = () => ripple.remove()
    }
    const meta = document.createElement('div')
    meta.className = 'meta'
    const name = document.createElement('strong')
    name.textContent = sound.title
    name.title = sound.title
    const href = sourceLink(sound.sourceUrl)
    if (href) {
      const link = document.createElement('a')
      link.href = href
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = sound.uploader ? 'By ' + sound.uploader : 'Source'
      link.append(icon('link'))
      meta.append(link)
    }
    meta.prepend(name, this.detail)
    star.className = 'star'
    star.append(icon('star'))
    star.onclick = toggle
    element.append(trigger, meta, star)
  }

  favourite(saved: boolean) {
    this.star.setAttribute('aria-pressed', String(saved))
    this.star.setAttribute(
      'aria-label',
      (saved ? 'Remove from favourites, ' : 'Add to favourites, ') + this.sound.title,
    )
  }

  update(state: State) {
    if (this.trigger.dataset.state === state) return
    this.trigger.dataset.state = state
    const active = state === 'playing'
    const failed = state === 'error'
    this.indicator.replaceChildren(icon(active ? 'active' : failed ? 'error' : 'play'))
    this.detail.textContent = this.sound.unavailable
      ? 'Unavailable'
      : failed
        ? 'Playback failed · Retry'
        : active
          ? 'Playing'
          : state === 'loading'
            ? 'Loading…'
            : (this.sound.category ?? '')
    this.trigger.setAttribute(
      'aria-label',
      (active ? 'Restart ' : failed ? 'Retry ' : 'Play ') +
        this.sound.title +
        ' ' +
        this.trigger.querySelector('.duration')!.textContent,
    )
    this.position(0)
  }

  position(fraction: number) {
    this.progress.style.transform = 'scaleX(' + fraction + ')'
  }

  focusStar() {
    this.star.focus()
  }
}
