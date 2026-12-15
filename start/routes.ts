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

// router.get('test', [BooksController, 'test'])

router.group(() => {
  router.on('/').renderInertia('read')
}).prefix('read')

router.group(() => {
  router.on('/').renderInertia('owned')
}).prefix('owned')

