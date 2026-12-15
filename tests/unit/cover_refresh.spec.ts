import { test } from '@japa/runner'
import { canRefreshCover } from '../../shared/cover_refresh.js'
import { coverChange } from '#services/book_covers'
import { coverSet } from '#services/series_covers'

test('cover refresh includes the seventh Sydney day across daylight saving changes', ({
  assert,
}) => {
  assert.isTrue(canRefreshCover(null, '2026-04-06'))
  assert.isTrue(canRefreshCover('2026-07-15', '2026-04-06'))
  assert.isTrue(canRefreshCover('2026-04-06', '2026-04-06'))
  assert.isTrue(canRefreshCover('2026-03-30', '2026-04-06'))
  assert.isFalse(canRefreshCover('2026-03-29', '2026-04-06'))
  assert.isTrue(canRefreshCover('2026-09-28', '2026-10-05'))
  assert.isFalse(canRefreshCover('2026-09-27', '2026-10-05'))
})

test('a cover reveal at the same URL changes the composite once', ({ assert }) => {
  const url = 'https://m.media-amazon.com/images/I/example.jpg'
  const book = { id: 1, imageUrl: url, coverHash: null, $extras: { pivot_order: 1 } }
  const original = Buffer.from('placeholder')
  const revealed = Buffer.from('revealed')
  assert.isNull(coverChange(book, url, original, original))
  const change = coverChange(book, url, revealed, original)!
  const updated = { ...book, coverHash: change.hash }
  assert.notEqual(coverSet([book]).key, coverSet([updated]).key)
  assert.isNull(coverChange(updated, url, revealed, revealed))
  assert.isNotNull(coverChange(updated, url, revealed, null))
  assert.isNotNull(coverChange(updated, url + '?new', revealed, revealed))
})
