<script setup lang="ts">
import type { Book } from '~/app/types'
import Cover from './Cover.vue'
defineProps<{ books: Book[] }>()
</script>
<template>
  <div class="shelf mt-4">
    <a v-for="b in books" :key="b.id" :href="'/books/' + b.id"
      ><Cover :title="b.title" :src="b.imageUrl ? '/img/book/' + b.id + '?w=194' : undefined"
    /></a>
  </div>
</template>
