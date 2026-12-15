import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('series_discoveries', (table) => table.jsonb('metadata'))
  }

  async down() {
    this.schema.alterTable('series_discoveries', (table) => table.dropColumn('metadata'))
  }
}
