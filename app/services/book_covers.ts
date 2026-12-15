import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import axios from 'axios'
import sharp from 'sharp'
import type Book from '#models/book'

export const imageRoot = path.join(process.cwd(), 'public', 'images')
export const originalFile = (id: number) => path.join(imageRoot, 'books', id + '.jpg')

export async function writeImage(file: string, data: Buffer) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  const temp = file + '.' + randomUUID()
  try {
    await fs.writeFile(temp, data)
    await fs.rename(temp, file)
  } finally {
    await fs.rm(temp, { force: true })
  }
}

// Use the same conversion for an ordinary cold download and for cover comparisons.
export async function downloadCover(url: string, maxRedirects = 3) {
  if (!/^https?:\/\//i.test(url)) throw Error('Missing image')
  const { data } = await axios.get<Buffer>(url, {
    responseType: 'arraybuffer',
    timeout: 10000,
    maxContentLength: 15000000,
    maxRedirects,
  })
  try {
    return await sharp(data, { limitInputPixels: 40000000 }).jpeg({ quality: 92 }).toBuffer()
  } catch {
    throw Error('Amazon cover could not be decoded as an image')
  }
}

const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')

// The listing parser restricts these URLs to Amazon image hosts. Do not follow
// redirects away from that allowlist. A failed download leaves the old file alone.
export async function checkCover(book: Pick<Book, 'id' | 'imageUrl' | 'coverHash'>, url: string) {
  const data = await downloadCover(url, 0)
  const current = await fs.readFile(originalFile(book.id)).catch((error) => {
    if (error.code !== 'ENOENT') throw error
    return null
  })
  return coverChange(book, url, data, current)
}

export function coverChange(
  book: Pick<Book, 'imageUrl' | 'coverHash'>,
  url: string,
  data: Buffer,
  current: Buffer | null
) {
  const hash = digest(data)
  if (
    url === book.imageUrl &&
    current &&
    digest(current) === hash &&
    (!book.coverHash || book.coverHash === hash)
  )
    return null
  return { data, hash, url }
}

export async function replaceCover(id: number, data?: Buffer) {
  const cache = path.join(imageRoot, 'cache', 'books')
  const pattern = new RegExp('^' + id + '(_w[0-9]+)?[.](jpg|avif|webp)$')
  const files = await fs.readdir(cache).catch((error) => {
    if (error.code === 'ENOENT') return [] as string[]
    throw error
  })
  for (const name of files.filter((n) => pattern.test(n)))
    await fs.rm(path.join(cache, name), { force: true })
  if (data) await writeImage(originalFile(id), data)
  else await fs.rm(originalFile(id), { force: true })
}
