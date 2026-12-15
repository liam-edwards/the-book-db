import type { HttpContext } from '@adonisjs/core/http'
import Tag from '#models/tag'

export default class TagsController {
  async index({ inertia }: HttpContext) {
    const tags = await Tag.query()
      .preload('books', (q) => q.select('books.id', 'books.page_count'))
      .preload('parentTags')
      .preload('childTags')
    return inertia.render('tags/index', {
      tags,
    })
  }

  async show({ inertia, params }: HttpContext) {
    const tag = await Tag.findOrFail(params.id)
    await tag.load('childTags')
    await tag.load('parentTags')
    await tag.load('books')
    return inertia.render('tags/show', {
      tag,
    })
  }

  async create({ inertia }: HttpContext) {
    const tags = await Tag.all()
    return inertia.render('tags/create', {
      tags,
    })
  }

  async store({ request, response }: HttpContext) {
    const tag = await Tag.create({
      name: request.input('name'),
    })
    const parentInput = (request.input('parent', '') ?? '')
      .trim()
      .split(',')
      .filter((v: string[]) => v.length)
    const childInput = (request.input('children', '') ?? '')
      .trim()
      .split(',')
      .filter((v: string[]) => v.length)

    if (parentInput) {
      await tag.related('parentTags').attach(parentInput.map(Number))
    }
    if (childInput) {
      await tag.related('childTags').attach(childInput.map(Number))
    }
    return response.redirect().toRoute('tags.show', { id: tag.id })
  }

  async edit({ inertia, params }: HttpContext) {
    const tags = await Tag.all()
    const tag = tags.find((t) => t.id === Number(params.id))!
    await tag.load('parentTags')
    await tag.load('childTags')
    return inertia.render('tags/edit', {
      tag,
      tags: tags.filter((t) => t.id !== Number(params.id)),
    })
  }

  async update({ params, request, response }: HttpContext) {
    const tag = await Tag.findOrFail(params.id)
    tag.name = request.input('name')
    const parentInput = (request.input('parent', '') ?? '')
      .trim()
      .split(',')
      .filter((v: string[]) => v.length)
    const childInput = (request.input('children', '') ?? '')
      .trim()
      .split(',')
      .filter((v: string[]) => v.length)

    if (parentInput) {
      await tag.related('parentTags').sync(parentInput.map(Number))
    }
    if (childInput) {
      await tag.related('childTags').sync(childInput.map(Number))
    }
    await tag.save()
    return response.redirect().toRoute('tags.show', { id: tag.id })
  }
}
