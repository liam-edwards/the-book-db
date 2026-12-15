import { load } from 'cheerio'
import { DateTime } from 'luxon'
import { setTimeout as pause } from 'node:timers/promises'

const zone = 'Australia/Sydney'
export function asinOf(raw: unknown) {
  const value = String(raw ?? '').trim()
  if (/^[a-z0-9]{10}$/i.test(value)) return value.toUpperCase()
  try {
    const url = new URL(value, 'https://www.amazon.com.au')
    if (!/^(?:[a-z0-9-]+\.)*amazon\.(?:com(?:\.au)?|co\.uk|ca|de)$/i.test(url.hostname)) return null
    return (
      url.pathname
        .match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([a-z0-9]{10})(?:\/|$)/i)?.[1]
        .toUpperCase() ?? null
    )
  } catch {
    return null
  }
}
export const amazonURL = (id: string) => 'https://www.amazon.com.au/dp/' + id

export function releaseDay(raw: string) {
  const value = raw
    .trim()
    .replace(/(\d+)(st|th|rd|nd)\b/i, '$1')
    .replace(/\bSept\b/i, 'Sep')
    .replace(/\.(?=\s)/g, '')
  if (/^\d{4}-\d\d-\d\d(?:T|$)/.test(value)) return DateTime.fromISO(value, { zone }).toISODate()
  for (const format of ['d MMMM yyyy', 'd MMM yyyy', 'MMMM d, yyyy', 'MMM d, yyyy', 'd/M/yyyy']) {
    const date = DateTime.fromFormat(value, format, { zone, locale: 'en-AU' })
    if (date.isValid) return date.toISODate()
  }
  return null
}

export function cleanBlurb(html: string) {
  const $ = load(html)
  $('script,style,button,noscript,.a-expander-header,.a-expander-prompt').remove()
  $('br').replaceWith('\n')
  $('p,div,li,h1,h2,h3').append('\n')
  const out: string[] = []
  for (const line of $('body')
    .text()
    .split('\n')
    .map((t) => t.trim().replace(/\s+/g, ' '))
    .filter(Boolean)) {
    if (
      /^(?:editorial reviews?|praise for\b|about the author\b|product details|what readers are saying)/i.test(
        line
      )
    )
      break
    if (
      /^(read (?:more|less)$|(?:pre[ -]?order|buy now|click (?:here|above)|scroll up|one.click|download (?:now|today)|grab (?:your|a) copy|read (?:for free|on kindle unlimited))\b)/i.test(
        line
      )
    )
      continue
    out.push(line)
  }
  return out.join('\n')
}

const tidy = (s: string) =>
  s
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
// Limit the check to edition labels. A blurb can advertise other books.
function isOmnibus(label: string) {
  return (
    /\b(?:omnibus(?:es)?|box(?:ed)?[\s-]*sets?|bundles?|complete (?:series|trilogy|collection)|\d+[- ]in[- ]one)\b/i.test(
      label
    ) ||
    /\b(?:books?|volumes?|vols?\.?)\s*[:#]?\s*\d+\s*(?:[-–—−,&]|to|through|and)\s*\d+\b/i.test(
      label
    ) ||
    /\b\d+[- ](?:book|volume|novel)s?\s+(?:collection|set|pack)\b/i.test(label)
  )
}

// A title is a useful fallback for manual review, never evidence for auto-add.
export function reviewPosition(title: string, seriesLabel = '', omnibus = false) {
  if (omnibus || isOmnibus(title) || isOmnibus(seriesLabel)) return null
  for (const text of [seriesLabel, title]) {
    const matches = [...text.matchAll(/\b(?:book|volume|vol\.?)\s*#?\s*(\d+(?:\.\d+)?)\b/gi)]
    if (matches.length) {
      const positions = new Set(matches.map((m) => Number(m[1])))
      return positions.size === 1 ? Number(matches[0][1]) : null
    }
  }
  return null
}

export function parseBook(html: string, asin: string) {
  const $ = load(html)
  const title = tidy($('#productTitle, #ebooksProductTitle').first().text())
  if (!title || title.length > 255) throw Error('Unrecognised product page')
  const primary = asinOf($('link[rel=canonical]').attr('href'))
  if (primary && primary !== asin) throw Error('Listing refers to a different edition')
  const details = $(
    '#detailBullets_feature_div li,#detailBulletsWrapper_feature_div li,#productDetails_detailBullets_sections1 tr,[id^=rpi-attribute-]'
  )
    .toArray()
    .map((el) => tidy($(el).text()))
  const value = (key: string) =>
    details
      .find((t) => new RegExp('^' + key, 'i').test(t))
      ?.replace(new RegExp('^' + key + '\\s*:?\\s*', 'i'), '') ?? ''
  const rawDate =
    value('Publication date') ||
    value('Release date') ||
    value('Publisher').match(/\(([^)]+)\)$/)?.[1] ||
    ''
  const pageText = value('Print length') || value('Paperback') || value('Hardcover')
  const pages = Number(pageText.replace(/,/g, '').match(/(\d+)\s*pages?/i)?.[1]) || null
  const cover = $('#landingImage,#ebooksImgBlkFront,#imgBlkFront').first()
  const image = cover.attr('data-old-hires') || cover.attr('src') || ''
  const imageUrl =
    image.length <= 255 &&
    /^https:\/\/(?:[\w-]+\.)*(?:media-amazon\.com|ssl-images-amazon\.com|images-amazon\.com)\//i.test(
      image
    )
      ? image
      : null
  const editions: Record<string, string> = {}
  $('#tmmSwatches li,#tmmSwatches .swatchElement,.swatchElement,[id^=tmm-grid-swatch]').each(
    (_, el) => {
      const item = $(el)
      const kind = /kindle/i.test(item.text())
        ? 'kindle'
        : /paperback/i.test(item.text())
          ? 'paperback'
          : ''
      const id = asinOf(
        item.attr('data-asin') || item.attr('href') || item.find('a').first().attr('href')
      )
      if (kind && id) editions[kind] = id
    }
  )
  const seriesLink = $(
    'a#seriesTitle,#seriesTitle a,#seriesBulletWidget_feature_div a,#seriesTitleLink,#seriesBulletWidget a'
  ).first()
  const seriesText = tidy(seriesLink.text())
  const order = Number(seriesText.match(/\bBook\s+(\d+(?:\.\d+)?)\b/i)?.[1]) || null
  const authors = [
    ...new Set(
      $('#bylineInfo .author a.a-link-normal,#bylineInfo .contributorNameID')
        .toArray()
        .map((el) => tidy($(el).text()))
        .filter(Boolean)
    ),
  ]
  const blurb = cleanBlurb(
    $('#bookDescription_feature_div .a-expander-content').first().html() ||
      $('#bookDescription_feature_div,#productDescription').first().html() ||
      ''
  )
  const format = tidy($('#productSubtitle,#tmmSwatches .selected,#binding').text())
  const kindle =
    editions.kindle === asin ||
    /kindle/i.test(format) ||
    !!$('#ebooksProductTitle,#ebooksImgBlkFront').length
  const paperback = editions.paperback === asin || /paperback/i.test(format) || !!value('Paperback')
  const seriesLabel = seriesText.split(':')[0]
  const omnibus = [title, tidy($('#productSubtitle').text()), seriesLabel].some(isOmnibus)
  return {
    asin,
    url: amazonURL(asin),
    title,
    authors,
    omnibus,
    position: reviewPosition(title, seriesLabel, omnibus),
    order,
    seriesAsin: asinOf(seriesLink.attr('href')),
    blurb,
    imageUrl,
    releaseDate: releaseDay(rawDate),
    pageCount: pages,
    kindle,
    paperback,
    editions,
  }
}

export function seriesItems(html: string) {
  const $ = load(html)
  const ids = new Set<string>()
  const parent = asinOf($('link[rel=canonical]').attr('href'))
  // Only read product links inside volume rows. The widget also contains
  // links to the series itself, edition selectors and unrelated offers.
  $(
    '[id^="series-childAsin-"], .series-childAsin-item, #seriesBooksList li, #seriesAsinList [data-asin], .series-childAsin, .series-book-item, [data-testid="series-book"]'
  ).each((_, el) => {
    const row = $(el)
    const key = row.attr('id') ?? ''
    const explicit =
      asinOf(row.attr('data-asin')) || asinOf(key.match(/^series-childAsin-([a-z0-9]{10})$/i)?.[1])
    if (explicit && explicit !== parent) {
      ids.add(explicit)
      return
    }
    if (/^series-childAsin-(widget|list|batch)/.test(key)) return
    for (const link of row.find('a[href]').toArray()) {
      const id = asinOf($(link).attr('href'))
      if (id && id !== parent) {
        ids.add(id)
        break
      }
    }
  })
  return [...ids]
}

const maxBytes = 8_000_000
async function readHTML(response: Response) {
  if (!response.body) throw Error('Amazon returned an empty page')
  const chunks: Buffer[] = []
  let size = 0
  const reader = response.body.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) {
        await reader.cancel()
        throw Error('Amazon response exceeded 8 MB')
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }
  const html = Buffer.concat(chunks).toString('utf8')
  if (!html.trim()) throw Error('Amazon returned an empty page')
  if (/<title>\s*Server Busy\s*<\/title>/i.test(html))
    throw Error('Amazon returned a Server Busy page')
  if (/validateCaptcha|enter the characters you see below|<title>\s*Robot Check/i.test(html))
    throw Error('Amazon verification required')
  return html
}

// Amazon AU canonicalises /dp/ASIN to /Title/dp/ASIN. Check each destination
// before sending the next request, including relative redirects.
export async function fetchListing(asin: string, request = fetch) {
  if (!/^[A-Z0-9]{10}$/.test(asin)) throw Error('Invalid ASIN')
  let url = new URL(amazonURL(asin))
  const visited = new Set<string>()
  let retried = false
  for (;;) {
    if (visited.has(url.href)) throw Error('Amazon redirect loop')
    if (visited.size >= 4) throw Error('Too many Amazon redirects')
    visited.add(url.href)
    const response = await request(url, {
      headers: { 'Accept-Language': 'en-AU,en;q=0.8' },
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
    })
    if (response.ok) return readHTML(response)
    await response.body?.cancel()
    const status = response.status
    if ([301, 302, 303, 307, 308].includes(status)) {
      const location = response.headers.get('location')
      if (!location) throw Error('HTTP ' + status + ' without a redirect location')
      const destination = new URL(location, url)
      if (
        destination.origin !== url.origin ||
        destination.username ||
        destination.password ||
        asinOf(destination.href) !== asin
      ) {
        throw Error('HTTP ' + status + ' redirect outside the requested Amazon AU listing')
      }
      url = destination
      continue
    }
    // One retry for a transient upstream error. Honour explicit back-off
    // instructions by leaving that listing for a later scheduled check.
    if ([502, 503, 504].includes(status) && !retried && !response.headers.has('retry-after')) {
      retried = true
      visited.delete(url.href)
      await pause(3000)
      continue
    }
    throw Error('Amazon HTTP ' + status + (visited.size > 1 ? ' after redirect' : ''))
  }
}

let next = 0
export async function pageHTML(asin: string) {
  const start = Math.max(Date.now(), next)
  if (start - Date.now() > 10000) throw Error('Too many pending requests')
  next = start + 2000
  await pause(start - Date.now())
  return fetchListing(asin)
}

export async function lookup(asin: string, fetchPage = pageHTML) {
  const first = parseBook(await fetchPage(asin), asin)
  async function alternate(id?: string) {
    if (!id || id === asin) return null
    try {
      return parseBook(await fetchPage(id), id)
    } catch {
      return null
    }
  }
  const kindle = first.kindle ? first : await alternate(first.editions.kindle)
  const paperback = kindle?.pageCount
    ? null
    : first.paperback
      ? first
      : await alternate(first.editions.paperback || kindle?.editions.paperback)
  return {
    ...first,
    pageCount: kindle?.pageCount ?? paperback?.pageCount ?? first.pageCount,
    releaseDate: kindle?.releaseDate ?? first.releaseDate ?? paperback?.releaseDate ?? null,
  }
}

// Only report recognised failures. A raw network error can contain private details.
export function previewFailure(error: unknown) {
  if (!(error instanceof Error)) return 'Unexpected Amazon lookup error.'
  if (error.name === 'TimeoutError') return 'The Amazon request timed out.'
  if (error.message === 'fetch failed') return 'The server could not connect to Amazon Australia.'
  if (error.message === 'Unrecognised product page')
    return 'Amazon returned a page without a usable book title.'
  if (error.message === 'Too many pending requests')
    return 'Too many lookups are queued. Please try again later.'
  if (/^(Amazon |HTTP |Listing refers|Too many Amazon redirects)/.test(error.message))
    return error.message + '.'
  return 'Unexpected Amazon lookup error.'
}
