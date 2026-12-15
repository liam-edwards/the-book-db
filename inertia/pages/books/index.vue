<script setup lang="ts">
  import { Head, usePage } from '@inertiajs/vue3'
  import Header from '~/components/Header.vue'
  import type { Author, Book, Series, Tag } from '~/app/types'
  import { useId, ref, computed } from 'vue'
  import { watchDebounced } from '@vueuse/core'
  import TagInput, { TagInputItem } from '~/components/TagInput.vue'
  import Pagination from '~/components/Pagination.vue'

  const activePage = 'Books'

  const props = defineProps<{
    books: Book[]
    authors: Author[]
    tags: Tag[]
    series: Series[]
  }>()

  let displayedBooks = ref(props.books)
  let search = ref('')
  let sort = ref(localStorage.getItem('books_sort') ?? 'title')
  let sortDirection = ref(localStorage.getItem('books_sortDirection') ?? 'arrow_upward')

  const ownedOptions: TagInputItem[] = [{ id: 1, name: 'Paperback' }, { id: 2, name: 'Hardcover' }, { id: 3, name: 'Audible' }, { id: 4, name: 'Kindle' }, { id: 5, name: 'Kindle Unlimited' }]

  const filters = ref({
    tags: {
      mode: 'includes all',
      values: [] as TagInputItem[],
    },
    authors: {
      mode: 'includes all',
      values: [] as TagInputItem[],
    },
    series: {
      mode: 'includes all',
      values: [] as TagInputItem[],
    },
    pageCount: {
      mode: 'greater than',
      value: null as number | null,
      otherValue: null as number | null,
    },
    read: {
      mode: 'default',
      value: null as number | null,
      otherValue: null as number | null,
    },
    owned: {
      mode: 'includes all',
      values: [] as TagInputItem[],
    },
    release: {
      mode: 'after',
      value: null as string | null,
      otherValue: null as string | null,
    }
  })
  const filterModes = ['includes all', 'includes', 'is null', 'is not null']
  const filterNumericalModes = ['greater than', 'less than', 'equals', 'between', 'is null', 'is not null']
  const filterWindowId = useId()
  function openFilterWindow() {
    const dialog = document.getElementById(filterWindowId) as HTMLDialogElement
    dialog.showModal()
  }
  function closeFilterWindow() {
    const dialog = document.getElementById(filterWindowId) as HTMLDialogElement
    dialog.close()
  }
  const activeFilters = computed(() => {
    const active = []
    if (['is null', 'is not null'].includes(filters.value.tags.mode) || filters.value.tags.values.length > 0) {
      if (['is null', 'is not null'].includes(filters.value.tags.mode)) {
        active.push(`Tags ${filters.value.tags.mode}`)
      } else {
        active.push(`Tags ${filters.value.tags.mode} ${filters.value.tags.values.map(v => v.name).join(', ')}`)
      }
    }
    if (['is null', 'is not null'].includes(filters.value.authors.mode) || filters.value.authors.values.length > 0) {
      if (['is null', 'is not null'].includes(filters.value.authors.mode)) {
        active.push(`Authors ${filters.value.authors.mode}`)
      } else {
        active.push(`Authors ${filters.value.authors.mode} ${filters.value.authors.values.map(v => v.name).join(', ')}`)
      }
    }
    if (['is null', 'is not null'].includes(filters.value.series.mode) || filters.value.series.values.length > 0) {
      if (['is null', 'is not null'].includes(filters.value.series.mode)) {
        active.push(`Series ${filters.value.series.mode}`)
      } else {
        active.push(`Series ${filters.value.series.mode} ${filters.value.series.values.map(v => v.name).join(', ')}`)
      }
    }
    if (['is null', 'is not null'].includes(filters.value.owned.mode) || filters.value.owned.values.length > 0) {
      if (['is null', 'is not null'].includes(filters.value.owned.mode)) {
        active.push(`Owned ${filters.value.owned.mode}`)
      } else {
        active.push(`Owned ${filters.value.owned.mode} ${filters.value.owned.values.map(v => v.name).join(', ')}`)
      }
    }
    if (['is null', 'is not null'].includes(filters.value.pageCount.mode) || filters.value.pageCount.value !== null) {
      if (['is null', 'is not null'].includes(filters.value.pageCount.mode)) {
        active.push(`Pages ${filters.value.pageCount.mode}`)
      } else if (filters.value.pageCount.mode === 'between') {
        active.push(`Pages between ${filters.value.pageCount.value}, ${filters.value.pageCount.otherValue}`)
      } else {
        active.push(`Pages ${filters.value.pageCount.mode} ${filters.value.pageCount.value}`)
      }
    }
    if (filters.value.read.mode !== 'default') {
      if (['unread', 'read', 'reading'].includes(filters.value.read.mode)) {
        active.push(`Is ${filters.value.read.mode}`)
      } else if (filters.value.read.value !== null) {
        if (filters.value.read.mode === 'between') {
          active.push(`Read between ${filters.value.read.value}-${filters.value.read.otherValue} times`)
        } else {
          active.push(`Read ${filters.value.read.mode} ${filters.value.read.value} times`)
        }
      }
    }
    if (['is null', 'is not null'].includes(filters.value.release.mode) || filters.value.release.value !== null) {
      if (['is null', 'is not null'].includes(filters.value.release.mode)) {
        active.push(`Released ${filters.value.release.mode}`)
      } else if (filters.value.release.mode === 'between') {
        active.push(`Released between ${filters.value.release.value}, ${filters.value.release.otherValue}`)
      } else {
        active.push(`Released ${filters.value.release.mode} ${filters.value.release.value}`)
      }
    }
    return active
  })

  let page = ref(1)
  const pageSize = 40
  let pageCount = ref(Math.ceil(props.books.length / pageSize))

  function bookSort(a: Book, b: Book) {
    if (sort.value === 'title') {
      return a.title.localeCompare(b.title)
    }
    if (sort.value === 'release_date') {
      if (!a.releaseDate) {
        return 1
      }
      if (!b.releaseDate) {
        return -1
      }
      return a.releaseDate.localeCompare(b.releaseDate)
    }
    if (sort.value === 'page_count') {
      if (!a.pageCount) {
        return 1
      }
      if (!b.pageCount) {
        return -1
      }
      return a.pageCount - b.pageCount
    }
    if (sort.value === 'last_read') {
      if (a.readLogs.filter(l => l.finishDate).length === 0) {
        return -1
      }
      if (b.readLogs.filter(l => l.finishDate).length === 0) {
        return 1
      }
      return a.readLogs.slice(-1)[0].finishDate!.localeCompare(b.readLogs.slice(-1)[0].finishDate!)
    }
    return 0
  }
  function filterFunction(type: 'tags' | 'authors' | 'series') {
    return function(book: Book) {
      const mode = filters.value[type].mode
      if (mode === 'includes all') {
        if (filters.value[type].values.length === 0) {
          return true
        }
        return filters.value[type].values.every(v => book[type].map(t => t.id).includes(v.id))
      }
      if (mode === 'includes') {
        if (filters.value[type].values.length === 0) {
          return true
        }
        return filters.value[type].values.some(v => book[type].map(t => t.id).includes(v.id))
      }
      if (mode === 'is null') {
        return book[type].length === 0
      }
      if (mode === 'is not null') {
        return book[type].length > 0
      }
      return false
    }
  }
  function filterPageCount(book: Book) {
    const mode = filters.value.pageCount.mode
    if (mode === 'is null') {
      return book.pageCount === null
    }
    if (mode === 'is not null') {
      return book.pageCount !== null
    }
    if (filters.value.pageCount.value === null) {
      return true
    }
    if (mode === 'greater than') {
      return book.pageCount! > (filters.value.pageCount.value as number)
    }
    if (mode === 'less than') {
      return book.pageCount! < (filters.value.pageCount.value as number)
    }
    if (mode === 'equals') {
      return book.pageCount! === (filters.value.pageCount.value as number)
    }
    if (mode === 'between') {
      return book.pageCount! >= (filters.value.pageCount.value as number) && book.pageCount! <=
        (filters.value.pageCount.otherValue as number)
    }
    return false
  }
  function filterRead(book: Book) {
    const mode = filters.value.read.mode
    if (mode === 'default') {
      return true
    }
    const timesRead = book.readLogs.filter(l => l.finishDate).length
    if (mode === 'unread') {
      return timesRead === 0
    }
    if (mode === 'read') {
      return timesRead > 0
    }
    if (mode === 'reading') {
      return book.readLogs.filter(l => !l.finishDate).length > 0
    }
    if (mode === 'greater than') {
      return timesRead > (filters.value.read.value as number)
    }
    if (mode === 'less than') {
      return timesRead < (filters.value.read.value as number)
    }
    if (mode === 'equals') {
      return timesRead === (filters.value.read.value as number)
    }
    if (mode === 'between') {
      return timesRead >= (filters.value.read.value as number) && timesRead <=
        (filters.value.read.otherValue as number)
    }
    return false
  }
  function filterOwnedStatus(book: Book) {
    const mode = filters.value.owned.mode
    if (mode === 'includes all') {
      if (filters.value.owned.values.length === 0) {
        return true
      }
      return filters.value.owned.values.every(v => book.ownedStatuses.map(s => s.method).includes(v.name as 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited'))
    }
    if (mode === 'includes') {
      if (filters.value.owned.values.length === 0) {
        return true
      }
      return filters.value.owned.values.some(v => book.ownedStatuses.map(s => s.method).includes(v.name as 'Paperback' | 'Hardcover' | 'Audible' | 'Kindle' | 'Kindle Unlimited'))
    }
    if (mode === 'is null') {
      return book.ownedStatuses.length === 0
    }
    if (mode === 'is not null') {
      return book.ownedStatuses.length > 0
    }
  }
  function filterReleaseDate(book: Book) {
    const mode = filters.value.release.mode
    if (mode === 'is null') {
      return book.releaseDate === null
    }
    if (mode === 'is not null') {
      return book.releaseDate !== null
    }
    if (filters.value.release.value === null) {
      return true
    }
    if (!book.releaseDate) {
      return false
    }
    if (mode === 'after') {
      return book.releaseDate > (filters.value.release.value as string)
    }
    if (mode === 'before') {
      return book.releaseDate < (filters.value.release.value as string)
    }
    if (mode === 'on') {
      return book.releaseDate === filters.value.release.value
    }
    if (mode === 'between') {
      return book.releaseDate >= (filters.value.release.value as string) && book.releaseDate <=
        (filters.value.release.otherValue as string)
    }
    return false
  }

  displayedBooks.value = props.books
    .sort(bookSort)
  if (sortDirection.value === 'arrow_downward') {
    displayedBooks.value.reverse()
  }
  displayedBooks.value = displayedBooks.value.slice((page.value - 1) * pageSize, pageSize * page.value)

  watchDebounced([search, page, sort, sortDirection, filters], () => {
    displayedBooks.value = props.books
      .sort(bookSort)
      .filter(v => v.title.toLowerCase().includes(search.value.toLowerCase()))
      .filter(filterFunction('authors'))
      .filter(filterFunction('tags'))
      .filter(filterFunction('series'))
      .filter(filterPageCount)
      .filter(filterRead)
      .filter(filterOwnedStatus)
      .filter(filterReleaseDate)
    if (sortDirection.value === 'arrow_downward') {
      displayedBooks.value.reverse()
    }

    localStorage.setItem('books_sort', sort.value)
    localStorage.setItem('books_sortDirection', sortDirection.value)

    pageCount.value = Math.ceil(displayedBooks.value.length / pageSize)

    displayedBooks.value = displayedBooks.value.slice((page.value - 1) * pageSize, pageSize * page.value)
  }, { deep: true, debounce: 500, maxWait: 1000 })

  const editModes = ['Overwrite', 'Add', 'Remove']
  const bulkEditSettings = ref({
    authors: {
      mode: 'Add',
      values: [] as TagInputItem[],
    },
    tags: {
      mode: 'Add',
      values: [] as TagInputItem[],
    },
    series: {
      mode: 'Add',
      values: [] as TagInputItem[],
    },
  })
  const selectedBooks = ref<Book[]>([])
  const bulkEditDialogId = useId()

  function openBulkEditWindow() {
    const dialog = document.getElementById(bulkEditDialogId) as HTMLDialogElement
    dialog.showModal()
  }
  function closeBulkEditWindow() {
    const dialog = document.getElementById(bulkEditDialogId) as HTMLDialogElement
    dialog.close()
  }

  function selectBook(ev: Event, book: Book) {
    const checkbox = ev.target as HTMLInputElement
    if (checkbox.checked) {
      selectedBooks.value.push(book)
    } else {
      selectedBooks.value = selectedBooks.value.filter(b => b.id !== book.id)
    }
  }

  const csrfToken = usePage().props.csrfToken
</script>

<template>
  <Head :title="activePage" />

  <Header :active="activePage" />

  <div class="w-7xl max-w-screen mx-auto my-5">
    <div class="flex flex-wrap justify-center gap-2">
      <input type="text" name="search" id="search" v-model="search" placeholder="Search" />
      <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-martinique-500 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out" @click="openFilterWindow">
        <span class="material-symbols-outlined text-base">filter_alt</span>
      </button>
      <button type="button" v-if="selectedBooks.length"
              class="bg-martinique-950 hover:bg-slate-300/15 border border-martinique-500 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out"
              @click="openBulkEditWindow">
        <span class="material-symbols-outlined text-base">edit</span>
      </button>
      <div>
        <select class="border-r-0 rounded-r-none h-full" v-model="sort">
          <option value="title">Title</option>
          <option value="release_date">Release Date</option>
          <option value="page_count">Page Count</option>
          <option value="last_read">Last Read Date</option>
        </select>
        <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-l-0 border-martinique-500 rounded-r-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out" @click="sortDirection = sortDirection === 'arrow_upward' ? 'arrow_downward' : 'arrow_upward'">
          <span class="material-symbols-outlined">{{ sortDirection }}</span>
        </button>
      </div>
      <a href="/books/create" class="bg-blue-500/20 hover:bg-blue-500/15 border border-blue-500/30 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">New</a>
    </div>
    <div v-if="activeFilters.length" class="flex justify-center gap-2 my-4">
      <span class="text-sm text-martinique-950 bg-martinique-500 rounded-md px-3" v-for="(filter, index) in activeFilters" :key="index">{{ filter }}</span>
    </div>
    <Pagination :page="page" :total-pages="pageCount" @page-changed="(p: number) => page = p" />

    <div class="grid grid-cols-2 md:grid-cols-8 gap-6 px-3 md:px-0">
      <a class="block book-cover relative" :href="`/books/${book.id}`" v-for="book in displayedBooks" :key="book.id">
        <img :src="`/img/book/${book.id}?w=139`" v-if="book.imageUrl" :alt="book.title" class="w-full" />
<!--        <img :src="`/images/books/${book.id}.jpg`" v-if="book.imageUrl" :alt="book.title" class="w-full" @error="(e) => book.imageUrl ? (e.target as HTMLImageElement).src = book.imageUrl : null" />-->
        <div v-else class="p-4 h-[200px] bg-black flex place-items-center text-center text-white font-serif">
          <span class="w-full text-xl">{{ book.title }}</span>
        </div>
        <input type="checkbox" class="z-50 absolute top-2 left-2 aspect-square w-5 transition-opacity ease-in-out delay-50" :checked="selectedBooks.map(b => b.id).includes(book.id)" @input="ev => selectBook(ev, book)" />
      </a>
    </div>
  </div>

  <dialog :id="filterWindowId" class="flex-col place-self-center rounded-lg bg-noctis-950 shadow-lg border border-martinique-950">
    <h3 class="text-xl text-martinique-500 border-b border-b-martinique-500 w-full px-4 pt-4 mb-4 flex justify-between">
      Book Filters
      <button type="button" class="cursor-pointer" @click="closeFilterWindow"><span class="material-symbols-outlined">close_small</span></button>
    </h3>
    <div class="p-4 grid grid-cols-2 gap-4">
      <!-- TODO: Add series state filter -->
      <div>
        <h5 class="text-lg text-martinique-400">Tags</h5>
        <div class="flex justify-center gap-2 mb-2">
          <button v-for="(mode, index) in filterModes" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.tags.mode === mode, 'bg-noctis-900': filters.tags.mode !== mode }"
                  @click="filters.tags.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="filtered-tags" :autocomplete-items="tags" @update="value => filters.tags.values = value" :value="filters.tags.values"
                  :classes="['is null', 'is not null'].includes(filters.tags.mode) ? 'hidden max-w-3xl' : 'max-w-3xl'" />
      </div>
      <div>
        <h5 class="text-lg text-martinique-400">Authors</h5>
        <div class="flex justify-center gap-2 mb-2">
          <button v-for="(mode, index) in filterModes" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.authors.mode === mode, 'bg-noctis-900': filters.authors.mode !== mode }"
                  @click="filters.authors.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="filtered-tags" :autocomplete-items="authors" @update="value => filters.authors.values = value" :value="filters.authors.values"
                  :classes="['is null', 'is not null'].includes(filters.authors.mode) ? 'hidden max-w-3xl' : 'max-w-3xl'" />
      </div>
      <div>
        <h5 class="text-lg text-martinique-400">Series</h5>
        <div class="flex justify-center gap-2 mb-2">
          <button v-for="(mode, index) in filterModes" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.series.mode === mode, 'bg-noctis-900': filters.series.mode !== mode }"
                  @click="filters.series.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="filtered-tags" :autocomplete-items="series" @update="value => filters.series.values = value" :value="filters.series.values"
                  :classes="['is null', 'is not null'].includes(filters.series.mode) ? 'hidden max-w-3xl' : 'max-w-3xl'" />
      </div>
      <div>
        <h5 class="text-lg text-martinique-400">Owned</h5>
        <div class="flex justify-center gap-2 mb-2">
          <button v-for="(mode, index) in filterModes" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.owned.mode === mode, 'bg-noctis-900': filters.owned.mode !== mode }"
                  @click="filters.owned.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="filtered-tags" :autocomplete-items="ownedOptions" @update="value => filters.owned.values = value" :value="filters.owned.values"
                  :classes="['is null', 'is not null'].includes(filters.owned.mode) ? 'hidden max-w-3xl' : 'max-w-3xl'" />
      </div>
      <div>
        <h5 class="text-lg text-martinique-400">Pages</h5>
        <div class="flex flex-wrap justify-center gap-2 mb-2">
          <button v-for="(mode, index) in filterNumericalModes" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.pageCount.mode === mode, 'bg-noctis-900': filters.pageCount.mode !== mode }"
                  @click="filters.pageCount.mode = mode">{{ mode }}</button>
        </div>
        <input type="number" class="w-full bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-3 text-martinique-200" :class="{ 'hidden': ['is null', 'is not null'].includes(filters.pageCount.mode) }" v-model="filters.pageCount.value" @input="ev => {
          if ((ev.target as HTMLInputElement).value === '') {
            filters.pageCount.value = null
          }
        }" />
        <input type="number" class="w-full mt-2 bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-3" :class="{ 'hidden': filters.pageCount.mode !== 'between' }" v-model="filters.pageCount.otherValue" />
      </div>
      <div>
        <h5 class="text-lg text-martinique-400">Read</h5>
        <div class="flex flex-wrap justify-center gap-2 mb-2">
          <button v-for="(mode, index) in ['default', 'unread', 'read', 'reading', 'greater than', 'less than', 'equals', 'between']" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.read.mode === mode, 'bg-noctis-900': filters.read.mode !== mode }"
                  @click="filters.read.mode = mode">{{ mode }}</button>
        </div>
        <input type="number" class="w-full bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-3 text-martinique-200" :class="{ 'hidden': ['default', 'unread', 'read', 'reading'].includes(filters.read.mode) }" v-model="filters.read.value" @input="ev => {
          if ((ev.target as HTMLInputElement).value === '') {
            filters.read.value = null
          }
        }" />
        <input type="number" class="w-full mt-2 bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-3" :class="{ 'hidden': filters.read.mode !== 'between' }" v-model="filters.read.otherValue" />
      </div>
      <div>
        <h5 class="text-lg text-martinique-400">Release Date</h5>
        <div class="flex flex-wrap justify-center gap-2 mb-2">
          <button v-for="(mode, index) in ['after', 'before', 'on', ...filterNumericalModes.slice(3)]" :key="index" type="button"
                  class="rounded-full text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': filters.release.mode === mode, 'bg-noctis-900': filters.release.mode !== mode }"
                  @click="filters.release.mode = mode">{{ mode }}</button>
        </div>
        <input type="date" class="w-full bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-3 text-martinique-200" :class="{ 'hidden': ['is null', 'is not null'].includes(filters.release.mode) }" v-model="filters.release.value" @input="ev => {
          if ((ev.target as HTMLInputElement).value === '') {
            filters.release.value = null
          }
        }" />
        <input type="date" class="w-full mt-2 bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-3" :class="{ 'hidden': filters.release.mode !== 'between' }" v-model="filters.release.otherValue" />
      </div>
    </div>
  </dialog>
  <dialog :id="bulkEditDialogId" class="flex-col place-self-center rounded-lg bg-noctis-950 shadow-lg border border-martinique-950 min-w-xl">
    <h3 class="text-xl text-martinique-500 border-b border-b-martinique-500 w-full px-4 pt-4 mb-4 flex justify-between">
      Edit Books
      <button type="button" class="cursor-pointer" @click="closeBulkEditWindow"><span class="material-symbols-outlined">close_small</span></button>
    </h3>
    <form method="POST" action="/books/bulk-edit" class="flex flex-col gap-4">
      <input type="hidden" name="_csrf" :value="csrfToken" />
      <input type="hidden" name="books" :value="selectedBooks.map(b => b.id).join(',')" />
      <div class="px-4">
        <h5 class="mb-2 text-lg text-martinique-400">Authors</h5>
        <div class="flex">
          <input type="hidden" name="edit-authors-mode" :value="bulkEditSettings.authors.mode" />
          <button v-for="(mode, index) in editModes" :key="index" type="button"
                  class="text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': bulkEditSettings.authors.mode === mode, 'bg-noctis-900': bulkEditSettings.authors.mode !== mode }"
                  @click="bulkEditSettings.authors.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="edit-authors" :autocomplete-items="authors" @update="value => bulkEditSettings.authors.values = value" :value="bulkEditSettings.authors.values" />
      </div>
      <div class="px-4">
        <h5 class="mb-2 text-lg text-martinique-400">Tags</h5>
        <div class="flex">
          <input type="hidden" name="edit-tags-mode" :value="bulkEditSettings.tags.mode" />
          <button v-for="(mode, index) in editModes" :key="index" type="button"
                  class="text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': bulkEditSettings.tags.mode === mode, 'bg-noctis-900': bulkEditSettings.tags.mode !== mode }"
                  @click="bulkEditSettings.tags.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="edit-tags" :autocomplete-items="tags" @update="value => bulkEditSettings.tags.values = value" :value="bulkEditSettings.tags.values" />
      </div>
      <!-- TODO: Consider series positions before re-adding -->
      <!--<div class="px-4">
        <h5 class="mb-2 text-lg text-martinique-400">Series</h5>
        <div class="flex">
          <input type="hidden" name="edit-series-mode" :value="bulkEditSettings.series.mode" />
          <button v-for="(mode, index) in editModes" :key="index" type="button"
                  class="text-center text-martinique-500 px-4 cursor-pointer"
                  :class="{ 'bg-noctis-400 text-noctis-950': bulkEditSettings.series.mode === mode, 'bg-noctis-900': bulkEditSettings.series.mode !== mode }"
                  @click="bulkEditSettings.series.mode = mode">{{ mode }}</button>
        </div>
        <TagInput name="edit-series" :autocomplete-items="series" @update="value => bulkEditSettings.series.values = value" :value="bulkEditSettings.series.values" />
      </div>-->
      <div class="border-t border-t-martinique-500 w-full p-4 mt-4 flex justify-end gap-4">
        <button type="button" class="cursor-pointer border border-martinique-400 rounded text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out text-lg px-4" @close="closeBulkEditWindow">Cancel</button>
        <button type="submit" class="cursor-pointer border hover:border-blue-400 rounded hover:text-blue-400 [&:not(:hover)]:bg-blue-400 text-noctis-950 transition-colors duration-150 ease-in-out text-lg px-4">Apply</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.book-cover {
  aspect-ratio: 2/3;
  & > *:first-child {
    object-fit: cover;
    width: 100%;
    height: 100%;
  }

  > input:not([checked]) {
    opacity: 0;
  }
  &:hover > input {
    opacity: 1;
  }
}

dialog[open] {
  display: flex;
}
</style>
