import type { HttpContext, Response } from '@adonisjs/core/http'
import { Readable } from 'stream'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import axios from 'axios'
import Book from '#models/book'


export default class ImagesController {
  public async book({ params, request, response }: HttpContext) {
    const id = params.id
    const w = Math.max(1, Math.min(parseInt(request.input('w') || '0') || 0, 800))
    const fmt = (request.input('fmt') || '').toLowerCase() as 'avif'|'webp'|'jpg'|'jpeg'|'png'|''

    const sourcePath = path.join(process.cwd(), 'public', 'images', 'books', `${id}.jpg`)
    try {
      await fs.access(sourcePath)
    } catch {
      // return response.status(404)
      await this.downloadImage(await Book.findOrFail(id), response)
    }

    // Build a cache file path (e.g. public/images/cache/books/123_w240_webp)
    const ext = fmt === 'avif' ? 'avif' : fmt === 'webp' ? 'webp' : 'jpg'
    const cacheName = `${id}${w ? `_w${w}` : ''}.${ext}`
    const cachePath = path.join(process.cwd(), 'public', 'images', 'cache', 'books', cacheName)

    response.header('Content-Type', `image/${ext}`)
    try {
      const buf = await fs.readFile(cachePath)
      return response.stream(Readable.from(buf))
    } catch { /* cache miss */ }

    let pipeline = sharp(sourcePath)
    if (w) pipeline = pipeline.resize({ width: w, withoutEnlargement: true })
    switch (ext) {
      case 'avif': pipeline = pipeline.avif({ quality: 50 }); break
      case 'webp': pipeline = pipeline.webp({ quality: 60 }); break
      default:     pipeline = pipeline.jpeg({ quality: 72, mozjpeg: true })
    }

    const out = await pipeline.toBuffer()
    await fs.mkdir(path.dirname(cachePath), { recursive: true })
    await fs.writeFile(cachePath, out)

    return response.stream(Readable.from(out))
  }

  private async downloadImage(book: Book, response: Response) {
    const id = book.id
    const url = book.imageUrl
    if (!url) {
      return response.status(404)
    }
    const img = await axios.get(url, { responseType: 'stream' })
    await fs.mkdir(path.join(process.cwd(), 'public', 'images', 'books'), { recursive: true})
    await fs.writeFile(path.join(process.cwd(), 'public', 'images', 'books', `${id}.jpg`), img.data)
  }
}
