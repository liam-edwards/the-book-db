import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('series', (table) => table.date('auto_add_from'))
    // Keep the existing eligibility window when an existing watch is switched off.
    this.schema.raw('UPDATE series SET auto_add_from = watch_from WHERE auto_add')
    this.schema.alterTable('books', (table) => table.string('cover_hash', 64))
  }

  async down() {
    this.schema.alterTable('books', (table) => table.dropColumn('cover_hash'))
    this.schema.alterTable('series', (table) => table.dropColumn('auto_add_from'))
  }
}
