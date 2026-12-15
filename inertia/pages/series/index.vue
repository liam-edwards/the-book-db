<script setup lang="ts">
import Directory from '~/components/Directory.vue'
import type { SeriesSummary } from '~/app/types'
defineProps<{ series: SeriesSummary[] }>()
</script>
<template><Directory section="Series" :entries="series" /></template>
