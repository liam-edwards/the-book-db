<script setup lang="ts">
import Pagination from './Pagination.vue'
defineProps<{ options: Record<string, string>; count: number; pageCount: number; create: string }>()
const search = defineModel<string>('search', { required: true })
const sort = defineModel<string>('sort', { required: true })
const descending = defineModel<boolean>('descending', { required: true })
const page = defineModel<number>('page', { required: true })
</script>
<template>
  <div class="rows justify-center mb-4">
    <input
      type="search"
      aria-label="Search"
      placeholder="Search"
      class="max-sm:w-full"
      v-model="search"
    />
    <slot />
    <div class="flex">
      <select v-model="sort" aria-label="Sort by" class="rounded-r-none">
        <option v-for="(label, key) in options" :key="key" :value="key">{{ label }}</option>
      </select>
      <button
        class="action rounded-l-none shrink-0"
        aria-label="Reverse sort"
        @click="descending = !descending"
      >
        {{ descending ? '↓' : '↑' }}
      </button>
    </div>
    <a class="action primary" :href="create">New</a>
  </div>
  <slot name="filters" />
  <p role="status" class="text-center my-4 text-martinique-300">
    {{ count === 0 ? 'No matches' : count === 1 ? '1 result' : count + ' results' }}
  </p>
  <Pagination :page="page" :total-pages="pageCount" @page-changed="page = $event" />
</template>
<style scoped>
@media (max-width: 39.99rem) {
  .rows {
    gap: 0.45rem;
  }
  .rows :deep(.action) {
    padding-inline: 0.55rem;
  }
  .rows > .flex {
    flex: 1;
    min-width: 8rem;
  }
  select {
    flex: 1;
    width: 0;
    padding-inline: 0.4rem;
  }
}
</style>
