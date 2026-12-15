<script setup lang="ts">
import { Link, Head } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Tag } from '~/app/types'

import BookGrid from '~/components/BookGrid.vue'
defineProps<{
  tag: Tag
}>()
</script>

<template>
  <Head :title="tag.name" />

  <Header active="Tags" />

  <div class="w-7xl mx-auto bg-martinique-950 rounded-md p-4">
    <h1
      class="font-bold font-serif text-4xl text-noctis-950 flex justify-between border-b-2 border-martinique-800 mb-2"
    >
      {{ tag.name }} <Link :href="`/tags/${tag.id}/edit`" class="action text-base">Edit</Link>
    </h1>
    <div class="grid sm:grid-cols-2 gap-4">
      <div>
        <h3 class="text-xl text-martinique-200 mb-2">Parent Tags</h3>
        <div class="flex flex-wrap gap-2 mb-4">
          <a
            v-for="tag in tag.parentTags.sort((a, b) => a.name.localeCompare(b.name))"
            :key="tag.id"
            :href="`/tags/${tag.id}`"
            class="block border border-martinique-400 rounded-full px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out"
            >{{ tag.name }}</a
          >
        </div>
      </div>
      <div>
        <h3 class="text-xl text-martinique-200 mb-2">Child Tags</h3>
        <div class="flex flex-wrap gap-2 mb-4">
          <a
            v-for="tag in tag.childTags.sort((a, b) => a.name.localeCompare(b.name))"
            :key="tag.id"
            :href="`/tags/${tag.id}`"
            class="block border border-martinique-400 rounded-full px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out"
            >{{ tag.name }}</a
          >
        </div>
      </div>
    </div>
  </div>

  <div class="shell"><BookGrid :books="tag.books" /></div>
</template>
