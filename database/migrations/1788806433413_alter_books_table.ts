import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'books'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
        table.text('epub_path').nullable()
        table.enum('ai_import_status', ['queued', 'processing', 'complete', 'failed']).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
        table.dropColumn('epub_path')
        table.dropColumn('ai_import_status')
    })
  }
}