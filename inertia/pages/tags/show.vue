<script setup lang="ts">
import { Head } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Tag } from '~/app/types'

defineProps<{
  tag: Tag
}>()
</script>

<template>
  <Head :title="tag.name" />

  <Header />

  <div class="w-7xl mx-auto bg-martinique-950 rounded-md p-4">
    <h1 class="font-bold font-serif text-4xl text-noctis-950 flex justify-between border-b-2 border-martinique-800 mb-2">{{ tag.name }} <a :href="`/tags/${tag.id}/edit`" class="material-symbols-outlined">edit</a></h1>
    <div class="grid grid-cols-2 gap-4">
      <div>
        <h3 class="text-xl text-martinique-600 mb-2">Parent Tags</h3>
        <div class="flex flex-wrap gap-2 mb-4">
          <a v-for="tag in tag.parentTags.sort((a, b) => a.name.localeCompare(b.name))" :key="tag.id" :href="`/tags/${tag.id}`" class="block border border-martinique-400 rounded-full px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out">{{ tag.name }}</a>
        </div>
      </div>
      <div>
        <h3 class="text-xl text-martinique-600 mb-2">Child Tags</h3>
        <div class="flex flex-wrap gap-2 mb-4">
          <a v-for="tag in tag.childTags.sort((a, b) => a.name.localeCompare(b.name))" :key="tag.id" :href="`/tags/${tag.id}`" class="block border border-martinique-400 rounded-full px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out">{{ tag.name }}</a>
        </div>
      </div>
    </div>
  </div>

  <!--<div class="w-7xl mx-auto my-8 grid grid-cols-6 gap-4">
    <a class="block" :href="`/books/${book.id}`" v-for="book in tag.books
      .sort((a, b) => {
        return a.title.localeCompare(b.title)
      })" :key="book.id">
      <img :src="`/images/books/${book.id}.jpg`" v-if="book.imageUrl" :alt="book.title" class="w-full" @error="(e) => book.imageUrl ? (e.target as HTMLImageElement).src = book.imageUrl : null" />
      <div v-else class="p-4 h-[300px] bg-black flex place-items-center text-center text-white font-serif">
        <span class="text-4xl">{{ book.title }}</span>
      </div>
    </a>
  </div>-->
</template>

<style scoped>

</style>
