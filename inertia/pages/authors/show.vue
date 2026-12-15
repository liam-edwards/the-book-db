<script setup lang="ts">
import { Link, Head } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Author } from '~/app/types'
import defaultAuthorImage from '~/public/images/author_default.png'

import BookGrid from '~/components/BookGrid.vue'
const props = defineProps<{
  author: Author
}>()
const grouped = new Map<number, { name: string; books: Author['books'] }>()
for (const book of props.author.books) {
  for (const series of book.series) {
    if (!grouped.has(series.id)) grouped.set(series.id, { name: series.name, books: [] })
    grouped.get(series.id)!.books.push({ ...book, meta: series.meta })
  }
}
for (const group of grouped.values())
  group.books.sort((a, b) => (a.meta.pivot_order ?? Infinity) - (b.meta.pivot_order ?? Infinity))
const single = props.author.books.filter((b) => !b.series.length)
</script>

<template>
  <Head :title="author.name" />

  <Header active="Authors" />

  <div class="w-7xl mx-auto flex max-md:flex-col gap-8 bg-martinique-950 rounded-md p-4">
    <div class="w-1/2 md:w-1/3">
      <img
        :src="author.imageUrl ?? defaultAuthorImage"
        :alt="author.name"
        class="w-full aspect-square object-cover object-top"
      />
    </div>
    <div class="md:w-2/3">
      <h1
        class="font-bold font-serif text-4xl text-noctis-950 flex justify-between border-b-2 border-martinique-800 mb-4"
      >
        <span
          >{{ author.name }}
          <span
            v-if="author.aliases.length"
            v-text="`a.k.a. ${author.aliases[0].name}`"
            class="text-noctis-950 text-lg"
        /></span>
        <Link :href="`/authors/${author.id}/edit`" class="action text-base">Edit</Link>
      </h1>
      <div class="rows">
        <a
          v-for="link in author.links.sort((a, b) => a.name.localeCompare(b.name))"
          :key="link.id"
          :href="link.url"
          target="_blank"
          class="text-martinique-200 hover:underline"
          >{{ link.name }}</a
        >
      </div>
    </div>
  </div>

  <div class="shell">
    <section v-for="[id, group] in grouped" :key="id" class="mt-6">
      <a class="text-xl" :href="'/series/' + id">{{ group.name }}</a
      ><BookGrid :books="group.books" />
    </section>
    <section v-if="single.length" class="mt-6">
      <h2 class="text-xl">Standalone books</h2>
      <BookGrid :books="single" />
    </section>
  </div>
</template>
