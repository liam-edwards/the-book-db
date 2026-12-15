import { rejects } from 'node:assert/strict'
import { test } from '@japa/runner'
import { asinOf, releaseDay, cleanBlurb, lookup, seriesItems, fetchListing } from '#services/amazon'
import { coverSet } from '#services/series_covers'

test('ASIN canonicalisation restricts product links', ({ assert }) => {
  assert.equal(asinOf('https://www.amazon.com.au/name/dp/B123456789/ref=abc?foo=1'), 'B123456789')
  assert.isNull(asinOf('https://notamazon.com.au/dp/B123456789'))
  assert.isNull(asinOf('https://www.amazon.com.au/dp/nothing'))
})
test('date-only values stay local and timestamps convert to Sydney', ({ assert }) => {
  assert.equal(releaseDay('12 October 2026'), '2026-10-12')
  assert.equal(releaseDay('2026-10-12T15:00:00Z'), '2026-10-13')
  assert.equal(releaseDay('2026-06-12T13:30:00Z'), '2026-06-12')
  assert.isNull(releaseDay('Coming soon'))
})
test('blurb retains paragraph boundaries without common calls to action', ({ assert }) => {
  assert.equal(
    cleanBlurb('<p>One</p><p>Two</p><p>Buy now!</p><p>About the author</p><p>Bio</p>'),
    'One\nTwo'
  )
})
test('prefer Kindle page count, fall back to paperback', async ({ assert }) => {
  const print = 'B000000001'
  const kindle = 'B000000002'
  const product = (pages: number, format: string, other: string, label: string) => `
 <span id="productTitle">Book one</span><span id="productSubtitle">${format}</span>
 <div id="tmmSwatches"><li><a href="/dp/${other}">${label}</a></li></div>
 <div id="detailBullets_feature_div"><li>Publication date : 12 October 2026</li><li>Print length : ${pages} pages</li></div>`
  const load = (pages: number) => async (id: string) =>
    id === print
      ? product(233, 'Paperback', kindle, 'Kindle')
      : product(pages, 'Kindle', print, 'Paperback')
  const record = await lookup(print, load(211))
  assert.equal(record.pageCount, 211)
  assert.equal(record.releaseDate, '2026-10-12')
  const fallback = await lookup(kindle, load(0))
  assert.equal(fallback.pageCount, 233)
})
test('series listings exclude recommendations', ({ assert }) => {
  assert.deepEqual(
    seriesItems('<div id="series-childAsin-B000000001"></div><a href="/dp/B123456789">Related</a>'),
    ['B000000001']
  )
})
test('composite key changes with displayed content, not hidden volumes', ({ assert }) => {
  const rows = Array.from({ length: 6 }, (_, i) => ({
    id: i,
    imageUrl: 'url' + i,
    $extras: { pivot_order: i + 1 },
  }))
  const before = coverSet(rows)
  assert.lengthOf(before.candidates, 5)
  assert.equal(before.key, coverSet(rows.slice(0, 5)).key)
  rows[0].imageUrl = 'changed'
  assert.notEqual(before.key, coverSet(rows).key)
  rows[0].imageUrl = 'url0'
  rows[0].$extras.pivot_order = 10
  assert.notEqual(before.key, coverSet(rows).key)
})

test('Amazon AU series rows use gp/product and repeat the same volume in several links', ({
  assert,
}) => {
  const html = `
    <link rel="canonical" href="https://www.amazon.com.au/Mob-Sorcery/dp/B0CG3FNKLG">
    <div id="series-childAsin-widget">
      <a href="/dp/B0CG3FNKLG?binding=kindle_edition">Kindle</a>
      <div id="series-childAsin-batch_1">
        <div id="series-childAsin-item_1" class="series-childAsin-item">
          <a href="/gp/product/B0CG32479C?ref_=example&storeType=ebooks"></a>
          <a href="/gp/product/B0CG32479C">Book one</a>
        </div>
        <div id="series-childAsin-item_2">
          <a href="/author/e/B000000011">Author</a>
          <a href="/gp/product/B0CPLKGRG1?ref_=example">Book two</a>
        </div>
      </div>
      <a href="/gp/product/B000000012">Recommendation</a>
    </div>`
  assert.deepEqual(seriesItems(html), ['B0CG32479C', 'B0CPLKGRG1'])
})

test('follow AU title redirects with the original ASIN', async ({ assert }) => {
  const calls: string[] = []
  const html = await fetchListing('B09MV5TTSM', async (url, options) => {
    calls.push(String(url))
    assert.equal(options?.redirect, 'manual')
    if (calls.length === 1)
      return new Response(null, {
        status: 301,
        headers: { location: '/The-Primal-Hunter/dp/B09MV5TTSM' },
      })
    return new Response(
      '<div class="series-childAsin-item"><a href="/gp/product/B09MV3G8PG"></a></div>'
    )
  })
  assert.deepEqual(calls, [
    'https://www.amazon.com.au/dp/B09MV5TTSM',
    'https://www.amazon.com.au/The-Primal-Hunter/dp/B09MV5TTSM',
  ])
  assert.deepEqual(seriesItems(html), ['B09MV3G8PG'])
})

test('reject unsafe, cross-edition, and looping Amazon redirects before requesting the target', async ({
  assert,
}) => {
  for (const location of [
    'https://example.org/dp/B0GRWNVB49',
    'http://www.amazon.com.au/dp/B0GRWNVB49',
    '/dp/B09MV5TTSM',
    '/dp/B0GRWNVB49',
  ]) {
    let calls = 0
    await rejects(
      () =>
        fetchListing('B0GRWNVB49', async () => {
          calls++
          return new Response(null, { status: 302, headers: { location } })
        }),
      /redirect/
    )
    assert.equal(calls, 1)
  }
})

test('keep HTTP status and verification failures distinguishable', async () => {
  await rejects(
    () =>
      fetchListing(
        'B0CG3FNKLG',
        async () => new Response(null, { status: 503, headers: { 'Retry-After': '120' } })
      ),
    /HTTP 503/
  )
  await rejects(
    () => fetchListing('B0CG3FNKLG', async () => new Response('<title>Robot Check</title>')),
    /verification required/
  )
})
