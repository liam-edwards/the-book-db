import type { HttpContext } from '@adonisjs/core/http'
import Book from '#models/book'

export default class HomeController {
  async index({ inertia }: HttpContext) {
    const books = await Book.query()
      .whereNotNull('release_date')
      .preload('readLogs')
    return inertia.render('home', {
      books,
    })
  }
}
