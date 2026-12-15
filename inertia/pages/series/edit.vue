<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Series } from '~/app/types'


defineProps<{
  series: Series
}>()

const csrfToken = usePage().props.csrfToken
</script>

<template>
  <Head title="New Series" />

  <Header />

  <div class="w-7xl mx-auto bg-martinique-950 rounded-md p-4">
    <h1 class="font-bold font-serif text-4xl text-noctis-950 flex justify-between mb-4">Add New Series</h1>
    <div class="flex gap-8">
      <form :action="`/series/${series.id}?_method=PUT`" method="POST" class="grid grid-cols-2 gap-4 w-full">
        <input type="hidden" name="_csrf" :value="csrfToken" />
        <input type="text" name="name" placeholder="Name" class="w-full col-span-2" :value="series.name" required />
        <select name="status" class="w-full col-span-2" :value="series.status">
          <option disabled value="" selected hidden>Status</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Finished">Finished</option>
          <option value="Abandoned">Abandoned</option>
        </select>
        <button type="submit" class="bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white rounded-md p-2 transition-colors duration-150 ease-in-out cursor-pointer">Save Changes</button>
      </form>
    </div>
  </div>
</template>

<style scoped>
@reference "~/css/app.css";

input, select {
  @apply bg-martinique-700;
}
</style>
