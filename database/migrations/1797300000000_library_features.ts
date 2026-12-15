import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('series_tags', (t) => {
      t.integer('series_id').references('series.id').onDelete('CASCADE')
      t.integer('tag_id').references('tags.id').onDelete('CASCADE')
      t.primary(['series_id', 'tag_id'])
    })
    this.schema.raw(`CREATE VIEW effective_book_tags AS
      SELECT book_id, tag_id FROM book_tags
      UNION
      SELECT bs.book_id, st.tag_id FROM book_series bs JOIN series_tags st USING (series_id)`)
    this.schema.createTable('reading_lists', (t) => {
      t.increments('id')
      t.string('name', 100).unique().notNullable()
    })
    this.schema.createTable('reading_list_books', (t) => {
      t.integer('list_id').references('reading_lists.id').onDelete('CASCADE')
      t.integer('book_id').references('books.id').onDelete('CASCADE')
      t.primary(['list_id', 'book_id'])
    })
    this.schema.alterTable('books', (t) => {
      t.boolean('remind').notNullable().defaultTo(false)
      t.boolean('refresh_metadata').notNullable().defaultTo(false)
    })
    this.schema.alterTable('series', (t) => {
      t.date('watch_from')
      t.string('amazon_asin', 10)
      t.boolean('auto_add').notNullable().defaultTo(false)
    })
    this.schema.createTable('release_notices', (t) => {
      t.string('key').primary()
      t.timestamp('sent_at').defaultTo(this.now())
    })
    this.schema.createTable('series_discoveries', (t) => {
      t.integer('series_id').references('series.id').onDelete('CASCADE')
      t.string('asin', 10)
      t.string('title').notNullable()
      t.date('release_date')
      t.boolean('dismissed').defaultTo(false).notNullable()
      t.primary(['series_id', 'asin'])
    })
  }
  async down() {
    this.schema.dropTable('series_discoveries')
    this.schema.dropTable('release_notices')
    this.schema.alterTable('series', (t) => t.dropColumns('watch_from', 'amazon_asin', 'auto_add'))
    this.schema.alterTable('books', (t) => t.dropColumns('remind', 'refresh_metadata'))
    this.schema.dropTable('reading_list_books')
    this.schema.dropTable('reading_lists')
    this.schema.raw('DROP VIEW effective_book_tags')
    this.schema.dropTable('series_tags')
  }
}
