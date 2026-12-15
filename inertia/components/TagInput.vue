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

const selectedItems = ref<TagInputItem[]>([...(props.value ?? [])])
const search = ref('')
const inputId = useId()
const listId = useId()

defineExpose({
  add: (item: TagInputItem) => {
    if (!selectedItems.value.some((t) => t.id === item.id)) selectItem(item)
  },
})
function selectItem(item: TagInputItem) {
  selectedItems.value.push(item)
  search.value = ''
  document.getElementById(inputId)!.focus()
  emit('update', selectedItems.value)
}

function deselectItem(item: TagInputItem) {
  selectedItems.value = selectedItems.value.filter((v) => v.id !== item.id)
  emit('update', selectedItems.value)
}

function focusIndex(index: number) {
  if (index === -1) {
    document.getElementById(inputId)!.focus()
    return
  }
  const el = document.querySelector(`#${listId} [data-index="${index}"]`) as HTMLLIElement | null
  if (!el) {
    if (index !== 0) focusIndex(0)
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
    <input type="hidden" :name="name" :value="selectedItems.map((v) => v.id).join(',')" />
    <div
      class="bg-martinique-700 border border-martinique-500 rounded-t-md px-3 py-2 text-martinique-200"
      :class="{ 'rounded-b-md': !search.length }"
    >
      <ul class="list-none flex flex-wrap">
        <li
          v-for="item in selectedItems"
          :key="item.id"
          class="flex items-center px-2 py-1 m-1 text-sm bg-martinique-800 max-w-full gap-1 rounded-md"
        >
          <span>{{ item.name }}</span>
          <button
            type="button"
            class="cursor-pointer px-2 py-1"
            :aria-label="'Remove ' + item.name"
            @click="deselectItem(item)"
          >
            ×
          </button>
        </li>
        <li class="grow basis-32">
          <input
            type="text"
            :aria-label="placeholder ?? name"
            v-model="search"
            :placeholder="placeholder ?? 'Search'"
            class="bg-transparent border-0 outline-none w-full"
            :id="inputId"
            @keydown.down.prevent="focusIndex(0)"
            @keydown.backspace="backspace"
            @keydown.enter.prevent="focusIndex(0)"
          />
        </li>
      </ul>
    </div>
    <div
      class="z-10 relative w-full bg-martinique-700 border border-martinique-500 text-martinique-200 rounded-b-md"
      v-if="
        search.length &&
        autocompleteItems.filter(
          (v) => !selectedItems.includes(v) && v.name.toLowerCase().includes(search.toLowerCase())
        ).length
      "
    >
      <ul class="max-h-[250px] overflow-y-scroll shadow-lg" :id="listId">
        <li
          v-for="(item, index) in autocompleteItems
            .filter(
              (v) =>
                !selectedItems.some((t) => t.id === v.id) &&
                v.name.toLowerCase().includes(search.toLowerCase())
            )
            .sort((a, b) => a.name.localeCompare(b.name))"
          :key="item.id"
          class="p-2 text-sm cursor-pointer hover:bg-martinique-800 focus:bg-martinique-800"
          :data-index="index"
          @click="selectItem(item)"
          @keydown.enter.prevent="selectItem(item)"
          @keydown.space.prevent="selectItem(item)"
          @keydown.up.prevent="focusIndex(index - 1)"
          @keydown.down.prevent="focusIndex(index + 1)"
          tabindex="-1"
        >
          <span>{{ item.name }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped></style>
