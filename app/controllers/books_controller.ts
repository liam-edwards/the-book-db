import type { HttpContext } from '@adonisjs/core/http'
import { Readable } from 'stream'
import fs from 'node:fs/promises'
import path from 'node:path'
import Book from '#models/book'
import Tag from '#models/tag'
import Author from '#models/author'
import Series from '#models/series'

export default class BooksController {
  async index({ inertia }: HttpContext) {
    const books = await Book.query()
      .preload('authors')
      .preload('tags')
      .preload('series')
      .preload('readLogs')
      .preload('ownedStatuses')
    const authors = await Author.all()
    const tags = await Tag.all()
    const series = await Series.all()
    return inertia.render('books/index',  {
      books,
      authors, tags, series,
    })
  }

  async show({ inertia, params }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .preload('authors')
      .preload('series')
      .preload('tags')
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
      tags, authors, series,
    })
  }

  async store({ request, response }: HttpContext) {
    const book = await Book.create({
      title: request.input('title'),
      blurb: (request.input('blurb', '') ?? '').trim().split('\n').filter((p: string) => p.trim().length > 0).join('\n'),
      pageCount: request.input('pageCount', null),
      releaseDate: request.input('releaseDate', null),
      imageUrl: request.input('imageUrl', null),
    })
    const authorInput = (request.input('authors', '') ?? '').trim().split(',').filter((v: string[]) => v.length)
    const seriesInput = (request.input('series', '') ?? '').trim().split(';').filter((v: string[]) => v.length)
    const tagInput = (request.input('tags', '') ?? '').trim().split(',').filter((v: string[]) => v.length)
    const linksInput: string[] = (request.input('links', '') ?? '').trim().split(';').filter((v: string[]) => v.length)
    const ownedInput: number[] = (request.input('owned', '') ?? '').trim().split(',').filter((v: string[]) => v.length).map(Number)

    if (authorInput.length) {
      await book.related('authors').attach(authorInput.map(Number))
    }
    if (seriesInput.length) {
      const seriesRelation: Record<number, { order: number | undefined }> = {}
      seriesInput.forEach((v: string) => {
        let parts = v.split(':')
        if (parts.length === 2) {
          seriesRelation[parseInt(parts[0])] = { order: parseFloat(parts[1]) }
        } else {
          seriesRelation[parseInt(parts[0])] = { order: undefined }
        }
      })
      await book.related('series').attach(seriesRelation)
    }
    if (tagInput.length) {
      await book.related('tags').attach(tagInput.map(Number))
    }
    if (linksInput.length) {
      await book.related('links').createMany(linksInput.map(link => this.formatLink(link)))
    }
    if (ownedInput.length) {
      const ownMethods = [{ id: 1, name: 'Paperback' }, { id: 2, name: 'Hardcover' }, { id: 3, name: 'Audible' }, { id: 4, name: 'Kindle' }, { id: 5, name: 'Kindle Unlimited' }]
      const methods: { method: 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited' }[] = ownedInput.map(id => ({ method: ownMethods.find(m => m.id === id)!.name as 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited' }))
      await book.related('ownedStatuses').createMany(methods)
    }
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
      tags, authors, series,
    })
  }

  async update({ params, request, response }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .preload('links')
      .firstOrFail()
    book.title = request.input('title')
    book.blurb = (request.input('blurb', '') ?? '').trim().split('\n').filter((p: string) => p.trim().length > 0).join('\n')
    book.pageCount = request.input('pageCount', null)
    book.releaseDate = request.input('releaseDate', null)
    const newBookUrl = request.input('imageUrl', null)
    if (newBookUrl !== book.imageUrl) {
      if (book.imageUrl) {
        await book.deleteOldImages()
      }
      book.imageUrl = newBookUrl
    }

    const authorInput = (request.input('authors', '') ?? '').trim().split(',').filter((v: string[]) => v.length)
    const seriesInput = (request.input('series', '') ?? '').trim().split(';').filter((v: string[]) => v.length)
    const tagInput = (request.input('tags', '') ?? '').trim().split(',').filter((v: string[]) => v.length)
    const linksInput: string[] = (request.input('links', '') ?? '').trim().split(';').filter((v: string[]) => v.length)
    const ownedInput: number[] = (request.input('owned', '') ?? '').trim().split(',').filter((v: string[]) => v.length).map(Number)

    if (authorInput) {
      await book.related('authors').sync(authorInput.map(Number))
    }
    if (seriesInput) {
      const seriesRelation: Record<number, { order: number | undefined }> = {}
      seriesInput.forEach((v: string) => {
        let parts = v.split(':')
        if (parts.length === 2) {
          seriesRelation[parseInt(parts[0])] = { order: parseFloat(parts[1]) }
        } else {
          seriesRelation[parseInt(parts[0])] = { order: undefined }
        }
      })
      await book.related('series').sync(seriesRelation)
    }
    if (tagInput) {
      await book.related('tags').sync(tagInput.map(Number))
    }
    if (linksInput) {
      await book.related('links').query().delete()

      await book.related('links').createMany(linksInput.map(link => this.formatLink(link)))
    }
    if (ownedInput) {
      await book.related('ownedStatuses').query().delete()

      const ownMethods = [{ id: 1, name: 'Paperback' }, { id: 2, name: 'Hardcover' }, { id: 3, name: 'Audible' }, { id: 4, name: 'Kindle' }, { id: 5, name: 'Kindle Unlimited' }]
      const methods: { method: 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited' }[] = ownedInput.map(id => ({ method: ownMethods.find(m => m.id === id)!.name as 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited' }))
      await book.related('ownedStatuses').createMany(methods)
    }
    await book.save()
    return response.redirect().toRoute('books.show', { id: book.id })
  }

  async updateLogs({ params, request, response }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .preload('readLogs')
      .firstOrFail()
    const logs = (request.input('readLogs', '') ?? '').trim().split(';').map((v: string) => {
      const [startDate, finishDate] = v.split(':').map(s => s === '' ? null : s)
      return { startDate, finishDate }
    })
    await book.related('readLogs').query().delete()
    await book.related('readLogs').createMany(logs)
    return response.redirect().toRoute('books.show', { id: book.id })
  }

  async bulkEdit({ request, response }: HttpContext) {
    const bookIds: number[] = (request.input('books', '') ?? '').trim().split(',').filter((v: string[]) => v.length).map(Number)
    const authorInput: number[] = (request.input('edit-authors', '') ?? '').trim().split(',').filter((v: string[]) => v.length).map(Number)
    const authorMode = request.input('edit-authors-mode', 'Add')
    const tagInput: number[] = (request.input('edit-tags', '') ?? '').trim().split(',').filter((v: string[]) => v.length).map(Number)
    const tagMode = request.input('edit-tags-mode', 'Add')
    // const seriesInput = (request.input('edit-series', '') ?? '').trim().split(';').filter((v: string[]) => v.length)
    // const seriesMode = request.input('edit-series-mode', 'add')

    for (const id of bookIds) {
      const book = await Book.findOrFail(id)
      // Authors
      if (authorMode === 'Add') {
        await book.related('authors').sync(authorInput, false)
      } else if (authorMode === 'Remove') {
        await book.related('authors').detach(authorInput)
      } else if (authorMode === 'Overwrite') {
        await book.related('authors').sync(authorInput)
      }

      // Tags
      if (tagMode === 'Add') {
        await book.related('tags').sync(tagInput, false)
      } else if (tagMode === 'Remove') {
        await book.related('tags').detach(tagInput)
      } else if (tagMode === 'Overwrite') {
        await book.related('tags').sync(tagInput)
      }

      await book.save()
    }
    return response.redirect().toRoute('books.index')
  }
  
  async uploadEpub({ params, request, response }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .preload('aiJobs')
      .firstOrFail()
    
    const epub = request.file('epub', {
        extnames: ['epub'],
    })
    
    if (!epub) {
      // TODO: error
    }
    
    const savePath = path.join(process.cwd(), 'public', 'epubs', `${book.id}.epub`)
    await epub.move(path.dirname(savePath), {
      name: path.basename(savePath),
      overwrite: true,
    })
    
    book.epubPath = savePath
    book.aiImportStatus = 'queued'
    await book.save()
    await book.related('aiJobs').create()
    return response.json({
      message: 'EPUB uploaded successfully',
      path: savePath,
    })
  }
  
  async getEpub({ params, response }: HttpContext) {
    const book = await Book.query()
      .where('id', params.id)
      .firstOrFail()
    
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

  async test({ response }: HttpContext) {
    const logs = ``.split('\n').map(line => line.split('\t'))
    let couldntFindList: string[] = []
    let invalidMethodList: { bookName: string, method: string }[] = []
    for (const line of logs) {
      const bookName = line[0]
      const book = await Book.findBy('title', bookName)
      if (!book) {
        couldntFindList.push(bookName)
        continue
      }
      const method = line[1]
      if (!['Paperback', 'Hardcover', 'Audible', 'Kindle', 'Kindle Unlimited'].includes(method)) {
        invalidMethodList.push({ bookName, method })
        continue
      }
      await book.related('ownedStatuses').create({
        method: method as 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited',
      })
    }
    return response.json({ couldntFindList, invalidMethodList })
  }

  private formatLink(link: string): { name: string, url: string } {
    let [name, url] = link.split('|')
    if (name !== 'Amazon') {
      return { name, url }
    }
    if (url.includes('?')) url = url.split('?')[0]
    if (url.endsWith('/')) url = url.slice(0, -1)
    const code = url.match(/([A-Z0-9]+)$/)[1]
    url = `https://www.amazon.com.au/dp/${code}`
    return { name, url }
  }
}
