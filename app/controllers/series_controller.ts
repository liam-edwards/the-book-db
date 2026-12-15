import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import Series from '#models/series'
import Tag from '#models/tag'
import { coverSet } from '#services/series_covers'
import { pendingDiscoveries } from '#services/discoveries'
import { asinOf } from '#services/amazon'

export default class SeriesController {
  async index({ inertia }: HttpContext) {
    const all = await Series.query().preload('books', (q) =>
      q.select(
        'books.id',
        'books.release_date',
        'books.page_count',
        'books.image_url',
        'books.cover_hash'
      )
    )
    // Count each volume once, including when it has multiple reads or a reread in progress.
    const history = await db
      .from('read_logs')
      .where((q) => q.whereNotNull('start_date').orWhereNotNull('finish_date'))
      .groupBy('book_id')
      .select('book_id', db.raw('bool_or(finish_date IS NOT NULL) AS finished'))
    const progress = new Map(history.map((row) => [Number(row.book_id), row.finished]))
    const pending = await pendingDiscoveries()
    const series = all.map((s) => {
      const readStatus =
        s.books.length && s.books.every((b) => progress.get(b.id))
          ? 'Read'
          : s.books.some((b) => progress.has(b.id))
            ? 'Started'
            : 'Unread'
      const { key, candidates } = coverSet(s.books)
      const dates = s.books
        .flatMap((b) => (b.releaseDate ? [b.releaseDate.toISODate()!] : []))
        .sort()
      return {
        id: s.id,
        createdAt: s.createdAt?.toISO() ?? null,
        name: s.name,
        status: s.status,
        readStatus,
        watched: !!s.watchFrom,
        pendingCount: pending.get(s.id)?.length ?? 0,
        cover: candidates.length ? key : null,
        count: s.books.length,
        pages: s.books.reduce((n, b) => n + (b.pageCount || 0), 0),
        first: dates[0],
        last: dates.at(-1),
      }
    })
    return inertia.render('series/index', { series })
  }

  async show({ inertia, params }: HttpContext) {
    const series = await Series.query()
      .where('id', params.id)
      .preload('tags')
      .preload('books', (q) =>
        q
          .preload('authors')
          .preload('effectiveTags')
          .preload('series')
          .preload('links')
          .preload('readLogs')
          .preload('ownedStatuses')
      )
      .firstOrFail()
    const pending = await pendingDiscoveries(series.id)
    const discoveries = pending.get(series.id) ?? []
    return inertia.render('series/show', { series, discoveries })
  }

  async dismiss({ params, request, response }: HttpContext) {
    await db
      .from('series_discoveries')
      .where('series_id', params.id)
      .where('asin', request.input('asin'))
      .update({ dismissed: true })
    return response.redirect('/series/' + params.id)
  }

  async create({ inertia }: HttpContext) {
    return inertia.render('series/create', { tags: await Tag.all() })
  }

  async edit({ inertia, params }: HttpContext) {
    const series = await Series.findOrFail(params.id)
    await series.load('tags')
    return inertia.render('series/edit', { series, tags: await Tag.all() })
  }

  async store(ctx: HttpContext) {
    return this.save(ctx)
  }
  async update(ctx: HttpContext) {
    return this.save(ctx, ctx.params.id)
  }

  private async save({ request, response }: HttpContext, id?: number) {
    const raw = String(request.input('amazonAsin') ?? '').trim()
    const asin = asinOf(raw)
    if (raw && !asin)
      return response.badRequest('Use an Amazon series /dp/ URL or a ten-character ASIN.')
    if (!String(request.input('name') ?? '').trim())
      return response.badRequest('Enter a series name.')
    const autoAdd = !!request.input('autoAdd')
    if (autoAdd && !asin)
      return response.badRequest('Enter an Amazon series ASIN to enable auto-add.')
    const tags = String(request.input('tags') ?? '')
      .split(',')
      .filter(Boolean)
      .map(Number)
    const series = await db.transaction(async (trx) => {
      const s = id ? await Series.findOrFail(id, { client: trx }) : new Series()
      s.useTransaction(trx)
      s.name = request.input('name').trim()
      s.status = request.input('status')
      const today = DateTime.now().setZone('Australia/Sydney').startOf('day')
      s.watchFrom = request.input('watch') ? (s.watchFrom ?? today) : null
      const existingStart = s.amazonAsin === asin ? s.autoAddFrom : null
      s.autoAddFrom = autoAdd ? (existingStart ?? today) : null
      s.amazonAsin = asin
      s.autoAdd = autoAdd
      await s.save()
      await s.related('tags').sync(tags)
      return s
    })
    return response.redirect().toRoute('series.show', { id: series.id })
  }
}
