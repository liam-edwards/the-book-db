import { DateTime } from 'luxon'
import { BaseModel, column, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import Author from '#models/author'
import Series from '#models/series'
import Link from '#models/link'
import ReadLog from '#models/read_log'
import Tag from '#models/tag'
import OwnedStatus from '#models/owned_status'
import AiJob from '#models/ai_job'

export default class Book extends BaseModel {
  @column()
  declare remind: boolean
  @column()
  declare refreshMetadata: boolean
  @manyToMany(() => Tag, { pivotTable: 'effective_book_tags' })
  declare effectiveTags: ManyToMany<typeof Tag>

  serializeExtras = true

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare title: string

  @column()
  declare blurb: string | null

  @column()
  declare pageCount: number | null

  @column.date()
  declare releaseDate: DateTime | null

  @column()
  declare imageUrl: string | null

  @column({ serializeAs: null })
  declare coverHash: string | null

  @column()
  declare epubPath: string | null

  @column()
  declare aiImportStatus: 'queued' | 'processing' | 'complete' | 'failed' | null

  @manyToMany(() => Author, {
    pivotTable: 'author_books',
  })
  declare authors: ManyToMany<typeof Author>

  @manyToMany(() => Series, {
    pivotColumns: ['order'],
  })
  declare series: ManyToMany<typeof Series>

  @manyToMany(() => Tag, {
    pivotTable: 'book_tags',
  })
  declare tags: ManyToMany<typeof Tag>

  @hasMany(() => Link)
  declare links: HasMany<typeof Link>

  @hasMany(() => ReadLog)
  declare readLogs: HasMany<typeof ReadLog>

  @hasMany(() => OwnedStatus)
  declare ownedStatuses: HasMany<typeof OwnedStatus>

  @hasMany(() => AiJob)
  declare aiJobs: HasMany<typeof AiJob>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
