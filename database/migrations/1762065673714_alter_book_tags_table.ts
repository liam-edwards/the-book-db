import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'book_tags'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.unique(['book_id', 'tag_id'])
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropUnique(['book_id', 'tag_id'])
    })
  }
}
