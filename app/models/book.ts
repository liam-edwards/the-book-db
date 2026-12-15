import { DateTime } from 'luxon'
import { BaseModel, column, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import fs from 'node:fs/promises'
import path from 'node:path'
import Author from '#models/author'
import Series from '#models/series'
import Link from '#models/link'
import ReadLog from '#models/read_log'
import Tag from '#models/tag'
import OwnedStatus from '#models/owned_status'
import AiJob from '#models/ai_job'

export default class Book extends BaseModel {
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
  
  async deleteOldImages() {
    const id = this.id
    const pattern = RegExp(`${id}_w\\d+.jpg$`)
    const sourcePath = path.join(process.cwd(), 'public', 'images', 'cache', 'books')
    const baseImage = path.join(process.cwd(), 'public', 'images', 'books', `${id}.jpg`)
    
    const allFiles = await fs.readdir(sourcePath)
    const files = allFiles.filter(f => pattern.test(f))
    
    await fs.unlink(baseImage)
    for (const file of files) {
      const filePath = path.join(sourcePath, file)
      await fs.unlink(filePath)
    }
  }
}
