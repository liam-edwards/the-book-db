import { DateTime } from 'luxon'
import { afterFind, BaseModel, column, computed, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import Book from '#models/book'
import Link from '#models/link'
import AuthorAlias from '#models/author_alias'
import Series from '#models/series'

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

  @computed()
  declare series: Series[]

  @afterFind()
  static async getSeries(author: Author) {
    await author.load('books')
    const series: Series[] = []
    for (const book of author.books) {
      await book.load('series')
      series.push(...book.series)
    }
    author.series = series.reduce((acc: Series[], cur: Series) => {
      if (!acc.some(v => v.id === cur.id)) acc.push(cur)
      return acc
    }, [])
    for (const s of author.series) {
      await s.load('books')
      for (const b of s.books) {
        await b.load('authors')
      }
    }
  }
}
