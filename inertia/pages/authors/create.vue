<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import LinkInput from '~/components/LinkInput.vue'

const linkOptions = ['Amazon', 'Goodreads', 'Discord', 'Patreon', 'Twitter', 'Website']
const csrfToken = usePage().props.csrfToken
</script>

<template>
  <Head title="New Author" />

  <Header />

  <div class="w-7xl mx-auto bg-martinique-950 rounded-md p-4">
    <h1 class="font-bold font-serif text-4xl text-noctis-950 flex justify-between mb-4">Add New Author</h1>
    <div class="flex gap-8">
      <form action="/authors" method="POST" class="grid grid-cols-1 gap-4 w-full">
        <input type="hidden" name="_csrf" :value="csrfToken" />
        <input type="text" name="name" placeholder="Name" class="w-full" />
        <input type="url" name="imageUrl" placeholder="Image URL" class="w-full" />
        <LinkInput name="links" :predefined-options="linkOptions" />
        <button type="submit" class="w-1/2 bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white rounded-md p-2 transition-colors duration-150 ease-in-out cursor-pointer">Add Author</button>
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
