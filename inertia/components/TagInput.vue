<script setup lang="ts">
import { ref, useId } from 'vue'

export type TagInputItem = {
  id: number
  name: string
}

const props = defineProps<{
  name: string
  autocompleteItems: TagInputItem[]
  classes?: string
  placeholder?: string
  value?: TagInputItem[]
}>()

const emit = defineEmits<{
  (e: 'update', value: TagInputItem[]): void
}>()

const selectedItems = ref<TagInputItem[]>(props.value ?? [])
const search = ref('')
const inputId = useId()
const listId = useId()

function selectItem(item: TagInputItem) {
  selectedItems.value.push(item)
  setTimeout(() => search.value = '')
  document.getElementById(inputId)!.focus()
  emit('update', selectedItems.value)
}

function deselectItem(item: TagInputItem) {
  selectedItems.value = selectedItems.value.filter(v => v.id !== item.id)
  emit('update', selectedItems.value)
}

function focusIndex(index: number) {
  if (index === -1) {
    document.getElementById(inputId)!.focus()
    return
  }
  const el = document.querySelector(`#${listId} [data-index="${index}"]`) as HTMLLIElement | null
  if (!el) {
    focusIndex(0)
    return
  }
  el.focus()
}

function backspace() {
  if (search.value.length === 0) {
    selectedItems.value.pop()
    emit('update', selectedItems.value)
  }
}
</script>

<template>
  <div class="relative" :class="classes">
    <input type="hidden" :name="name" :value="selectedItems.map(v => v.id).join(',')" />
    <div class="bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-2 text-martinique-200" :class="{ 'rounded-b-md': !search.length }">
      <ul class="list-none flex flex-wrap">
        <li v-for="item in selectedItems" :key="item.id" class="flex items-center px-2 py-1 m-1 text-sm bg-martinique-800 min-w-fit"> <!-- TODO: Break to multiple lines if too long -->
          <span>{{ item.name }}</span>
          <button type="button" class="cursor-pointer leading-0" @click="deselectItem(item)"><span class="material-symbols-outlined">close_small</span></button>
        </li>
        <li class="grow">
          <input type="text" v-model="search" :placeholder="placeholder ?? 'Search'" class="bg-transparent border-0 outline-none w-full" :id="inputId" @keydown.down="focusIndex(0)" @keydown.delete="backspace" />
        </li>
      </ul>
    </div>
    <div class="absolute top-full left-0 w-full bg-martinique-700 border border-martinique-500 text-martinique-200 rounded-b-md" v-if="search.length && autocompleteItems.filter(v => !selectedItems.includes(v) && v.name.toLowerCase().includes(search.toLowerCase())).length">
      <ul class="max-h-[250px] overflow-y-scroll shadow-lg" :id="listId">
        <li v-for="(item, index) in autocompleteItems
        .filter(v => !selectedItems.some(t => t.id === v.id) && v.name.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name))"
            :key="item.id" class="p-2 text-sm cursor-pointer hover:bg-martinique-800 focus:bg-martinique-800" :data-index="index" @click="selectItem(item)" @keydown.space="selectItem(item)" @keydown.up="focusIndex(index - 1)" @keydown.down="focusIndex(index + 1)" tabindex="-1">
          <span>{{ item.name }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>

</style>
