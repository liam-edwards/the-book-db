<script setup lang="ts">
import { ref, useId } from 'vue'

type Link = {
  name: string
  url: string
}

const props = defineProps<{
  name: string
  classes?: string
  predefinedOptions?: string[]
  value?: Link[]
}>()

const links = ref<Link[]>([...(props.value ?? [])])
const predefinedNameId = useId()
const nameId = useId()
const urlId = useId()
const nameOther = ref(
  props.predefinedOptions?.filter((v) => !links.value.some((l) => l.name === v)).length === 0
)
const error = ref('')

defineExpose({
  setAmazon: (url: string) => {
    links.value = [...links.value.filter((l) => l.name !== 'Amazon'), { name: 'Amazon', url }]
    nameOther.value = !props.predefinedOptions?.some((v) => !links.value.some((l) => l.name === v))
  },
})
function nameChanged(e: Event) {
  const select = e.target as HTMLSelectElement
  if (select.value === 'Other') {
    nameOther.value = true
    setTimeout(() => {
      // Next render tick
      document.getElementById(nameId)!.focus()
    })
  }
}

function addLink() {
  const select = document.getElementById(predefinedNameId) as HTMLSelectElement
  const nameEl = document.getElementById(nameId) as HTMLInputElement
  const name = nameOther.value ? nameEl.value : select.value
  const urlEl = document.getElementById(urlId) as HTMLInputElement
  const url = urlEl.value
  if (!name && !url) {
    error.value = 'Name and URL cannot be empty'
    return
  }
  if (!name) {
    error.value = 'Name cannot be empty'
    return
  }
  if (!url) {
    error.value = 'URL cannot be empty'
    return
  }
  links.value.push({ name, url })
  error.value = ''
  if (nameOther.value) {
    nameEl.value = ''
    nameEl.focus()
  } else {
    select.focus()
  }
  nameOther.value = !props.predefinedOptions?.some((v) => !links.value.some((l) => l.name === v))
  urlEl.value = ''
}

function deleteLink(index: number) {
  links.value.splice(index, 1)
  nameOther.value =
    props.predefinedOptions?.filter((v) => !links.value.some((l) => l.name === v)).length === 0
}
</script>

<template>
  <div>
    <input type="hidden" :name="name" :value="links.map((v) => `${v.name}|${v.url}`).join(';')" />
    <div class="flex flex-col gap-2">
      <div class="flex gap-4" v-for="(link, index) in links" :key="index">
        <div class="grow grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            class="bg-transparent border-0 outline-none"
            readonly
            :value="link.name"
          />
          <input
            type="text"
            class="bg-transparent border-0 outline-none"
            readonly
            :value="link.url"
          />
        </div>
        <div class="w-11 shrink-0">
          <button
            type="button"
            class="cursor-pointer leading-0 bg-red-500 hover:bg-red-700 border border-red-400 text-white size-full rounded-md transition-colors duration-150 ease-in-out"
            @click="deleteLink(index)"
          >
            ×
          </button>
        </div>
      </div>
      <div class="flex gap-4">
        <div class="grow grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            v-if="
              predefinedOptions &&
              predefinedOptions.filter((v) => !links.some((l) => l.name === v)).length &&
              !nameOther
            "
            :id="predefinedNameId"
            @change="nameChanged"
          >
            <option
              v-for="(option, index) in predefinedOptions.filter(
                (v) => !links.some((l) => l.name === v)
              )"
              :key="index"
              :value="option"
            >
              {{ option }}
            </option>
            <option value="Other">Other</option>
          </select>
          <input v-else type="text" :id="nameId" placeholder="Link name" />
          <input type="text" :id="urlId" placeholder="URL" />
        </div>
        <div class="w-11 shrink-0">
          <button
            type="button"
            class="cursor-pointer leading-0 bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white size-full rounded-md transition-colors duration-150 ease-in-out"
            @click="addLink()"
          >
            +
          </button>
        </div>
      </div>
    </div>
    <p v-if="error" class="text-sm text-red-500">{{ error }}</p>
  </div>
</template>

<style scoped>
@reference "~/css/app.css";

input,
select {
  @apply bg-martinique-700;
}
</style>
