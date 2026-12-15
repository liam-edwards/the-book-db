import db from '@adonisjs/lucid/services/db'
import { asinOf, reviewPosition } from './amazon.js'

type Discovery = { series_id: number; asin: string; title: string; position: number | null }

// Match the release checker. An ASIN already linked to any book is no longer pending.
export async function pendingDiscoveries(seriesId?: number) {
  const query = db.from('series_discoveries').where('dismissed', false)
  if (seriesId !== undefined) query.where('series_id', seriesId)
  const rows: Discovery[] = await query.select('series_id', 'asin', 'title', 'position')
  const grouped = new Map<number, Discovery[]>()
  if (!rows.length) return grouped
  const links = await db.from('links').whereNotNull('book_id').select('url')
  const known = new Set(links.map((link) => asinOf(link.url)))
  for (const row of rows) {
    if (known.has(row.asin)) continue
    const entries = grouped.get(row.series_id) ?? []
    row.position ??= reviewPosition(row.title)
    entries.push(row)
    grouped.set(row.series_id, entries)
  }
  return grouped
}
