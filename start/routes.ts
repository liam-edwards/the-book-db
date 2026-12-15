/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'

const HomeController = () => import('#controllers/home_controller')

const BooksController = () => import('#controllers/books_controller')
const AuthorsController = () => import('#controllers/authors_controller')
const SeriesController = () => import('#controllers/series_controller')
const TagsController = () => import('#controllers/tags_controller')

const ImagesController = () => import('#controllers/images_controller')

router.where('id', router.matchers.number())

router.get('/', [HomeController, 'index'])

router.resource('books', BooksController)
router.post('books/:id/read-logs', [BooksController, 'updateLogs'])
router.post('books/:id/epub', [BooksController, 'uploadEpub'])
router.get('books/:id/epub', [BooksController, 'getEpub'])
router.post('books/bulk-edit', [BooksController, 'bulkEdit'])
router.resource('authors', AuthorsController)
router.resource('series', SeriesController)
router.resource('tags', TagsController)

router.get('/img/book/:id', [ImagesController, 'book'])

const Lists = () => import('#controllers/lists_controller')
router.get('/read', [BooksController, 'read'])
router.get('/owned', [BooksController, 'owned'])
router.get('/lists', [Lists, 'index'])
router.post('/lists', [Lists, 'save'])
router.post('/lists/:id', [Lists, 'save'])
router.post('/lists/:id/delete', [Lists, 'remove'])
router.get('/img/series/:id', [ImagesController, 'series'])
router.post('/books/:id/reminder', [BooksController, 'reminder'])
router.post('/amazon/preview', [BooksController, 'preview'])
router.post('/series/:id/dismiss', [SeriesController, 'dismiss'])
