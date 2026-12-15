<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Book, ReadLog } from '~/app/types'
import { reactive, ref } from 'vue'

const props = defineProps<{
  book: Book
}>()

function formatDate(dateString: string) {
  const nth = (d: number) => {
    if (d > 3 && d < 21) return 'th'
    switch (d % 10) {
      case 1: return 'st'
      case 2: return 'nd'
      case 3: return 'rd'
      default: return 'th'
    }
  }
  let [year, month, day] = dateString.split('-').map(Number)
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${day}${nth(day)} of ${months[month - 1]} ${year}`
}

const readLogs = reactive<ReadLog[]>(props.book.readLogs ?? [])
const csrfToken = usePage().props.csrfToken

function openReadLogDialog() {
  (document.getElementById('edit-read-log') as HTMLDialogElement).showModal()
}

function closeReadLogDialog() {
  (document.getElementById('edit-read-log') as HTMLDialogElement).close()
}

const epubFileInput = ref<HTMLInputElement | null>(null)
const epubUploading = ref(false)

const selectEpub = () => {
  epubFileInput.value?.click()
}

const uploadEpub = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  
  if (!file) {
    return
  }
  
  epubUploading.value = true
  
  try {
    const formData = new FormData()
    formData.append('_csrf', csrfToken)
    formData.append('epub', file)
    
    const response = await fetch(`/books/${props.book.id}/epub`, {
      method: 'POST',
      body: formData,
    })
    
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status}`)
    }
    
    const result = await response.json()
    console.log('Uploaded:', result)
  } catch (error) {
    console.error(error)
  } finally {
    epubUploading.value = false
    
    input.value = ''
  }
}
</script>

<template>
  <Head :title="book.title" />

  <Header />

  <div class="w-7xl max-w-screen mx-auto flex max-md:flex-wrap gap-8 bg-martinique-950 rounded-md p-4 ">
    <div class="w-full md:w-1/3">
      <img :src="`/img/book/${book.id}?w=406`" v-if="book.imageUrl" :alt="book.title" class="w-full" />
      <div v-else class="p-4 h-[608px] bg-black flex place-items-center text-center text-white font-serif">
        <span class="text-7xl w-full">{{ book.title }}</span>
      </div>
    </div>
    <div class="w-full md:w-2/3 relative pb-6">
      <div class="flex gap-4">
        <a v-for="series in book.series" :key="series.id" :href="`/series/${series.id}`"
           class="italic text-martinique-400 hover:underline underline-offset-2">{{ series.name }} <span v-if="series.meta.pivot_order">#{{ series.meta.pivot_order }}</span></a>
      </div>
      <h1 class="font-bold font-serif text-4xl text-noctis-950 flex justify-between border-b-2 border-martinique-800 mb-2">
        {{ book.title }}
        <div>
          <button type="button" class="cursor-pointer" :disabled="epubUploading" @click="selectEpub">
            <span class="material-symbols-outlined">upload_file</span>
          </button>
          <a :href="`/books/${book.id}/edit`" class="material-symbols-outlined">edit</a>
        </div>
      </h1>
      <input ref="epubFileInput" type="file" accept=".epub,application/epub+zip" class="hidden" @change="uploadEpub" />
      <h3 class="mb-2 text-xl">
        <template v-for="(author, index) in book.authors" :key="author.id">
          <a :href="`/authors/${author.id}`" class="text-martinique-400 hover:underline underline-offset-2">{{ author.name }}</a>
          <span v-if="book.authors[index + 1]" class="text-martinique-200">, </span>
        </template>
      </h3>
      <div class="flex gap-4 mb-4">
        <a v-for="link in book.links.sort((a, b) => a.name.localeCompare(b.name))" :key="link.id" :href="link.url" target="_blank"
           class="text-noctis-300 hover:text-noctis-400 border-b-2 border-b-current font-bold">{{ link.name }}</a>
      </div>
      <div v-if="book.blurb" class="flex flex-col gap-4">
        <p v-for="(para, index) in book.blurb.split('\n')" :key="index" class="text-martinique-200">{{ para }}</p>
      </div>
      <div class="flex gap-2 my-4">
        <a v-for="tag in book.tags.sort((a, b) => a.name.localeCompare(b.name))" :key="tag.id" :href="`/tags/${tag.id}`"
           class="block border border-martinique-400 rounded-full px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out">{{ tag.name }}</a>
      </div>
      <div class="justify-between border-b-2 border-martinique-800 pb-2 mb-2">
        <p class="text-martinique-200">
          <template v-if="book.pageCount">{{ book.pageCount }} pages</template>
          <template v-if="book.pageCount && book.releaseDate">, </template>
          <template v-if="book.releaseDate">{{ formatDate(book.releaseDate) }}</template>
        </p>
      </div>
      <div class="absolute bottom-0 flex gap-4 justify-between w-full">
        <a class="block text-martinique-200 cursor-pointer hover:underline" @click="openReadLogDialog">
          <p v-if="book.readLogs.length === 0">Unread</p>
          <p v-else-if="book.readLogs.filter(l => l.finishDate).length">Read {{ book.readLogs.filter(l => l.finishDate).length }} times<span v-if="book.readLogs.some(l => !l.finishDate)">, Currently Reading</span></p>
          <p v-else>Currently Reading</p>
        </a>
        <a class="flex gap-2 text-martinique-200">
          <span v-for="status in book.ownedStatuses" :key="status.id" class="px-3 rounded-full" :data-method="status.method">{{ status.method }}</span>
        </a>
      </div>
    </div>
  </div>

  <dialog id="edit-read-log" class="flex-col place-self-center rounded-lg bg-noctis-950 shadow-lg border border-martinique-950">
    <h3 class="text-xl text-martinique-500 border-b border-b-martinique-500 w-full px-4 pt-4 mb-4 flex justify-between">
      Read Logs
      <button type="button" class="cursor-pointer" @click="closeReadLogDialog"><span class="material-symbols-outlined">close_small</span></button>
    </h3>
    <form method="POST" :action="`/books/${book.id}/read-logs`" class="text-martinique-200 p-4">
      <input type="hidden" name="_csrf" :value="csrfToken" />
      <input type="hidden" name="readLogs" :value="readLogs.map(({ startDate, finishDate }) => `${startDate ?? ''}:${finishDate ?? ''}`).join(';')" />
      <div class="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
        <p>Date started (optional)</p>
        <p class="max-md:row-start-3">Date finished (optional)</p>
        <template v-for="readLog in readLogs" :key="readLog.id">
          <div>
            <input type="date" v-model="readLog.startDate" class="rounded-r-none" />
            <button type="button" class="rounded-md rounded-l-none bg-noctis-50 hover:bg-noctis-100 text-noctis-950 h-full px-2 transition-colors delay-100 ease-in-out cursor-pointer"
                    @click="readLog.startDate = (new Date()).toLocaleDateString('en-CA')">Today</button>
          </div>
          <div class="max-md:row-start-4">
            <input type="date" v-model="readLog.finishDate" class="rounded-r-none" />
            <button type="button" class="rounded-md rounded-l-none bg-noctis-50 hover:bg-noctis-100 text-noctis-950 h-full px-2 transition-colors delay-100 ease-in-out cursor-pointer"
                    @click="readLog.finishDate = (new Date()).toLocaleDateString('en-CA')">Today</button>
          </div>
        </template>
        <button type="button" @click="readLogs.push({} as ReadLog)" class="cursor-pointer border border-martinique-400 rounded px-2 text-martinique-400 hover:bg-martinique-400 hover:text-noctis-950 transition-colors duration-150 ease-in-out">Add another date</button>
        <button type="submit" class="cursor-pointer border hover:border-blue-400 rounded px-2 hover:text-blue-400 [&:not(:hover)]:bg-blue-400 text-noctis-950 transition-colors duration-150 ease-in-out">Update Read Logs</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
[data-method="Paperback"] {
  background-color: #11734b;
  color: #d4edbc;
}

[data-method="Hardcover"] {
  background-color: #0a53a8;
  color: #bfe0f6;
}

[data-method="Audible"] {
  background-color: #ffe5a0;
  color: #473821;
}

[data-method="Kindle"] {
  background-color: #bfe1f6;
  color: #0a53a8;
}

[data-method="Kindle Unlimited"] {
  background-color: #b10202;
  color: #ffcfc9;
}
</style>
