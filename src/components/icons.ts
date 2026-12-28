const paths = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
  star: 'm12 2 3.1 6.45 7.1 1.07-5.14 5 .99 7.08L12 18.3 5.73 21.6l1.2-7.08-5.14-5L9 8.45Z',
  search: 'M17 10.5a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0ZM15.6 15.6 21 21',
  play: 'M6 4 20 12 6 20Z',
  stop: 'M5 5h14v14H5z',
  volume: 'M11 4 5 9H2v6h3l6 5ZM15 8q4 4 0 8M18 5q7 7 0 14',
  mute: 'M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
  wave: 'M2 10v4m4-8v12m4-15v18m4-13v8m4-11v14m4-9v4',
  active: 'M5 8v8m5-13v18m5-15v12m5-9v6',
  close: 'm6 6 12 12M6 18 18 6',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
  error: 'M12 8v5m0 3v.5M12 2 1 21h22Z',
  link: 'M6 18 18 6M8 6h10v10',
}
export function icon(name: keyof typeof paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  path.setAttribute('d', paths[name])
  if (name === 'play' || name === 'stop') path.setAttribute('fill', 'currentColor')
  svg.append(path)
  return svg
}
export function setupIcons() {
  document
    .querySelectorAll<HTMLElement>('[data-icon]')
    .forEach((element) => element.prepend(icon(element.dataset.icon as keyof typeof paths)))
}
