import { DateTime } from 'luxon'
import { BaseModel, column, manyToMany } from '@adonisjs/lucid/orm'
import Book from '#models/book'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'

import Tag from '#models/tag'
export default class Series extends BaseModel {
  @column.date()
  declare watchFrom: DateTime | null
  @column()
  declare amazonAsin: string | null
  @column()
  declare autoAdd: boolean
  @column.date({ serializeAs: null })
  declare autoAddFrom: DateTime | null
  @manyToMany(() => Tag, { pivotTable: 'series_tags' })
  declare tags: ManyToMany<typeof Tag>

  serializeExtras = true

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare status: 'Ongoing' | 'Finished' | 'Abandoned'

  @manyToMany(() => Book, {
    pivotColumns: ['order'],
  })
  declare books: ManyToMany<typeof Book>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
