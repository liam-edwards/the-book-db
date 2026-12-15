<script setup lang="ts">
import BookForm from '~/components/BookForm.vue'
import type { Author, Book, Series, Tag } from '~/app/types'
defineProps<{ book?: Book; tags: Tag[]; series: Series[]; authors: Author[] }>()
</script>
<template><BookForm :book="book" :series="series" :tags="tags" :authors="authors" /></template>
