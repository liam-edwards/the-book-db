import type { HttpContext } from '@adonisjs/core/http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { imageRoot as root, originalFile, writeImage, downloadCover } from '#services/book_covers'
import sharp from 'sharp'
import Book from '#models/book'
import Series from '#models/series'
import { coverSet } from '#services/series_covers'

const jobs = new Map<string, Promise<Buffer>>()
async function cached(file: string, make: () => Promise<Buffer>) {
  try {
    return await fs.readFile(file)
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  if (!jobs.has(file)) {
    jobs.set(
      file,
      (async () => {
        const data = await make()
        await writeImage(file, data)
        return data
      })().finally(() => jobs.delete(file))
    )
  }
  return jobs.get(file)!
}

// Limit simultaneous cold downloads across all series.
let active = 0
const queue: Array<() => void> = []
async function download(book: Book) {
  if (!book.imageUrl || !/^https?:\/\//i.test(book.imageUrl)) throw Error('Missing image')
  if (active >= 4) await new Promise<void>((resolve) => queue.push(resolve))
  else active++
  try {
    return await downloadCover(book.imageUrl)
  } finally {
    const next = queue.shift()
    if (next) next()
    else active--
  }
}

function original(id: number, book?: Book) {
  return cached(originalFile(id), async () => download(book ?? (await Book.findOrFail(id))))
}

async function compose(books: Book[]) {
  const n = books.length
  const layers = await Promise.all(
    books.map(async (book, i) => {
      const centre = n === 5 && !i
      const width = n === 1 ? 320 : centre || n < 4 ? 224 : 160
      const height = width * 1.5
      const corner = i - (n === 5 ? 1 : 0)
      const left = centre ? 48 : n < 4 ? (i * 96) / (n - 1 || 1) : (corner % 2) * 160
      const top = centre ? 72 : n < 4 ? (i * 144) / (n - 1 || 1) : Math.floor(corner / 2) * 240
      const input = await sharp(await original(book.id, book))
        .resize(width, height)
        .toBuffer()
      return { input, left, top }
    })
  )
  return sharp({ create: { width: 320, height: 480, channels: 3, background: '#27243d' } })
    .composite(layers.reverse())
    .webp({ quality: 78 })
    .toBuffer()
}

export default class ImagesController {
  async book({ params, request, response }: HttpContext) {
    const w = Math.max(1, Math.min(Number.parseInt(request.input('w')) || 406, 800))
    const fmt = request.input('fmt')
    const ext = fmt === 'avif' ? 'avif' : fmt === 'webp' ? 'webp' : 'jpg'
    const file = path.join(root, 'cache', 'books', params.id + '_w' + w + '.' + ext)
    try {
      const data = await cached(file, async () => {
        const pipe = sharp(await original(params.id)).resize({ width: w, withoutEnlargement: true })
        return (
          ext === 'webp'
            ? pipe.webp({ quality: 72 })
            : ext === 'avif'
              ? pipe.avif()
              : pipe.jpeg({ quality: 76 })
        ).toBuffer()
      })
      response.header('Cache-Control', 'private, no-cache')
      return response.type(ext === 'jpg' ? 'image/jpeg' : 'image/' + ext).send(data)
    } catch {
      return response.notFound()
    }
  }

  async series({ params, request, response }: HttpContext) {
    // A content-addressed URL remains valid even after the series changes.
    const version = String(request.input('v') ?? '')
    if (/^[a-f0-9]{24}$/.test(version)) {
      const file = path.join(root, 'cache', 'series', params.id + '-' + version + '.webp')
      try {
        const data = await fs.readFile(file)
        response.header('Cache-Control', 'private, max-age=31536000, immutable')
        return response.type('image/webp').send(data)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
    }
    const s = await Series.query()
      .where('id', params.id)
      .preload('books', (q) => q.select('books.id', 'books.image_url', 'books.cover_hash'))
      .firstOrFail()
    const { key, candidates } = coverSet(s.books)
    if (!candidates.length) return response.notFound()
    try {
      const data = await cached(
        path.join(root, 'cache', 'series', s.id + '-' + key + '.webp'),
        () => compose(candidates)
      )
      if (request.input('v') === key)
        response.header('Cache-Control', 'private, max-age=31536000, immutable')
      return response.type('image/webp').send(data)
    } catch {
      // A temporary failure must not be cached as a permanent partial collage.
      for (const b of candidates) {
        try {
          return response.type('image/jpeg').send(await fs.readFile(originalFile(b.id)))
        } catch {}
      }
      return response.notFound()
    }
  }
}
