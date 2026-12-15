<script setup lang="ts">
import { computed, ref } from 'vue'
import { Head } from '@inertiajs/vue3'
import type { Author, Tag, SeriesSummary } from '~/app/types'
import { useCatalogue } from '~/app/catalogue'
import Header from './Header.vue'
import Cover from './Cover.vue'
import Toolbar from './Toolbar.vue'
import defaultAuthorImage from '~/public/images/author_default.png'

const props = defineProps<{
  section: 'Authors' | 'Tags' | 'Series'
  entries: (Author | Tag | SeriesSummary)[]
}>()
const path = '/' + props.section.toLowerCase()
const filters = ref({
  min: '' as string | number,
  max: '' as string | number,
  from: '' as string | number,
  to: '' as string | number,
  status: '',
  readStatus: '',
  watched: false,
  needsReview: false,
  alias: '',
  parent: '',
  child: '',
})
const initial = { ...filters.value }
const options: Record<string, string> = {
  name: 'Name',
  created_at: 'Recently Added',
  book_count: 'Book count',
}
if (props.section === 'Authors') options.pages_written = 'Pages written'
else options.page_count = 'Page count'
if (props.section === 'Series')
  Object.assign(options, { first_release_date: 'First release', last_release_date: 'Last release' })
const rows = computed(() =>
  props.entries.map((item) => {
    const common = {
      id: item.id,
      name: item.name,
      createdAt: item.createdAt,
      aliases: [] as string[],
      parents: [] as string[],
      children: [] as string[],
      first: '',
      last: '',
      src: '',
      status: '',
      readStatus: '',
      watched: false,
      pendingCount: 0,
    }
    if ('cover' in item || 'count' in item)
      return {
        ...common,
        ...item,
        src: item.cover ? '/img/series/' + item.id + '?v=' + item.cover : '',
      }
    const stats = {
      ...common,
      count: item.books.length,
      pages: item.books.reduce((sum, b) => sum + (b.pageCount ?? 0), 0),
    }
    if ('aliases' in item)
      return {
        ...stats,
        aliases: item.aliases.map((a) => a.name.toLowerCase()),
        src: item.imageUrl || defaultAuthorImage,
      }
    return {
      ...stats,
      parents: item.parentTags.map((t) => t.name),
      children: item.childTags.map((t) => t.name),
    }
  })
)
const dialog = ref<HTMLDialogElement>()
const active = computed(
  () => Object.entries(filters.value).filter(([, val]) => val !== false && val !== '').length
)
const { page, search, sort, descending, count, pageCount, items } = useCatalogue(
  props.section,
  () => rows.value,
  (r, term) => {
    const f = filters.value
    return (
      (r.name.toLowerCase().includes(term) || r.aliases.some((a) => a.includes(term))) &&
      (f.min === '' || r.count >= +f.min) &&
      (f.max === '' || r.count <= +f.max) &&
      (f.from === '' || r.pages >= +f.from) &&
      (f.to === '' || r.pages <= +f.to) &&
      (!f.status || f.status === r.status) &&
      (!f.readStatus || f.readStatus === r.readStatus) &&
      (!f.watched || r.watched) &&
      (!f.needsReview || r.pendingCount > 0) &&
      (!f.alias || !!r.aliases.length === (f.alias === 'yes')) &&
      (!f.parent || r.parents.some((p) => p.toLowerCase().includes(f.parent.toLowerCase()))) &&
      (!f.child || r.children.some((c) => c.toLowerCase().includes(f.child.toLowerCase())))
    )
  },
  (r, s) =>
    s === 'name'
      ? r.name
      : s === 'book_count'
        ? r.count
        : s === 'first_release_date'
          ? r.first || null
          : s === 'last_release_date'
            ? r.last || null
            : r.pages,
  'name',
  props.section === 'Tags' ? 60 : 30,
  filters
)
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
      :create="path + '/create'"
    >
      <button class="action" @click="dialog?.showModal()">
        Filters {{ active ? '(' + active + ')' : '' }}
      </button>
      <button v-if="active" @click="filters = { ...initial }">Clear</button>
    </Toolbar>
    <div ref="shelf" :class="section === 'Tags' ? 'rows justify-center' : 'shelf'">
      <a
        v-for="r in items"
        :key="r.id"
        :href="path + '/' + r.id"
        :class="section === 'Tags' ? 'chip' : 'text-center hover:underline'"
      >
        <img
          v-if="section === 'Authors'"
          :src="r.src"
          alt=""
          loading="lazy"
          class="w-full aspect-square object-cover object-top rounded-lg mb-2"
        />
        <Cover v-if="section === 'Series'" :src="r.src" :title="r.name" class="mb-2" />
        {{ r.name }} <small class="text-martinique-300">({{ r.count }})</small>
        <small v-if="r.pendingCount" class="block text-martinique-200"
          >{{ r.pendingCount }} to review</small
        >
      </a>
    </div>
  </main>
  <dialog ref="dialog" aria-labelledby="directory-filters">
    <div class="dialog-bar">
      <h2 id="directory-filters" class="text-xl">{{ section }} filters</h2>
      <button class="action" @click="dialog?.close()">Done</button>
    </div>
    <div class="grid sm:grid-cols-2 gap-4 p-4">
      <template v-if="section === 'Series'">
        <label
          >Series status<select class="w-full" v-model="filters.status">
            <option value="">Any status</option>
            <option>Ongoing</option>
            <option>Finished</option>
            <option>Abandoned</option>
          </select></label
        >
        <label
          >Read status<select class="w-full" v-model="filters.readStatus">
            <option value="">Any read status</option>
            <option>Unread</option>
            <option>Started</option>
            <option>Read</option>
          </select></label
        >
      </template>
      <label
        >Minimum books<input class="w-full" type="number" min="0" v-model="filters.min"
      /></label>
      <label
        >Maximum books<input class="w-full" type="number" min="0" v-model="filters.max"
      /></label>
      <label
        >Minimum pages<input class="w-full" type="number" min="0" v-model="filters.from"
      /></label>
      <label
        >Maximum pages<input class="w-full" type="number" min="0" v-model="filters.to"
      /></label>
      <label v-if="section === 'Series'"
        ><input type="checkbox" v-model="filters.needsReview" /> Has books to review</label
      >
      <label v-if="section === 'Series'"
        ><input type="checkbox" v-model="filters.watched" /> Watched only</label
      >
      <select v-if="section === 'Authors'" aria-label="Aliases" v-model="filters.alias">
        <option value="">Any alias status</option>
        <option value="yes">With aliases</option>
        <option value="no">Without aliases</option>
      </select>
      <template v-if="section === 'Tags'"
        ><input placeholder="Parent tag contains" v-model="filters.parent" /><input
          placeholder="Child tag contains"
          v-model="filters.child"
      /></template>
    </div>
    <div class="dialog-bar">
      <button class="action" @click="filters = { ...initial }">Reset</button
      ><span>{{ count }} results</span>
    </div>
  </dialog>
</template>
