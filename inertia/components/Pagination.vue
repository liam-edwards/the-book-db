<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ page: number; totalPages: number }>()
defineEmits<{ 'page-changed': [number] }>()
const pages = computed(() =>
  Array.from({ length: props.totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === props.totalPages || Math.abs(p - props.page) <= 2
  )
)
</script>
<template>
  <nav aria-label="Pagination" v-if="totalPages > 1" class="rows justify-center my-4">
    <button
      class="action"
      aria-label="Previous page"
      :disabled="page <= 1"
      @click="$emit('page-changed', page - 1)"
    >
      ←
    </button>
    <span class="sm:hidden">{{ page }} / {{ totalPages }}</span>
    <template v-for="(p, i) in pages" :key="p">
      <span v-if="i && p > pages[i - 1] + 1" class="hidden sm:inline">…</span>
      <button
        class="action hidden sm:block"
        :aria-current="page === p ? 'page' : undefined"
        @click="$emit('page-changed', p)"
      >
        {{ p }}
      </button>
    </template>
    <button
      class="action"
      aria-label="Next page"
      :disabled="page >= totalPages"
      @click="$emit('page-changed', page + 1)"
    >
      →
    </button>
  </nav>
</template>
