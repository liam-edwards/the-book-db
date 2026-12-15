import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import Book from '#models/book'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class AiJob extends BaseModel {
  static table = 'ai_jobs'
  
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare bookId: number
  
  @belongsTo(() => Book)
  declare book: BelongsTo<typeof Book>
  
  @column()
  declare status: 'queued' | 'processing' | 'complete' | 'failed'
  
  @column()
  declare attempts: number
  
  @column()
  declare error: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
  
  @column.dateTime()
  declare completedAt: DateTime | null
}
