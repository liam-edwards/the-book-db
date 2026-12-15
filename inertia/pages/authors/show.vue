<script setup lang="ts">
import { Head } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Author } from '~/app/types'
import defaultAuthorImage from '~/public/images/author_default.png'

defineProps<{
  author: Author
}>()
</script>

<template>
  <Head :title="author.name" />

  <Header />

  <div class="w-7xl mx-auto flex gap-8 bg-martinique-950 rounded-md p-4">
    <div class="w-1/3">
      <img :src="author.imageUrl ?? defaultAuthorImage" :alt="author.name" class="w-full aspect-square object-cover object-top" />
    </div>
    <div class="w-2/3">
      <h1 class="font-bold font-serif text-4xl text-noctis-950 flex justify-between border-b-2 border-martinique-800 mb-4">
        <span>{{ author.name }} <span v-if="author.aliases.length" v-text="`a.k.a. ${author.aliases[0].name}`" class="text-noctis-950 text-lg" /></span>
        <a :href="`/authors/${author.id}/edit`" class="material-symbols-outlined">edit</a>
      </h1>
      <div class="flex gap-4">
        <a v-for="link in author.links.sort((a, b) => a.name.localeCompare(b.name))" :key="link.id" :href="link.url" target="_blank"
           class="text-martinique-200 hover:underline">{{ link.name }}</a>
      </div>
    </div>
  </div>

  <!-- v-for="series in author.series" :key="series.id" -->
  <div class="w-7xl mx-auto my-8">
    <div v-for="series in author.series" :key="series.id" class="mb-4">
      <a :href="`/series/${series.id}`" class="block text-2xl text-martinique-400 mb-4">{{ series.name }}</a>
      <div class="grid grid-cols-6 gap-4">
        <a class="block" :href="`/books/${book.id}`" v-for="book in series.books.filter(book => {
          return book.authors.some(a => a.id === author.id)
        }).sort((a, b) => {
          if (!a.meta.pivot_order) return 1
          if (!b.meta.pivot_order) return -1
          return a.meta.pivot_order - b.meta.pivot_order
        })" :key="book.id">
          <img :src="`/img/book/${book.id}?w=200`" v-if="book.imageUrl" :alt="book.title" class="w-full" />
          <div v-else class="p-4 h-[300px] bg-black flex place-items-center text-center text-white font-serif">
            <span class="text-4xl">{{ book.title }}</span>
          </div>
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>

</style>
