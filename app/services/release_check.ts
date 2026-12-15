import { isAxiosError } from 'axios'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Book from '#models/book'
import Series from '#models/series'
import Link from '#models/link'
import env from '#start/env'
import { notificationsEnabled } from './notifications.js'
import { canRefreshCover } from '../../shared/cover_refresh.js'
import { checkCover, replaceCover } from './book_covers.js'
import { asinOf, lookup, pageHTML, seriesItems } from './amazon.js'

// Keep raw HTTP bodies, credentials and database queries out of console logs.
function reason(error: unknown) {
  if (!(error instanceof Error)) return 'unknown error'
  if (isAxiosError(error))
    return error.response ? 'HTTP ' + error.response.status : (error.code ?? 'image request failed')
  if (error.name === 'TimeoutError') return 'request timed out after 20 seconds'
  if (error.message === 'fetch failed') {
    const code = (error.cause as NodeJS.ErrnoException | undefined)?.code
    return 'network request failed' + (code ? ' (' + code + ')' : '')
  }
  if (
    /^(Amazon |HTTP |No recognised |Too many |Invalid ASIN|Unrecognised product|Listing refers)/.test(
      error.message
    )
  )
    return error.message
  return error.name
}

const zone = 'Australia/Sydney'
const normal = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
type Listing = Awaited<ReturnType<typeof lookup>>

async function send(title: string) {
  const key = env.get('RELEASE_WEBHOOK_TOKEN')
  const endpoint = env.get('RELEASE_WEBHOOK_URL')
  if (!key || !endpoint) throw Error('Release webhook credentials missing')
  const url = new URL(endpoint)
  if (url.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(url.hostname))
    throw Error('Release webhook requires HTTPS')
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: title.slice(0, 240) }),
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok || !(Number(((await res.json()) as { queued: number }).queued) > 0))
    throw Error('Release webhook did not confirm queuing')
}

async function addVolume(s: Series, d: Listing) {
  if (
    !s.autoAdd ||
    d.omnibus ||
    !s.amazonAsin ||
    d.seriesAsin !== s.amazonAsin ||
    !d.order ||
    !Number.isInteger(d.order)
  )
    return false
  const authors = [...new Map(s.books.flatMap((b) => b.authors).map((a) => [a.id, a])).values()]
  const matched = d.authors.map((name) => {
    const matches = authors.filter((a) => normal(a.name) === normal(name))
    return matches.length === 1 ? matches[0] : undefined
  })
  if (!matched.length || matched.some((a) => !a)) return false
  const order = d.order
  return db.transaction(async (trx) => {
    await trx.rawQuery('SELECT pg_advisory_xact_lock(?)', [73582201])
    if (await trx.from('book_series').where('series_id', s.id).where('order', order).first())
      return false
    if (
      await trx
        .from('links')
        .whereNotNull('book_id')
        .whereILike('url', '%' + d.asin + '%')
        .first()
    )
      return false
    if (
      await trx
        .from('books')
        .whereRaw('lower(trim(title)) = ?', [normal(d.title)])
        .first()
    )
      return false
    const book = await Book.create(
      {
        title: d.title,
        releaseDate: d.releaseDate ? DateTime.fromISO(d.releaseDate) : null,
        pageCount: d.pageCount,
        imageUrl: d.imageUrl,
        blurb: d.blurb,
        refreshMetadata: true,
      },
      { client: trx }
    )
    await book.related('authors').attach([...new Set(matched.map((a) => a!.id))], trx)
    await book.related('series').attach({ [s.id]: { order } }, trx)
    await book.related('links').create({ name: 'Amazon', url: d.url }, { client: trx })
    return true
  })
}

export async function check(
  apply: boolean,
  refresh: boolean,
  log: (msg: string) => void,
  read = pageHTML,
  notify = send
) {
  const today = DateTime.now().setZone(zone).toISODate()!
  let failures = 0
  const failed = (what: string) => {
    failures++
    log('Check failed: ' + what)
  }
  const notices = new Map<string, string>()
  const links = await Link.query().select('url').whereNotNull('book_id')
  const known = new Set(links.map((l) => asinOf(l.url)))
  const trackedSeries = await Series.query()
    .where((q) => q.whereNotNull('watch_from').orWhere('auto_add', true))
    .preload('books', (q) => q.select('books.id', 'books.title').preload('authors'))
  if (refresh && env.get('AMAZON_LOOKUP')) {
    const tracked = await Book.query().where('refresh_metadata', true).preload('links')
    for (const book of tracked) {
      const previous = book.releaseDate?.toISODate()
      const refreshCover = !book.imageUrl || canRefreshCover(previous, today)
      if (!refreshCover && book.blurb && book.pageCount) continue
      const id = book.links.map((l) => asinOf(l.url)).find(Boolean)
      if (!id) {
        failed('no Amazon link for book ' + book.id)
        continue
      }
      try {
        const d = await lookup(id, read)
        if (!book.pageCount && d.pageCount) book.pageCount = d.pageCount
        if (!book.blurb && d.blurb) book.blurb = d.blurb
        if ((!previous || previous >= today) && d.releaseDate && d.releaseDate !== previous)
          book.releaseDate = DateTime.fromISO(d.releaseDate)
        const changes = Object.keys(book.$dirty)
        const cover =
          refreshCover && d.imageUrl
            ? await checkCover(book, d.imageUrl).catch((error) => {
                failed('cover for ' + book.title + ' [' + id + '] — ' + reason(error))
                return null
              })
            : null
        if (cover) {
          changes.push(cover.url === book.imageUrl ? 'cover (same URL)' : 'imageUrl')
          book.imageUrl = cover.url
          book.coverHash = cover.hash
        }
        if (!changes.length) continue
        log('Update ' + book.title + ': ' + changes.join(', '))
        if (!apply) continue
        await db.transaction(async (trx) => {
          // The remote requests happen outside the lock. Never overwrite edits
          // made while those requests were in flight.
          const fresh = await Book.query({ client: trx })
            .where('id', book.id)
            .forUpdate()
            .firstOrFail()
          if (
            fresh.updatedAt?.toMillis() !== book.updatedAt?.toMillis() ||
            !fresh.refreshMetadata
          ) {
            log('Skipped concurrent edit for ' + book.title)
            return
          }
          book.useTransaction(trx)
          await book.save()
          if (cover) await replaceCover(book.id, cover.data)
        })
      } catch (error) {
        failed('metadata for ' + book.title + ' [' + id + '] — ' + reason(error))
      }
    }
    for (const s of trackedSeries) {
      if (!s.amazonAsin) continue
      const autoAddFrom = s.autoAddFrom?.toISODate() ?? today
      let ids: string[]
      try {
        ids = seriesItems(await read(s.amazonAsin))
        if (!ids.length) throw Error('No recognised volume rows in the returned HTML')
        log(s.name + ' [' + s.amazonAsin + '] — ' + ids.length + ' volume(s) found')
      } catch (error) {
        failed('series listing for ' + s.name + ' [' + s.amazonAsin + '] — ' + reason(error))
        continue
      }
      const dismissed = await db
        .from('series_discoveries')
        .where('series_id', s.id)
        .where('dismissed', true)
      const ignored = new Set(dismissed.map((d) => d.asin))
      for (const id of ids) {
        if (known.has(id) || ignored.has(id) || id === s.amazonAsin) continue
        try {
          const d = await lookup(id, read)
          if (s.books.some((b) => normal(b.title) === normal(d.title))) continue
          if (d.seriesAsin && d.seriesAsin !== s.amazonAsin) continue
          log('Discovered ' + s.name + ' · ' + d.title)
          if (!apply) continue
          if (d.releaseDate && d.releaseDate >= autoAddFrom && (await addVolume(s, d))) {
            log('Added ' + d.title)
            known.add(id)
            continue
          }
          await db.rawQuery(
            `INSERT INTO series_discoveries(series_id, asin, title, release_date, position, metadata)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT (series_id, asin) DO UPDATE SET
               title = excluded.title, release_date = excluded.release_date,
               position = excluded.position, metadata = excluded.metadata`,
            [s.id, id, d.title, d.releaseDate, d.position, JSON.stringify(d)]
          )
        } catch (error) {
          failed('candidate ' + id + ' in ' + s.name + ' — ' + reason(error))
        }
      }
    }
  } else if (refresh) log('Amazon lookup disabled. Checking stored releases only.')

  // Discovery and auto-add also work without an external notification service.
  if (notify === send && !notificationsEnabled) {
    if (env.get('RELEASE_WEBHOOK_URL') || env.get('RELEASE_WEBHOOK_TOKEN'))
      failed('release webhook requires both URL and token')
    log(
      'Notifications disabled. ' +
        (apply ? 'Check' : 'Preview') +
        ' complete · ' +
        today +
        ' Sydney · ' +
        failures +
        ' failures'
    )
    return failures
  }

  // Read fresh dates after metadata updates. A missed timer run catches up next time.
  const due = await Book.query()
    .select('id', 'title', 'release_date', 'remind')
    .where('release_date', '<=', today)
    .where((q) => q.where('remind', true).orWhereHas('series', (r) => r.whereNotNull('watch_from')))
    .preload('series')
    .preload('links')
  for (const b of due) {
    const day = b.releaseDate!.toISODate()!
    const series = b.series.find((s) => s.watchFrom && s.watchFrom.toISODate()! <= day)
    if (!b.remind && !series) continue
    const asin = b.links.map((l) => asinOf(l.url)).find(Boolean)
    notices.set(
      (asin || 'book-' + b.id) + ':' + day,
      'Released ' + day + ': ' + b.title + (series ? ' · ' + series.name : '')
    )
  }
  for (const s of trackedSeries) {
    if (!s.watchFrom) continue
    const found = await db
      .from('series_discoveries')
      .where('series_id', s.id)
      .where('dismissed', false)
      .whereBetween('release_date', [s.watchFrom.toISODate()!, today])
      .select('asin', 'title', db.raw("to_char(release_date,'YYYY-MM-DD') as day"))
    for (const d of found) {
      if (!known.has(d.asin))
        notices.set(
          d.asin + ':' + d.day,
          'New release in ' + s.name + ': ' + d.title + ' ' + d.asin
        )
    }
  }
  for (const [key, title] of notices) {
    try {
      await db.transaction(async (trx) => {
        await trx.rawQuery('SELECT pg_advisory_xact_lock(hashtext(?))', [key])
        if (await trx.from('release_notices').where('key', key).first()) return
        log((apply ? 'Queuing: ' : 'Would queue: ') + title)
        if (!apply) return
        await notify(title)
        await trx.table('release_notices').insert({ key })
      })
    } catch {
      failed('Release webhook delivery for ' + key)
    }
  }
  log(
    (apply ? 'Check' : 'Preview') + ' complete · ' + today + ' Sydney · ' + failures + ' failures'
  )
  return failures
}
