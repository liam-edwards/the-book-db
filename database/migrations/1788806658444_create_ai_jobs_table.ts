import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'ai_jobs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('book_id')
        .notNullable()
        .unsigned()
        .references('books.id')
        .onDelete('CASCADE')
      table.enum('status', ['queued', 'processing', 'complete', 'failed'])
        .notNullable()
        .defaultTo('queued')
      table.integer('attempts')
        .notNullable()
        .defaultTo(0)
      table.text('error')
        .nullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
      table.timestamp('completed_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}