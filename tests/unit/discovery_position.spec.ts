import { test } from '@japa/runner'
import { parseBook, reviewPosition } from '#services/amazon'

test('review uses the series label and preserves fractional positions', ({ assert }) => {
  assert.equal(reviewPosition('The Awakening', 'Book 6.5 of 9'), 6.5)
  assert.equal(reviewPosition('Volume #12'), 12)
  assert.equal(reviewPosition('Saga, Vol. 0'), 0)
})

test('review does not infer a position from a series length, range or ambiguous title', ({
  assert,
}) => {
  for (const label of [
    '12 books',
    'Books 1–3',
    'Book 1 and Book 2',
    'Omnibus Book 3',
    'The Year 2040',
  ]) {
    assert.isNull(reviewPosition(label))
  }
})

test('a title-only position is a review hint and does not qualify a book for auto-add', ({
  assert,
}) => {
  const book = parseBook('<span id="productTitle">The Saga, Book 18</span>', 'B000000001')
  assert.equal(book.position, 18)
  assert.isNull(book.order)
})
