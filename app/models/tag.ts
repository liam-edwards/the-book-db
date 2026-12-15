import { DateTime } from 'luxon'
import { BaseModel, column, manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import Book from '#models/book'

export default class Tag extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @manyToMany(() => Tag, {
    pivotTable: 'tag_tags',
    pivotForeignKey: 'child_id',
    pivotRelatedForeignKey: 'parent_id',
  })
  declare parentTags: ManyToMany<typeof Tag>

  @manyToMany(() => Tag, {
    pivotTable: 'tag_tags',
    pivotForeignKey: 'parent_id',
    pivotRelatedForeignKey: 'child_id',
  })
  declare childTags: ManyToMany<typeof Tag>

  @manyToMany(() => Book, {
    pivotTable: 'effective_book_tags',
  })
  declare books: ManyToMany<typeof Book>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  async loadDescendantsRecursively(
    maxDepth: number = 10,
    currentDepth: number = 0
  ): Promise<Tag[]> {
    if (currentDepth >= maxDepth) {
      return []
    }

    const thisTag: Tag = this
    await thisTag.load('childTags')

    const allDescendants: Tag[] = [...this.childTags]

    for (const child of this.childTags) {
      const childDescendants = await child.loadDescendantsRecursively(maxDepth, currentDepth + 1)
      allDescendants.push(...childDescendants)
    }

    return allDescendants
  }

  async getDescendantsFlat(maxDepth: number = 10): Promise<Tag[]> {
    const descendants = await this.loadDescendantsRecursively(maxDepth)
    return [this, ...descendants]
  }

  static async getDescendantsFlat(tag: Tag, maxDepth?: number): Promise<Tag[]>
  static async getDescendantsFlat(tagId: number, maxDepth?: number): Promise<Tag[]>
  static async getDescendantsFlat(tag: Tag | number, maxDepth: number = 10): Promise<Tag[]> {
    if (typeof tag === 'number') {
      tag = await Tag.findOrFail(tag)
    }
    return tag.getDescendantsFlat(maxDepth)
  }
}
