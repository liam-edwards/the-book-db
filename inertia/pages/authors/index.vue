<script setup lang="ts">
  import { Head } from '@inertiajs/vue3'
  import Header from '~/components/Header.vue'
  import type { Author } from '~/app/types'
  import defaultAuthorImage from '~/public/images/author_default.png'
  import { ref, watch } from 'vue'
  import Pagination from '~/components/Pagination.vue'

  const activePage = 'Authors'

  const props = defineProps<{
    authors: Author[]
  }>()

  let displayedAuthors = ref(props.authors)
  let search = ref('')
  let sort = ref(localStorage.getItem('authors_sort') ?? 'name')
  let sortDirection = ref(localStorage.getItem('authors_sortDirection') ?? 'arrow_upward')

  let page = ref(1)
  const pageSize = 30
  let pageCount = ref(Math.ceil(props.authors.length / pageSize))

  function authorSort(a: Author, b: Author) {
    if (sort.value === 'name') {
      return a.name.localeCompare(b.name)
    }
    if (sort.value === 'book_count') {
      return a.books.length - b.books.length
    }
    if (sort.value === 'pages_written') {
      return a.books.reduce((acc, cur) => acc + (cur.pageCount ?? 0), 0) - b.books.reduce((acc, cur) => acc + (cur.pageCount ?? 0), 0)
    }
    return 0
  }

  displayedAuthors.value = props.authors
    .sort(authorSort)
  if (sortDirection.value === 'arrow_downward') {
    displayedAuthors.value.reverse()
  }
  displayedAuthors.value = displayedAuthors.value.slice((page.value - 1) * pageSize, pageSize * page.value)

  watch([search, page, sort, sortDirection], () => {
    // Set filters
    displayedAuthors.value = props.authors
      .sort(authorSort)
      .filter(v => v.name.toLowerCase().includes(search.value.toLowerCase()) || v.aliases.some(a => a.name.toLowerCase().includes(search.value.toLowerCase())))
    if (sortDirection.value === 'arrow_downward') {
      displayedAuthors.value.reverse()
    }

    localStorage.setItem('authors_sort', sort.value)
    localStorage.setItem('authors_sortDirection', sortDirection.value)
    // Get page count after filters
    pageCount.value = Math.ceil(displayedAuthors.value.length / pageSize)
    // Get displayed authors
    displayedAuthors.value = displayedAuthors.value.slice((page.value - 1) * pageSize, pageSize * page.value)
  })

</script>

<template>
  <Head :title="activePage" />

  <Header :active="activePage" />

  <div class="w-7xl max-w-screen mx-auto my-5">
    <div class="flex flex-wrap justify-center gap-2">
      <input type="text" name="search" id="search" v-model="search" placeholder="Search" />
      <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-martinique-500 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">F</button>
      <div>
        <select class="border-r-0 rounded-r-none h-full" v-model="sort">
          <option value="name">Name</option>
          <option value="book_count">Books Written</option>
          <option value="pages_written">Pages Written</option>
        </select>
        <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-l-0 border-martinique-500 rounded-r-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out" @click="sortDirection = sortDirection === 'arrow_upward' ? 'arrow_downward' : 'arrow_upward'">
          <span class="material-symbols-outlined">{{ sortDirection }}</span>
        </button> <!-- Ascending/Descending Toggle -->
      </div>
      <a href="/authors/create" class="bg-blue-500/20 hover:bg-blue-500/15 border border-blue-500/30 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">New</a> <!-- Add new Author -->
    </div>
    <Pagination :page="page" :total-pages="pageCount" @page-changed="(p: number) => page = p" />

    <div class="grid grid-cols-2 md:grid-cols-6 gap-4 md:gap-8 px-3 md:px-0">
      <a v-for="author in displayedAuthors" :key="author.id" :href="`/authors/${author.id}`"
         class="flex flex-col items-center gap-4 text-slate-300 bg-martinique-950 p-2 rounded-xl">
        <img :src="author.imageUrl ?? defaultAuthorImage" :alt="author.name" class="w-full aspect-square object-cover object-top" />
        <span class="text-center">{{ author.name }}</span>
      </a>
    </div>
  </div>
</template>
