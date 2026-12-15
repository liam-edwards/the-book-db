import type { HttpContext } from '@adonisjs/core/http'
import Author from '#models/author'

export default class AuthorsController {
  async index({ inertia }: HttpContext) {
    const authors = await Author.query()
      .preload('books', (q) => q.select('books.id', 'books.page_count'))
      .preload('aliases')
    return inertia.render('authors/index', {
      authors,
    })
  }

  async show({ inertia, params }: HttpContext) {
    const author = await Author.findOrFail(params.id)
    await author.load('books', (q) => q.preload('series'))
    await author.load('links')
    await author.load('aliases')
    return inertia.render('authors/show', {
      author,
    })
  }

  async create({ inertia }: HttpContext) {
    return inertia.render('authors/create')
  }

  async store({ request, response }: HttpContext) {
    const author = await Author.create({
      name: request.input('name'),
      imageUrl: request.input('imageUrl', null),
    })
    const linksInput: string[] = (request.input('links', '') ?? '')
      .trim()
      .split(';')
      .filter((v: string[]) => v.length)
    if (linksInput.length) {
      await author.related('links').createMany(
        linksInput.map((link) => {
          const [name, url] = link.split('|')
          return {
            name,
            url,
          }
        })
      )
    }
    return response.redirect().toRoute('authors.show', { id: author.id })
  }

  async edit({ inertia, params }: HttpContext) {
    const author = await Author.query().where('id', params.id).preload('links').firstOrFail()
    return inertia.render('authors/edit', {
      author,
    })
  }

  async update({ params, request, response }: HttpContext) {
    const author = await Author.findOrFail(params.id)
    author.name = request.input('name')
    author.imageUrl = request.input('imageUrl', null)

    const linksInput: string[] = (request.input('links', '') ?? '')
      .trim()
      .split(';')
      .filter((v: string[]) => v.length)
    await author.related('links').query().delete()
    if (linksInput.length) {
      await author.related('links').createMany(
        linksInput.map((link) => {
          const [name, url] = link.split('|')
          return {
            name,
            url,
          }
        })
      )
    }

    await author.save()
    return response.redirect().toRoute('authors.show', { id: author.id })
  }
}
