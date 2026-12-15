<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import { computed, ref } from 'vue'
import Header from '~/components/Header.vue'
import Toolbar from '~/components/Toolbar.vue'
import Cover from '~/components/Cover.vue'
import TagInput, { type TagInputItem } from '~/components/TagInput.vue'
import type { Book, Author, Series, Tag } from '~/app/types'
import { ownMethods, lastRead, useCatalogue } from '~/app/catalogue'

const props = defineProps<{
  section: string
  books: Book[]
  authors: Author[]
  series: Series[]
  tags: Tag[]
}>()
const csrfToken = usePage().props.csrfToken
const options = {
  title: 'Title',
  created_at: 'Recently Added',
  release_date: 'Release date',
  page_count: 'Page count',
  last_read: 'Last read date',
}
const dialog = ref<HTMLDialogElement>()
const bulk = ref<HTMLDialogElement>()
const selected = ref<number[]>([])
const relations = ['authors', 'tags', 'series', 'owned'] as const
const ranges = ['pages', 'read', 'release'] as const
const editable = ['authors', 'tags'] as const
const emptiness = ['is null', 'is not null']
const numeric = ['greater than', 'less than', 'equals', 'between']
const modes = {
  pages: [...numeric, ...emptiness],
  release: ['after', 'before', 'on', 'between', ...emptiness],
  read: ['default', 'read', 'reading', 'unread', ...numeric],
}
const choices = {
  authors: props.authors,
  tags: props.tags,
  series: props.series,
  owned: ownMethods,
}
const group = (mode = 'includes all') => ({ mode, values: [] as TagInputItem[] })
const range = (mode: string) => ({ mode, value: '' as string | number, end: '' as string | number })
const initial = () => ({
  authors: group(),
  series: group(),
  owned: group(),
  tags: group(),
  pages: range('greater than'),
  read: range('default'),
  release: range('after'),
  status: '',
})
const filters = ref(initial())
const edits = ref({ authors: group('Add'), tags: group('Add') })
const revision = ref(0)
function reset() {
  filters.value = initial()
  revision.value++
}
function needsValue(mode: string) {
  return ![...emptiness, 'default', 'read', 'reading', 'unread'].includes(mode)
}
const chips = computed(() => {
  const f = filters.value
  const out: string[] = []
  for (const k of relations) {
    const { mode, values } = f[k]
    if (emptiness.includes(mode)) out.push(k + ' ' + mode)
    else if (values.length) out.push(k + ' ' + mode + ' ' + values.map((v) => v.name).join(', '))
  }
  for (const k of ranges) {
    const { mode, value, end } = f[k]
    if (mode === 'default') continue
    if (!needsValue(mode)) out.push(k + ' · ' + mode)
    else if (value !== '' && (mode !== 'between' || end !== ''))
      out.push(k + ' ' + mode + ' ' + value + (mode === 'between' ? ' – ' + end : ''))
  }
  if (f.status) out.push('Series · ' + f.status)
  return out
})
function compare(
  actual: string | number | null | undefined,
  { mode, value, end }: ReturnType<typeof range>
) {
  if (mode === 'is null') return actual == null
  if (mode === 'is not null') return actual != null
  if (mode === 'default' || value === '' || (mode === 'between' && end === '')) return true
  if (actual == null) return false
  if (mode === 'between') return actual >= value && actual <= end
  if (['greater than', 'after'].includes(mode)) return actual > value
  if (['less than', 'before'].includes(mode)) return actual < value
  return actual === value
}
function match(book: Book, term: string) {
  const f = filters.value
  if (
    !book.title.toLowerCase().includes(term) ||
    !compare(book.pageCount, f.pages) ||
    !compare(book.releaseDate, f.release)
  )
    return false
  if (f.status && !book.series.some((s) => s.status === f.status)) return false
  for (const k of relations) {
    const { mode, values } = f[k]
    const actual = k === 'owned' ? book.ownedStatuses : k === 'tags' ? book.effectiveTags : book[k]
    if (mode === 'is null') {
      if (actual.length) return false
      continue
    }
    if (mode === 'is not null') {
      if (!actual.length) return false
      continue
    }
    const has = (item: TagInputItem) =>
      actual.some((a) => ('method' in a ? a.method === item.name : a.id === item.id))
    if (values.length && !(mode === 'includes' ? values.some(has) : values.every(has))) return false
  }
  const n = book.readLogs.filter((l) => l.finishDate).length
  const reading = book.readLogs.some((l) => l.startDate && !l.finishDate)
  switch (f.read.mode) {
    case 'read':
      return n > 0
    case 'reading':
      return reading
    case 'unread':
      return !n && !reading
    default:
      return compare(n, f.read)
  }
}
const { page, search, sort, descending, count, pageCount, items } = useCatalogue(
  props.section,
  () => props.books,
  match,
  (book, s) =>
    s === 'release_date'
      ? book.releaseDate
      : s === 'page_count'
        ? book.pageCount
        : s === 'last_read'
          ? lastRead(book)
          : book.title,
  props.section === 'Read' ? 'last_read' : 'title',
  40,
  filters
)
if (props.section === 'Read' && !localStorage.getItem('read_sortDirection')) descending.value = true
</script>
<template>
  <Head :title="section" /><Header :active="section" />
  <main class="shell">
    <Toolbar
      v-model:page="page"
      v-model:search="search"
      v-model:sort="sort"
      v-model:descending="descending"
      :options="options"
      :count="count"
      :page-count="pageCount"
      create="/books/create"
    >
      <button class="action" @click="dialog?.showModal()">Filters</button>
      <button v-if="selected.length" class="action" @click="bulk?.showModal()">
        Edit {{ selected.length }}
      </button>
      <template #filters
        ><div v-if="chips.length" class="rows justify-center">
          <span class="chip" v-for="c in chips" :key="c">{{ c }}</span
          ><button @click="reset">Clear</button>
        </div></template
      >
    </Toolbar>
    <div ref="shelf" class="shelf">
      <div class="relative group" v-for="b in items" :key="b.id">
        <a :href="'/books/' + b.id" :title="b.title">
          <Cover :src="b.imageUrl ? '/img/book/' + b.id + '?w=194' : undefined" :title="b.title" />
          <small v-if="section === 'Read'">Last read {{ lastRead(b) }}</small>
          <small v-if="section === 'Owned'">{{
            b.ownedStatuses.map((x) => x.method).join(', ')
          }}</small>
        </a>
        <input
          type="checkbox"
          class="pick absolute top-2 left-2"
          :aria-label="'Select ' + b.title"
          :value="b.id"
          v-model="selected"
        />
      </div>
    </div>
  </main>
  <dialog ref="dialog" class="w-[min(58rem,calc(100%_-_1rem))]" aria-labelledby="filters">
    <div class="dialog-bar">
      <h2 id="filters" class="text-xl">Book filters</h2>
      <button class="action" @click="dialog?.close()">Done</button>
    </div>
    <div class="grid md:grid-cols-2 gap-4 p-4" :key="revision">
      <div v-for="k in relations" :key="k">
        <label class="rows justify-between mb-2 capitalize"
          >{{ k }}
          <select class="normal-case" v-model="filters[k].mode">
            <option v-for="m in ['includes all', 'includes', ...emptiness]" :key="m">
              {{ m }}
            </option>
          </select>
        </label>
        <TagInput
          v-show="needsValue(filters[k].mode)"
          :name="'filter-' + k"
          :placeholder="'Search ' + k"
          :autocomplete-items="choices[k]"
          :value="filters[k].values"
          @update="filters[k].values = $event"
        />
      </div>
      <div v-for="k in ranges" :key="k">
        <label class="rows justify-between mb-2 capitalize"
          >{{ k === 'release' ? 'Release date' : k }}
          <select class="normal-case" v-model="filters[k].mode">
            <option v-for="m in modes[k]" :key="m">{{ m }}</option>
          </select>
        </label>
        <template v-if="needsValue(filters[k].mode)">
          <input
            class="w-full"
            :aria-label="k"
            :type="k === 'release' ? 'date' : 'number'"
            v-model="filters[k].value"
          />
          <input
            v-if="filters[k].mode === 'between'"
            class="w-full mt-2"
            :aria-label="k + ' upper bound'"
            :type="k === 'release' ? 'date' : 'number'"
            v-model="filters[k].end"
          />
        </template>
      </div>
      <label class="rows justify-between self-start"
        >Series status<select v-model="filters.status">
          <option value="">Any</option>
          <option>Ongoing</option>
          <option>Finished</option>
          <option>Abandoned</option>
        </select></label
      >
    </div>
    <div class="dialog-bar">
      <button class="action" @click="reset">Reset</button
      ><button class="action primary" @click="dialog?.close()">Show {{ count }} results</button>
    </div>
  </dialog>
  <dialog ref="bulk" aria-label="Edit books">
    <form action="/books/bulk-edit" method="POST">
      <div class="dialog-bar">
        Edit {{ selected.length }} books<button type="button" class="action" @click="bulk?.close()">
          Cancel
        </button>
      </div>
      <input type="hidden" name="_csrf" :value="csrfToken" /><input
        type="hidden"
        name="books"
        :value="selected.join(',')"
      />
      <div v-for="k in editable" :key="k" class="p-4">
        <label class="rows capitalize mb-2"
          >{{ k
          }}<select v-model="edits[k].mode" :name="'edit-' + k + '-mode'">
            <option>Add</option>
            <option>Remove</option>
            <option>Overwrite</option>
          </select></label
        >
        <TagInput
          :name="'edit-' + k"
          :autocomplete-items="choices[k]"
          @update="edits[k].values = $event"
        />
        <p v-if="edits[k].mode === 'Overwrite'">
          Replaces all direct {{ k }}, including when empty.
        </p>
      </div>
      <div class="dialog-bar"><button class="action primary">Apply</button></div>
    </form>
  </dialog>
</template>
<style scoped>
@media (hover: hover) {
  .group:not(:hover) .pick:not(:checked, :focus) {
    opacity: 0;
  }
}
</style>
