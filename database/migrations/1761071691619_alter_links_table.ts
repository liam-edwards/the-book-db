import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'links'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.integer('author_id')
        .unsigned()
        .nullable()
        .references('authors.id')
      table.integer('book_id')
        .unsigned()
        .nullable()
        .references('books.id')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('author_id')
      table.dropColumn('book_id')
    })
  }
}
