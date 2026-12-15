<script setup lang="ts">
  import { Head } from '@inertiajs/vue3'
  import Header from '~/components/Header.vue'
  import type { Book, Series } from '~/app/types'
  import { ref } from 'vue'
  import { watchDebounced } from '@vueuse/core'
  import Pagination from '~/components/Pagination.vue'

  const activePage = 'Series'

  const props = defineProps<{
    series: Series[]
  }>()

  const displayedSeries = ref(props.series)
  const search = ref('')
  const sort = ref(localStorage.getItem('series_sort') ?? 'name')
  const sortDirection = ref(localStorage.getItem('series_sortDirection') ?? 'arrow_upward')

  const selectedSeries = ref<Series[]>([])

  const page = ref(1)
  const pageSize = 30
  const pageCount = ref(Math.ceil(props.series.length / pageSize))

  function seriesSort(a: Series, b: Series) {
    if (sort.value === 'name') {
      return a.name.localeCompare(b.name)
    }
    if (sort.value === 'page_count') {
      return a.books.reduce((acc, book) => acc + (book.pageCount ?? 0), 0) - b.books.reduce((acc, book) => acc + (book.pageCount ?? 0), 0)
    }
    if (sort.value === 'book_count') {
      return a.books.length - b.books.length
    }
    if (sort.value === 'first_release_date') {
      const firstA = a.books.sort(bookReleaseSort)[0]
      const firstB = b.books.sort(bookReleaseSort)[0]
      return bookReleaseSort(firstA, firstB)
    }
    if (sort.value === 'last_release_date') {
      const lastA = a.books.sort(bookReleaseSort).reverse()[0]
      const lastB = b.books.sort(bookReleaseSort).reverse()[0]
      return bookReleaseSort(lastA, lastB)
    }
    return 0
  }

  const bookReleaseSort = (a: Book, b: Book) => {
    if (!a || !a.releaseDate) {
      return 1
    }
    if (!b || !b.releaseDate) {
      return -1
    }
    return a.releaseDate.localeCompare(b.releaseDate)
  }

  displayedSeries.value = props.series
    .sort(seriesSort)
  if (sortDirection.value === 'arrow_downward') {
    displayedSeries.value.reverse()
  }
  displayedSeries.value = displayedSeries.value.slice((page.value - 1) * pageSize, pageSize * page.value)

  watchDebounced([search, page, sort, sortDirection], () => {
    displayedSeries.value = props.series
      .sort(seriesSort)
      .filter(v => v.name.toLowerCase().includes(search.value.toLowerCase()))
    if (sortDirection.value === 'arrow_downward') {
      displayedSeries.value.reverse()
    }

    localStorage.setItem('series_sort', sort.value)
    localStorage.setItem('series_sortDirection', sortDirection.value)

    pageCount.value = Math.ceil(displayedSeries.value.length / pageSize)

    displayedSeries.value = displayedSeries.value.slice((page.value - 1) * pageSize, pageSize * page.value)
  }, { debounce: 500, maxWait: 1000 })

  function selectSeries(ev: Event, s: Series) {
    const checkbox = ev.target as HTMLInputElement
    if (checkbox.checked) {
      selectedSeries.value.push(s)
    } else {
      selectedSeries.value = selectedSeries.value.filter(v => v.id !== s.id)
    }
  }
</script>

<template>
  <Head :title="activePage" />

  <Header :active="activePage" />

  <div class="w-7xl max-w-screen mx-auto my-5">
    <div class="flex flex-wrap justify-center gap-2">
      <input type="text" name="search" id="search" v-model="search" placeholder="Search" />
      <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-martinique-500 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">
        <span class="material-symbols-outlined text-base">filter_alt</span>
      </button>
      <div>
        <select class="border-r-0 rounded-r-none h-full" v-model="sort">
          <option value="name">Name</option>
          <option value="page_count">Page Count</option>
          <option value="book_count">Book Count</option>
          <option value="first_release_date">First Release Date</option>
          <option value="last_release_date">Last Release Date</option>
        </select>
        <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-l-0 border-martinique-500 rounded-r-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out" @click="sortDirection = sortDirection === 'arrow_upward' ? 'arrow_downward' : 'arrow_upward'">
          <span class="material-symbols-outlined">{{ sortDirection }}</span>
        </button>
      </div>
      <a href="/series/create" class="bg-blue-500/20 hover:bg-blue-500/15 border border-blue-500/30 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">New</a>
    </div>
    <Pagination :page="page" :total-pages="pageCount" @page-changed="(p: number) => page = p" />

    <div class="grid grid-cols-2 md:grid-cols-6 gap-6 px-3 md:px-0">
      <a class="block relative text-white w-full aspect-2/3 series" :href="`/series/${series.id}`" v-for="series in displayedSeries" :key="series.id" :class="`series-books-${series.books.filter(b => {
          return b.meta.pivot_order && b.meta.pivot_order % 1 === 0
        }).sort((a, b) => {
          if (!a.meta.pivot_order) return 1
          if (!b.meta.pivot_order) return -1
          return a.meta.pivot_order - b.meta.pivot_order
        }).slice(0, 5).length}`">
        <div v-for="book in series.books.filter(b => {
          return b.meta.pivot_order && b.meta.pivot_order % 1 === 0
        }).sort((a, b) => {
          if (!a.meta.pivot_order) return 1
          if (!b.meta.pivot_order) return -1
          return a.meta.pivot_order - b.meta.pivot_order
        }).slice(0, 5)" :key="book.id" class="w-full absolute top-0 left-0 series-book-item">
          <img :src="`/img/book/${book.id}?w=194`" v-if="book.imageUrl" :alt="book.title" class="w-full" />
          <div v-else class="bg-black flex place-items-center text-center text-white font-serif no-img h-full">
            <span class="text-xl">{{ book.title }}</span>
          </div>
        </div>
        <input type="checkbox" class="z-50 absolute top-2 left-2 aspect-square w-5" :checked="selectedSeries.map(s => s.id).includes(series.id)" @input="ev => selectSeries(ev, series)" />
      </a>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.series > *:not(input) {
  transition: all ease-in-out 250ms;
}

.series {
  > input:not([checked]) {
    opacity: 0;
  }
  &:hover > input {
    opacity: 1;
  }
}

.series {

  &:where(.series-books-5, .series-books-4) .series-book-item:has(.no-img) {
    height: 148.48px;
    .no-img {
      padding: calc(var(--spacing) * 2);
    }
  }
  &:where(.series-books-3, .series-books-2) .series-book-item:has(.no-img) {
    height: 202.98px;
    .no-img {
      padding: calc(var(--spacing) * 4);
    }
  }
}

.series-books-2 {
  & > *:not(input) {
    width: 70%;
  }
  & > :nth-child(1) {
    z-index: 20;
    background-color: red;
  }
  & > :nth-child(2) {
    z-index: 10;
    background-color: green;
    bottom: 0;
    right: 0;
    top: unset;
    left: unset;
  }
}
.series-books-3 {
  & > *:not(input) {
    pointer-events: none;
    width: 70%;
  }
  & > :nth-child(1) {
    z-index: 30;
    background-color: red;
  }
  & > :nth-child(2) {
    z-index: 20;
    background-color: green;
    place-self: center;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
  & > :nth-child(3) {
    z-index: 0;
    background-color: blue;
    bottom: 0;
    right: 0;
    top: unset;
    left: unset;
  }
}
.series-books-4 {
  & > *:not(input) {
    pointer-events: none;
    width: 50%;
  }
  & > :nth-child(1) {
    z-index: 50;
    background-color: red;
  }
  & > :nth-child(2) {
    z-index: 40;
    background-color: green;
    left: unset;
    right: 0;
  }
  & > :nth-child(3) {
    z-index: 30;
    background-color: blue;
    bottom: 0;
    top: unset;
  }
  & > :nth-child(4) {
    z-index: 20;
    background-color: yellow;
    top: unset;
    left: unset;
    right: 0;
    bottom: 0;
  }
}
.series-books-5 {
  & > *:not(input) {
    pointer-events: none;
    width: 50%;
  }
  & > :nth-child(1) {
    z-index: 50;
    background-color: red;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 70%;
  }
  & > :nth-child(2) {
    z-index: 40;
    background-color: green;
  }
  & > :nth-child(3) {
    z-index: 30;
    background-color: blue;
    left: unset;
    right: 0;
  }
  & > :nth-child(4) {
    z-index: 20;
    background-color: yellow;
    bottom: 0;
    top: unset;
  }
  & > :nth-child(5) {
    z-index: 0;
    background-color: white;
    top: unset;
    left: unset;
    right: 0;
    bottom: 0;
  }
}
</style>
