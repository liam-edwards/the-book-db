<script setup lang="ts">
import { Link, Head, usePage } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Book, ReadLog } from '~/app/types'
import BookDetails from '~/components/BookDetails.vue'
import { today } from '~/app/catalogue'
import { ref } from 'vue'

const props = defineProps<{
  book: Book
}>()

const csrfToken = String(usePage().props.csrfToken)
const dialog = ref<HTMLDialogElement>()
const logs = ref<Partial<ReadLog>[]>([])
const status = ref('')
function open() {
  logs.value = props.book.readLogs.filter((l) => l.startDate || l.finishDate).map((l) => ({ ...l }))
  if (!logs.value.length) logs.value.push({})
  dialog.value?.showModal()
}
const fields = ['startDate', 'finishDate'] as const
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

    status.value = 'EPUB queued for processing.'
  } catch (error) {
    status.value = 'Upload failed. Please check the EPUB.'
  } finally {
    epubUploading.value = false

    input.value = ''
  }
}
</script>

<template>
  <Head :title="book.title" /><Header active="Books" />
  <main class="shell panel">
    <BookDetails :book="book" detail>
      <template #actions>
        <div class="rows">
          <Link class="action" :href="'/books/' + book.id + '/edit'">Edit book</Link>
          <button class="action" :disabled="epubUploading" @click="selectEpub">Upload EPUB</button>
          <input
            ref="epubFileInput"
            type="file"
            accept=".epub,application/epub+zip"
            hidden
            @change="uploadEpub"
          />
          <form
            v-if="
              $page.props.notificationsEnabled &&
              (book.remind || !book.releaseDate || book.releaseDate >= today())
            "
            method="POST"
            :action="'/books/' + book.id + '/reminder'"
          >
            <input type="hidden" name="_csrf" :value="csrfToken" /><input
              v-if="!book.remind"
              type="hidden"
              name="remind"
              value="1"
            />
            <button class="action">
              {{ book.remind ? 'Cancel reminder' : 'Remind me on release' }}
            </button>
          </form>
        </div>
        <p role="status" v-if="status">{{ status }}</p>
        <p
          v-if="book.tags.length !== book.effectiveTags.length"
          class="text-sm text-martinique-300"
        >
          From series ·
          {{
            book.effectiveTags
              .filter((t) => !book.tags.some((d) => d.id === t.id))
              .map((t) => t.name)
              .join(', ')
          }}
        </p>
      </template>
      <template #logs="{ summary }"
        ><button class="action" @click="open">Read logs · {{ summary }}</button></template
      >
    </BookDetails>
  </main>
  <dialog ref="dialog" aria-label="Read logs" id="edit-read-log">
    <form method="POST" :action="'/books/' + book.id + '/read-logs'">
      <input type="hidden" name="_csrf" :value="csrfToken" />
      <input
        type="hidden"
        name="readLogs"
        :value="logs.map((l) => (l.startDate || '') + ':' + (l.finishDate || '')).join(';')"
      />
      <div class="dialog-bar">
        <h2 class="text-xl">Read logs</h2>
        <button type="button" class="action" @click="dialog?.close()">Cancel</button>
      </div>
      <p class="px-4 pt-4 text-sm">
        Both dates are optional. A start date alone marks a book as currently reading. Blank entries
        are discarded.
      </p>
      <fieldset class="m-4 p-3 panel" v-for="(l, i) in logs" :key="l.id ?? 'new' + i">
        <div class="rows justify-between mb-2">
          <strong>Reading {{ i + 1 }}</strong
          ><button type="button" class="action" @click="logs.splice(i, 1)">Remove</button>
        </div>
        <div class="grid sm:grid-cols-2 gap-4">
          <div v-for="field in fields" :key="field">
            <label :for="field + i">{{
              field === 'startDate' ? 'Date started' : 'Date finished'
            }}</label>
            <div class="flex mt-1">
              <input
                :id="field + i"
                type="date"
                class="w-full rounded-r-none"
                v-model="l[field]"
                :min="field === 'finishDate' ? l.startDate : undefined"
                :max="field === 'startDate' ? l.finishDate : undefined"
              />
              <button
                type="button"
                class="action shrink-0 rounded-l-none"
                @click="l[field] = today()"
              >
                Today
              </button>
            </div>
          </div>
        </div>
      </fieldset>
      <div class="dialog-bar">
        <button type="button" class="action" @click="logs.push({})">Add entry</button
        ><button class="action primary">Save logs</button>
      </div>
    </form>
  </dialog>
</template>
