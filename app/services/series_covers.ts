import { createHash } from 'node:crypto'
import type Book from '#models/book'

export function coverSet<
  T extends Pick<Book, 'id' | 'imageUrl' | '$extras'> & { coverHash?: string | null },
>(books: T[]) {
  const order = (b: T) => Number(b.$extras.pivot_order ?? Infinity)
  const candidates = books
    .filter((b) => b.imageUrl)
    .sort((a, b) => {
      const main = (v: T) => Number(Number.isInteger(order(v)) && order(v) > 0)
      return main(b) - main(a) || order(a) - order(b) || a.id - b.id
    })
    .slice(0, 5)
  const key = createHash('sha256')
    // Preserve existing keys until a selected cover actually changes.
    .update(
      JSON.stringify(
        candidates.map((b) => (b.coverHash ? [b.id, b.imageUrl, b.coverHash] : [b.id, b.imageUrl]))
      )
    )
    .digest('hex')
    .slice(0, 24)
  return { candidates, key }
}
