<script setup lang="ts">
import Directory from '~/components/Directory.vue'
import type { Author } from '~/app/types'
defineProps<{ authors: Author[] }>()
</script>
<template><Directory section="Authors" :entries="authors" /></template>
