import { test } from '@japa/runner'
import { parseBook } from '#services/amazon'

const edition = (title: string, subtitle = '', position = 'Book 6 of 8') =>
  parseBook(
    `<span id="productTitle">${title}</span><span id="productSubtitle">${subtitle}</span>
    <a id="seriesTitle">${position}: The Saga</a>
    <div id="productDescription">Also available as an omnibus.</div>`,
    'B000000001'
  )

test('omnibus labels override an ordinary numbered position for auto-add', ({assert}) => {
  for (const title of ['The Saga Omnibus 2', 'Saga Boxed Set', 'Books 1–3', 'Volumes 4 through 6', 'A 3-book collection']) {
    const entry = edition(title)
    assert.equal(entry.order, 6)
    assert.isTrue(entry.omnibus, title)
  }
  assert.isTrue(edition('Saga', 'Omnibus Edition').omnibus)
  assert.isTrue(edition('Saga', '', 'Book 1-3 of 8').omnibus)
})

test('normal volumes stay eligible even if the blurb advertises a collection', ({assert}) => {
  assert.isFalse(edition('The Saga, Book 6', 'Kindle Edition').omnibus)
  assert.isFalse(edition('The Collector', '', 'Book 1 of 3').omnibus)
})
