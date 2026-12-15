import type { HttpContext } from '@adonisjs/core/http'
import { Readable } from 'node:stream'
import fs from 'node:fs/promises'
import path from 'node:path'
import Book from '#models/book'
import Tag from '#models/tag'
import Author from '#models/author'
import Series from '#models/series'

import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import env from '#start/env'
import { notificationsEnabled } from '#services/notifications'
import { replaceCover } from '#services/book_covers'
import { asinOf, amazonURL, lookup, previewFailure } from '#services/amazon'

const ids = (value: unknown) => [
  ...new Set(
    String(value ?? '')
      .split(',')
      .filter(Boolean)
      .map(Number)
  ),
]
const methods = ['Paperback', 'Hardcover', 'Audible', 'Kindle', 'Kindle Unlimited'] as const
const date = (value: string | null) => (value ? DateTime.fromISO(value) : null)

export default class BooksController {
  async read(ctx: HttpContext) {
    return this.index(ctx, 'Read')
  }
  async owned(ctx: HttpContext) {
    return this.index(ctx, 'Owned')
  }
  async index({ inertia }: HttpContext, section = 'Books') {
    const query = Book.query()
      .select('id', 'created_at', 'title', 'image_url', 'release_date', 'page_count')
      .preload('authors', (q) => q.select('authors.id', 'authors.name'))
      .preload('effectiveTags', (q) => q.select('tags.id', 'tags.name'))
      .preload('series', (q) => q.select('series.id', 'series.name', 'series.status'))
      .preload('readLogs')
      .preload('ownedStatuses')
    if (section === 'Read') query.whereHas('readLogs', (q) => q.whereNotNull('finish_date'))
    if (section === 'Owned') query.has('ownedStatuses')
    const [books, authors, tags, series] = await Promise.all([
      query,
      Author.query().select('id', 'name'),
      Tag.all(),
      Series.all(),
    ])
    return inertia.render('books/index', { books, authors, tags, series, section })
  }

  async reminder({ request, params, response }: HttpContext) {
    if (!notificationsEnabled) return response.notFound()
    const book = await Book.findOrFail(params.id)
    book.remind = !!request.input('remind')
    await book.save()
    return response.redirect('/books/' + book.id)
  }

  async preview({ request, response }: HttpContext) {
    if (!env.get('AMAZON_LOOKUP'))
      return response.badRequest({ error: 'Amazon lookup is disabled. Enabled AMAZON_LOOKUP in .env.' })
    const asin = asinOf(request.input('asin'))
    if (!asin)
      return response.badRequest({ error: 'Use an Amazon /dp/ URL or a ten-character ASIN.' })
    const seriesId = Number(request.input('seriesId'))
    const discovery =
      Number.isSafeInteger(seriesId) && seriesId > 0
        ? await db
            .from('series_discoveries')
            .where({ series_id: seriesId, asin, dismissed: false })
            .select(
              'metadata',
              'title',
              'position',
              db.raw("to_char(release_date, 'YYYY-MM-DD') as day")
            )
            .first()
        : null
    if (discovery?.metadata?.asin === asin && request.input('fresh') !== true) {
      return response.json({ ...discovery.metadata, source: 'discovery' })
    }

    let listing
    try {
      listing = await lookup(asin)
    } catch (error) {
      const problem = `Amazon AU (${asin}): ${previewFailure(error)}`
      if (!discovery || request.input('fresh') === true)
        return response.badGateway({ error: problem })
      // Older discoveries have only a title, date and possibly a position.
      return response.json({
        asin,
        url: amazonURL(asin),
        title: discovery.title,
        releaseDate: discovery.day,
        position: discovery.position,
        authors: [],
        source: 'partial',
        problem,
      })
    }
    return response.json(listing)
  }

  async show({ inertia, params }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .preload('authors')
      .preload('series')
      .preload('tags')
      .preload('effectiveTags')
      .preload('links')
      .preload('readLogs')
      .preload('ownedStatuses')
      .firstOrFail()
    return inertia.render('books/show', {
      book,
    })
  }

  async create({ inertia }: HttpContext) {
    const tags = await Tag.all()
    const authors = await Author.all()
    const series = await Series.all()
    return inertia.render('books/create', {
      tags,
      authors,
      series,
    })
  }

  async store(ctx: HttpContext) {
    return this.save(ctx)
  }
  async update(ctx: HttpContext) {
    return this.save(ctx, ctx.params.id)
  }

  private async save({ request, response }: HttpContext, id?: number) {
    const title = String(request.input('title') ?? '').trim()
    const releaseDate = date(request.input('releaseDate'))
    const pages = Number(request.input('pageCount') || 0)
    if (!title || releaseDate?.isValid === false || !Number.isInteger(pages) || pages < 0)
      return response.badRequest('Invalid book details')
    const series: Record<number, { order: number | null }> = {}
    for (const item of String(request.input('series') ?? '')
      .split(';')
      .filter(Boolean)) {
      const [key, order] = item.split(':')
      if (order && !Number.isFinite(Number(order)))
        return response.badRequest('Invalid series order')
      series[Number(key)] = { order: order ? Number(order) : null }
    }
    const links = String(request.input('links') ?? '')
      .split(';')
      .filter(Boolean)
      .map((item) => {
        const [name, url] = item.split('|')
        const asin = name === 'Amazon' ? asinOf(url) : null
        return { name, url: asin ? amazonURL(asin) : url }
      })
    if (links.some((l) => !/^https?:\/\//i.test(l.url)))
      return response.badRequest('Links must use HTTP or HTTPS.')
    if (request.input('refreshMetadata') && !links.some((l) => asinOf(l.url)))
      return response.badRequest('Add an Amazon product link to enable scheduled refreshes.')
    const owned = ids(request.input('owned'))
      .map((i) => ({ method: methods[i - 1] }))
      .filter((x) => x.method)
    const { book, changed } = await db.transaction(async (trx) => {
      const b = id
        ? await Book.query({ client: trx }).where('id', id).forUpdate().firstOrFail()
        : new Book()
      b.useTransaction(trx)
      const imageUrl = request.input('imageUrl') || null
      const invalidate = !!id && b.imageUrl !== imageUrl
      if (invalidate) b.coverHash = null
      b.merge({
        title,
        blurb: String(request.input('blurb') ?? '')
          .trim()
          .split(/\r?\n/)
          .filter((x) => x.trim())
          .join('\n'),
        pageCount: pages || null,
        releaseDate,
        imageUrl,
        remind: notificationsEnabled ? !!request.input('remind') : (b.remind ?? false),
        refreshMetadata: !!request.input('refreshMetadata'),
      })
      await b.save()
      await b.related('authors').sync(ids(request.input('authors')))
      await b.related('series').sync(series)
      await b.related('tags').sync(ids(request.input('tags')))
      await b.related('links').query().delete()
      if (links.length) await b.related('links').createMany(links)
      await b.related('ownedStatuses').query().delete()
      if (owned.length) await b.related('ownedStatuses').createMany(owned)
      return { book: b, changed: invalidate }
    })
    if (changed) await replaceCover(book.id)
    return response.redirect().toRoute('books.show', { id: book.id })
  }

  async edit({ inertia, params }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .preload('authors')
      .preload('series')
      .preload('tags')
      .preload('links')
      .preload('ownedStatuses')
      .firstOrFail()
    const tags = await Tag.all()
    const authors = await Author.all()
    const series = await Series.all()
    return inertia.render('books/edit', {
      book,
      tags,
      authors,
      series,
    })
  }

  async updateLogs({ params, request, response }: HttpContext) {
    const logs = String(request.input('readLogs') ?? '')
      .split(';')
      .filter(Boolean)
      .map((row) => {
        const [start, finish] = row.split(':')
        return { startDate: date(start), finishDate: date(finish) }
      })
      .filter((l) => l.startDate || l.finishDate)
    if (
      logs.some(
        (l) =>
          l.startDate?.isValid === false ||
          l.finishDate?.isValid === false ||
          (l.startDate && l.finishDate && l.startDate > l.finishDate)
      )
    )
      return response.badRequest('Check the dates. Finish cannot be before start.')
    await db.transaction(async (trx) => {
      const book = await Book.query({ client: trx })
        .where('id', params.id)
        .forUpdate()
        .firstOrFail()
      await book.related('readLogs').query().delete()
      if (logs.length) await book.related('readLogs').createMany(logs)
    })
    return response.redirect('/books/' + params.id)
  }

  async bulkEdit({ request, response }: HttpContext) {
    await db.transaction(async (trx) => {
      for (const id of ids(request.input('books'))) {
        const book = await Book.findOrFail(id, { client: trx })
        for (const rel of ['authors', 'tags'] as const) {
          const values = ids(request.input('edit-' + rel))
          const mode = request.input('edit-' + rel + '-mode')
          if (mode === 'Overwrite') await book.related(rel).sync(values)
          else if (values.length && mode === 'Remove') await book.related(rel).detach(values)
          else if (values.length && mode === 'Add') await book.related(rel).sync(values, false)
        }
      }
    })
    return response.redirect().toRoute('books.index')
  }

  async uploadEpub({ params, request, response }: HttpContext) {
    const book = await Book.query().where('id', params.id).firstOrFail()

    const epub = request.file('epub', {
      extnames: ['epub'],
    })

    if (!epub || !epub.isValid) {
      return response.badRequest({ error: 'Select a valid EPUB.' })
    }

    const savePath = path.join(process.cwd(), 'public', 'epubs', `${book.id}.epub`)
    await epub.move(path.dirname(savePath), {
      name: path.basename(savePath),
      overwrite: true,
    })

    if (epub.state !== 'moved') return response.badRequest({ error: 'Could not save this EPUB.' })
    await db.transaction(async (trx) => {
      book.useTransaction(trx)
      book.epubPath = savePath
      book.aiImportStatus = 'queued'
      await book.save()
      await book.related('aiJobs').create({ status: 'queued' })
    })
    return response.json({
      message: 'EPUB uploaded successfully',
      path: savePath,
    })
  }

  async getEpub({ params, response }: HttpContext) {
    const book = await Book.query().where('id', params.id).firstOrFail()

    const epubPath = book.epubPath

    if (!epubPath) {
      return response.json({
        error: 'No epub has been uploaded for book.',
      })
    }

    response.header('Content-Type', 'application/epub+zip')
    try {
      const buf = await fs.readFile(epubPath)
      return response.stream(Readable.from(buf))
    } catch {}

    return response.json({
      error: 'The epub could not be streamed.',
    })
  }
}
