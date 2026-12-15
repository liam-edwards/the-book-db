<script setup lang="ts">
const props = defineProps<{
  page: number
  totalPages: number
}>()

defineEmits<{
  (e: 'page-changed', page: number): void
}>()

function render(p: number): boolean {
  if (props.totalPages < 10) {
    return true
  }
  return p <= 3 || p >= props.totalPages - 2
}

function renderEllipsis(p: number): boolean {
  return p === 3
}
</script>

<template>
  <div class="flex justify-center gap-x-[1px] bg-slate-300/30 rounded-xl w-max mx-auto my-4 divide-x-1 divide-solid border-noctis-950">
    <button class="text-slate-300 p-4" :class="{ 'cursor-pointer': page > 1 }"
            type="button" @click="$emit('page-changed', page - 1)"
            :disabled="page === 1">&larr;</button>
    <template v-for="p in totalPages" :key="p">
      <button v-if="page === p || render(p)" class="text-slate-300 p-4" :class="{ 'font-bold': p === page, 'cursor-pointer': p !== page }"
              type="button" @click="$emit('page-changed', p)">{{ p }}</button>
      <span v-if="totalPages >= 10 && renderEllipsis(p)" class="text-slate-300 p-4 cursor-default">&hellip;</span>
    </template>
    <button class="text-slate-300 p-4" :class="{ 'cursor-pointer': page < totalPages }"
            type="button" @click="$emit('page-changed', page + 1)"
            :disabled="page === totalPages">&rarr;</button>
  </div>
</template>

<style scoped>

</style>
