import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Book from '#models/book'

export default class ListsController {
  async index({ inertia }: HttpContext) {
    const [books, lists, links] = await Promise.all([
      Book.query().select('id', 'title', 'image_url').orderBy('title'),
      db.from('reading_lists').orderBy('name'),
      db.from('reading_list_books'),
    ])
    return inertia.render('lists', {
      books,
      lists: lists.map((l) => ({
        ...l,
        ids: links.filter((x) => x.list_id === l.id).map((x) => x.book_id),
      })),
    })
  }
  async save({ params, request, response }: HttpContext) {
    const name = String(request.input('name') ?? '').trim()
    const ids = [
      ...new Set(
        String(request.input('books') ?? '')
          .split(',')
          .filter(Boolean)
          .map(Number)
      ),
    ]
    if (!name || name.length > 100 || ids.some((id) => !Number.isSafeInteger(id)))
      return response.badRequest('Invalid list')
    try {
      await db.transaction(async (trx) => {
        let id = params.id
        if (id) {
          await trx.from('reading_lists').where('id', id).forUpdate().firstOrFail()
          await trx.from('reading_lists').where('id', id).update({ name })
          await trx.from('reading_list_books').where('list_id', id).delete()
        } else {
          const [list] = await trx.table('reading_lists').insert({ name }).returning('id')
          id = list.id
        }
        if (ids.length)
          await trx
            .table('reading_list_books')
            .multiInsert(ids.map((book_id) => ({ list_id: id, book_id })))
      })
    } catch (e) {
      if (e.code === '23505') return response.conflict('That list name is already taken.')
      throw e
    }
    return response.redirect('/lists')
  }
  async remove({ params, response }: HttpContext) {
    await db.from('reading_lists').where('id', params.id).delete()
    return response.redirect('/lists')
  }
}
