<script setup lang="ts">
  import { Head } from '@inertiajs/vue3'
  import Header from '~/components/Header.vue'
  import type { Tag } from '~/app/types'
  import { ref, watch } from 'vue'
  import Pagination from '~/components/Pagination.vue'

  const activePage = 'Tags'

  const props = defineProps<{
    tags: Tag[]
  }>()

  const displayedTags = ref(props.tags)
  const search = ref('')
  const sort = ref(localStorage.getItem('tags_sort') ?? 'name')
  const sortDirection = ref(localStorage.getItem('tags_sortDirection') ?? 'arrow_upward')

  const selectedTags = ref<Tag[]>([])

  const page = ref(1)
  const pageSize = 60
  const pageCount = ref(Math.ceil(props.tags.length / pageSize))

  function tagSort(a: Tag, b: Tag) {
    if (sort.value === 'name') {
      return a.name.localeCompare(b.name)
    }
    if (sort.value === 'page_count') {
      return a.books.reduce((acc, book) => acc + (book.pageCount ?? 0), 0) - b.books.reduce((acc, book) => acc + (book.pageCount ?? 0), 0)
    }
    if (sort.value === 'book_count') {
      return a.books.length - b.books.length
    }
    return 0
  }

  displayedTags.value = props.tags
    .sort(tagSort)
  if (sortDirection.value === 'arrow_downward') {
    displayedTags.value.reverse()
  }
  displayedTags.value = displayedTags.value.slice((page.value - 1) * pageSize, pageSize * page.value)

  watch([search, page, sort, sortDirection], () => {
    displayedTags.value = props.tags
      .sort(tagSort)
      .filter(v => v.name.toLowerCase().includes(search.value.toLowerCase()))
    if (sortDirection.value === 'arrow_downward') {
      displayedTags.value.reverse()
    }

    localStorage.setItem('tags_sort', sort.value)
    localStorage.setItem('tags_sortDirection', sortDirection.value)

    pageCount.value = Math.ceil(displayedTags.value.length / pageSize)

    displayedTags.value = displayedTags.value.slice((page.value - 1) * pageSize, pageSize * page.value)
  })

  function selectTag(ev: Event, tag: Tag) {
    const checkbox = ev.target as HTMLInputElement
    if (checkbox.checked) {
      selectedTags.value.push(tag)
    } else {
      selectedTags.value = selectedTags.value.filter(t => t.id !== tag.id)
    }
  }
</script>

<template>
  <Head :title="activePage" />

  <Header :active="activePage" />

  <div class="w-7xl mx-auto my-5">
    <div class="flex justify-center gap-2">
      <input type="text" name="search" id="search" v-model="search" placeholder="Search" />
      <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-martinique-500 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">
        <span class="material-symbols-outlined text-base">filter_alt</span>
      </button>
      <div>
        <select class="border-r-0 rounded-r-none h-full" v-model="sort">
          <option value="name">Name</option>
          <option value="page_count">Page Count</option>
          <option value="book_count">Book Count</option>
        </select>
        <button type="button" class="bg-martinique-950 hover:bg-slate-300/15 border border-l-0 border-martinique-500 rounded-r-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out" @click="sortDirection = sortDirection === 'arrow_upward' ? 'arrow_downward' : 'arrow_upward'">
          <span class="material-symbols-outlined">{{ sortDirection }}</span>
        </button>
      </div>
      <a href="/tags/create" class="bg-blue-500/20 hover:bg-blue-500/15 border border-blue-500/30 rounded-md px-3 py-2 text-slate-300 cursor-pointer transition-colors duration-150 ease-in-out">New</a>
    </div>
    <Pagination :page="page" :total-pages="pageCount" @page-changed="(p: number) => page = p" />

    <div class="grid grid-cols-6 gap-6">
      <a v-for="tag in displayedTags" :key="tag.id" :href="`/tags/${tag.id}`" class="relative tag flex items-center justify-center text-center h-[40px] border border-martinique-400 rounded-full px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out">
        {{ tag.name }}
        <input type="checkbox" class="z-50 absolute top-2 left-2 aspect-square w-5" :checked="selectedTags.map(t => t.id).includes(tag.id)" @input="ev => selectTag(ev, tag)" />
      </a>
    </div>
  </div>
</template>


<style scoped>
.tag {
  > input:not([checked]) {
    opacity: 0;
  }
  &:hover > input {
    opacity: 1;
  }
}
</style>
