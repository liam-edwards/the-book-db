import { DateTime } from 'luxon'
import { BaseModel, column, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import Book from '#models/book'
import Link from '#models/link'
import AuthorAlias from '#models/author_alias'

export default class Author extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare imageUrl: string | null

  @manyToMany(() => Book, {
    pivotTable: 'author_books',
  })
  declare books: ManyToMany<typeof Book>

  @hasMany(() => Link)
  declare links: HasMany<typeof Link>

  @hasMany(() => AuthorAlias)
  declare aliases: HasMany<typeof AuthorAlias>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
