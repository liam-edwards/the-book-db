import type { HttpContext } from '@adonisjs/core/http'
import Series from '#models/series'

export default class SeriesController {
  async index({ inertia }: HttpContext) {
    const series = await Series.query()
      .preload('books')
    return inertia.render('series/index', {
      series,
    })
  }

  async show({ inertia, params }: HttpContext) {
    const series = await Series.query()
      .where('id', params.id)
      .preload('books')
      .firstOrFail()
    for (const book of series.books) {
      await book.load('authors')
      await book.load('tags')
      await book.load('links')
      await book.load('readLogs')
      await book.load('ownedStatuses')
    }
    return inertia.render('series/show', {
      series,
    })
  }

  async create({ inertia }: HttpContext) {
    return inertia.render('series/create')
  }

  async store({ request, response }: HttpContext) {
    const series = await Series.create({
      name: request.input('name'),
      status: request.input('status'),
    })
    return response.redirect().toRoute('series.show', { id: series.id })
  }

  async edit({ inertia, params }: HttpContext) {
    const series = await Series.findOrFail(params.id)
    return inertia.render('series/edit', {
      series,
    })
  }

  async update({ params, request, response }: HttpContext) {
    const series = await Series.findOrFail(params.id)
    series.name = request.input('name')
    series.status = request.input('status')
    await series.save()
    return response.redirect().toRoute('series.show', { id: series.id })
  }
}
