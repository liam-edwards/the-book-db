<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Author, Series, Tag } from '~/app/types'
import TagInput from '~/components/TagInput.vue'
import LinkInput from '~/components/LinkInput.vue'
import SeriesInput from '~/components/SeriesInput.vue'

defineProps<{
  tags: Tag[]
  authors: Author[]
  series: Series[]
}>()

const linkOptions = ['Amazon', 'Goodreads']
const ownMethods = [{ id: 1, name: 'Paperback' }, { id: 2, name: 'Hardcover' }, { id: 3, name: 'Audible' }, { id: 4, name: 'Kindle' }, { id: 5, name: 'Kindle Unlimited' }]
const csrfToken = usePage().props.csrfToken
</script>

<template>
  <Head title="New Book" />

  <Header />

  <div class="w-7xl mx-auto bg-martinique-950 rounded-md p-4">
    <h1 class="font-bold font-serif text-4xl text-noctis-950 flex justify-between mb-4">Add New Book</h1>
    <div class="flex gap-8">
      <form action="/books" method="POST" class="grid grid-cols-2 gap-4 w-full">
        <input type="hidden" name="_csrf" :value="csrfToken" />
        <input type="text" name="title" placeholder="Title" class="w-full" />
        <input type="date" name="releaseDate" placeholder="Release Date" class="w-full" />
        <input type="number" name="pageCount" placeholder="Page Count" class="w-full" />
        <input type="url" name="imageUrl" placeholder="Image URL" class="w-full" />
        <textarea name="blurb" placeholder="Blurb" class="w-full col-span-2"></textarea>
        <TagInput :autocomplete-items="tags" name="tags" placeholder="Tags" />
        <TagInput :autocomplete-items="authors"  name="authors" placeholder="Authors" :value="[]" />
        <SeriesInput name="series" :series="series" classes="col-span-2" />
        <div class="col-span-2">
          <LinkInput name="links" :predefined-options="linkOptions" />
        </div>
        <TagInput :autocomplete-items="ownMethods" name="owned" placeholder="Owned" />
        <button type="submit" class="bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white rounded-md p-2 transition-colors duration-150 ease-in-out cursor-pointer col-start-1">Add Book</button>
      </form>
    </div>
  </div>
</template>

<style scoped>
@reference "~/css/app.css";

input, textarea {
  @apply bg-martinique-700;
}
</style>
