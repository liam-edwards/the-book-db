<script setup lang="ts">
import SeriesForm from '~/components/SeriesForm.vue'
import type { Series, Tag } from '~/app/types'
defineProps<{ series?: Series; tags: Tag[] }>()
</script>
<template><SeriesForm :series="series" :tags="tags" /></template>
