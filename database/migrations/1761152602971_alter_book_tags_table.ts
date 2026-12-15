import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'book_tags'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.integer('book_id')
        .unsigned()
        .references('books.id')
      table.integer('tag_id')
        .unsigned()
        .references('tags.id')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('book_id')
      table.dropColumn('tag_id')
    })
  }
}
