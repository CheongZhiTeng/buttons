import { describe, expect, it } from 'vitest'
import { parsePrefs, parseRefs, limit } from '../../src/storage/store'
import { sourceLink } from '../../src/providers/types'
import { myinstants } from '../../src/providers/myinstants'

describe('local references', () => {
  const ref = { id: 'abc', provider: 'myinstants' }
  it('drops metadata, invalid IDs and duplicate or foreign references', () => {
    expect(
      parseRefs(
        [
          { ...ref, title: 'private' },
          ref,
          {},
          null,
          { ...ref, provider: 'fixture' },
          { ...ref, id: '<html>' },
        ],
        'myinstants',
      ),
    ).toEqual([ref])
  })
  it('bounds retained items', () => {
    expect(
      parseRefs(
        Array.from({ length: 600 }, (_, i) => ({ ...ref, id: String(i) })),
        'myinstants',
      ),
    ).toHaveLength(limit)
  })
  it('rejects bad containers and volume data', () => {
    expect(() => parseRefs({}, 'fixture')).toThrow()
    for (const volume of [-1, 1.01, NaN]) expect(() => parsePrefs({ volume, muted: false })).toThrow()
  })
})
it('restricts source links to trusted HTTPS URLs', () => {
  for (const url of [
    'javascript:alert(1)',
    'https://www.myinstants.com.evil.test',
    'http://www.myinstants.com/',
    'https://x@www.myinstants.com/',
  ])
    expect(sourceLink(url)).toBeUndefined()
  expect(sourceLink('https://www.myinstants.com/')).toBe('https://www.myinstants.com/')
})
it('blocks unauthorised discovery', () => {
  expect(myinstants.enabled).toBe(false)
  expect(() => myinstants.search('', undefined, new AbortController().signal)).toThrow()
})
