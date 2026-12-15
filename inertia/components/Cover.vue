<script setup lang="ts">
import { ref, watch } from 'vue'
const props = defineProps<{ src?: string; title: string }>()
const failed = ref(false)
watch(
  () => props.src,
  () => (failed.value = false)
)
</script>
<template>
  <div class="cover">
    <img
      v-if="src && !failed"
      :src="src"
      :alt="title"
      width="320"
      height="480"
      loading="lazy"
      decoding="async"
      @error="failed = true"
    />
    <span v-else>{{ title }}</span>
  </div>
</template>
