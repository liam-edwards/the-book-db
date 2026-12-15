<script setup lang="ts">
import Directory from '~/components/Directory.vue'
import type { Tag } from '~/app/types'
defineProps<{ tags: Tag[] }>()
</script>
<template><Directory section="Tags" :entries="tags" /></template>
