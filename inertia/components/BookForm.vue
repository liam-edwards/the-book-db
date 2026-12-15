<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import { computed, ref } from 'vue'
import Header from './Header.vue'
import TagInput, { type TagInputItem } from './TagInput.vue'
import SeriesInput from './SeriesInput.vue'
import LinkInput from './LinkInput.vue'
import { canRefreshCover } from '../../shared/cover_refresh'
import { ownMethods, today } from '~/app/catalogue'
import type { Book, Series, Author, Tag } from '~/app/types'

const props = defineProps<{ book?: Book; tags: Tag[]; authors: Author[]; series: Series[] }>()
const csrf = String(usePage().props.csrfToken)
const query = new URLSearchParams(location.search)
const b = props.book
const title = ref(b?.title ?? '')
const blurb = ref(b?.blurb ?? '')
const pages = ref(b?.pageCount ?? '')
const release = ref(b?.releaseDate ?? '')
const image = ref(b?.imageUrl ?? '')
const refresh = ref(!!b?.refreshMetadata)
const selected = ref<TagInputItem[]>(b?.tags ?? [])
const authorInput = ref<InstanceType<typeof TagInput>>()
const linkInput = ref<InstanceType<typeof LinkInput>>()
const tagsInput = ref<InstanceType<typeof TagInput>>()
const seriesInput = ref<InstanceType<typeof SeriesInput>>()
const seriesId = Number(query.get('series'))
const position = Number(query.get('position') ?? NaN)
const preset = props.series
  .filter((s) => s.id === seriesId)
  .map((s) => ({
    ...s,
    meta: { pivot_order: Number.isFinite(position) && position >= 0 ? position : undefined },
  }))
const discoveryAsin = query.get('asin')?.toUpperCase()
const presetLinks =
  preset.length && discoveryAsin && /^[A-Z0-9]{10}$/.test(discoveryAsin)
    ? [{ name: 'Amazon', url: 'https://www.amazon.com.au/dp/' + discoveryAsin }]
    : []
const asin = ref(query.get('asin') ?? b?.links.find((l) => l.name === 'Amazon')?.url ?? '')
const suggestAutomatically = ref(localStorage.getItem('autoTagBooks') === 'yes')
function submit(event: Event) {
  localStorage.setItem('autoTagBooks', suggestAutomatically.value ? 'yes' : 'no')
  if (!suggestAutomatically.value) return
  const form = event.currentTarget as HTMLFormElement
  const field = form.elements.namedItem('tags') as HTMLInputElement
  field.value = [...selected.value, ...suggestions.value].map((t) => t.id).join(',')
}
const loading = ref(false)
const message = ref('')
const normal = (v: string) =>
  ' ' +
  v
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim() +
  ' '
const suggestions = computed(() => {
  const text = normal(title.value + ' ' + blurb.value)
  return props.tags.filter(
    (t) =>
      normal(t.name).trim().length >= 3 &&
      text.includes(normal(t.name)) &&
      !selected.value.some((s) => s.id === t.id)
  )
})
const savedAsin = ref('')
async function preview(fresh = false) {
  loading.value = true
  message.value = ''
  try {
    const res = await fetch('/amazon/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _csrf: csrf,
        asin: asin.value,
        seriesId: !b && discoveryAsin ? seriesId : undefined,
        fresh,
      }),
    })
    const d = await res.json()
    if (!res.ok) throw Error(d.error || 'Lookup failed.')
    savedAsin.value = d.source === 'discovery' ? asin.value : ''
    title.value ||= d.title
    blurb.value ||= d.blurb || ''
    pages.value ||= d.pageCount || ''
    if (d.imageUrl && (!image.value || (refresh.value && canRefreshCover(release.value, today()))))
      image.value = d.imageUrl
    if (!d.source || !release.value) release.value = d.releaseDate || release.value
    if (!b && discoveryAsin === d.asin && Number.isFinite(d.position))
      seriesInput.value?.fillPosition(seriesId, d.position)
    linkInput.value?.setAmazon(d.url)
    for (const name of d.authors) {
      const matches = props.authors.filter((a) => normal(a.name) === normal(name))
      if (matches.length === 1) authorInput.value?.add(matches[0])
    }
    if (d.source === 'partial') {
      message.value =
        d.problem +
        ' Used the available discovery details. Try again later for the remaining fields.'
      return
    }
    message.value =
      (d.source === 'discovery' ? 'Using saved discovery details. ' : '') +
      'Review ' +
      d.title +
      ' before saving. Authors found: ' +
      (d.authors.join(', ') || 'none') +
      '. Only unique existing matches were selected.'
  } catch (e) {
    message.value = e instanceof Error ? e.message : 'Lookup failed'
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <Head :title="book ? 'Edit book' : 'New book'" /><Header active="Books" />
  <main class="shell panel">
    <h1 class="title mb-5">{{ book ? 'Edit book' : 'New book' }}</h1>
    <div class="rows mb-4">
      <input
        class="grow"
        v-model="asin"
        placeholder="Amazon book URL or ASIN"
        @keydown.enter.prevent="preview()"
      /><button class="action" :disabled="loading || !asin" @click="preview()">
        {{ loading ? 'Looking up…' : 'Fill gaps & update release date' }}
      </button>
      <button
        v-if="savedAsin && savedAsin === asin"
        class="action"
        :disabled="loading"
        @click="preview(true)"
      >
        Check Amazon again
      </button>
    </div>
    <p role="status" class="mb-4" v-if="message">{{ message }}</p>
    <form
      class="grid sm:grid-cols-2 gap-4"
      method="POST"
      @submit="submit"
      :action="book ? '/books/' + book.id + '?_method=PUT' : '/books'"
    >
      <input type="hidden" name="_csrf" :value="csrf" />
      <label
        >Title<input class="w-full" name="title" v-model="title" maxlength="255" required
      /></label>
      <label
        >Release date<input class="w-full" name="releaseDate" type="date" v-model="release"
      /></label>
      <label
        >Page count<input class="w-full" name="pageCount" type="number" min="1" v-model="pages"
      /></label>
      <label
        >Image URL<input class="w-full" name="imageUrl" type="url" maxlength="255" v-model="image"
      /></label>
      <label class="sm:col-span-2"
        >Blurb<textarea class="w-full" name="blurb" rows="7" v-model="blurb"></textarea>
      </label>
      <div>
        Book tags<TagInput
          ref="tagsInput"
          name="tags"
          placeholder="Search tags"
          :autocomplete-items="tags"
          :value="book?.tags"
          @update="selected = $event"
        />
        <label class="block text-sm mt-2"
          ><input type="checkbox" v-model="suggestAutomatically" /> Auto-add matching tags on save
          (remember on this device)</label
        >
        <div class="rows mt-2" v-if="suggestions.length">
          Suggested
          <button
            type="button"
            class="chip"
            v-for="t in suggestions"
            :key="t.id"
            @click="tagsInput?.add(t)"
          >
            + {{ t.name }}
          </button>
          <button
            type="button"
            class="action"
            @click="suggestions.forEach((t) => tagsInput?.add(t))"
          >
            Apply all
          </button>
        </div>
      </div>
      <div>
        Authors<TagInput
          ref="authorInput"
          name="authors"
          placeholder="Search authors"
          :autocomplete-items="authors"
          :value="book?.authors"
        />
      </div>
      <div class="sm:col-span-2">
        Series and position<SeriesInput
          ref="seriesInput"
          name="series"
          :series="series"
          :value="book?.series ?? preset"
        />
      </div>
      <div class="sm:col-span-2">
        Links<LinkInput
          ref="linkInput"
          name="links"
          :predefined-options="['Amazon', 'Goodreads']"
          :value="book?.links ?? presetLinks"
        />
      </div>
      <div>
        Owned<TagInput
          name="owned"
          placeholder="Search formats"
          :autocomplete-items="ownMethods"
          :value="ownMethods.filter((m) => book?.ownedStatuses.some((s) => s.method === m.name))"
        />
      </div>
      <div class="grid gap-2">
        <label v-if="$page.props.notificationsEnabled"
          ><input type="checkbox" name="remind" :checked="book?.remind" /> Request release
          reminder</label
        >
        <label
          ><input type="checkbox" name="refreshMetadata" v-model="refresh" /> Refresh missing
          details, upcoming release date and cover from Amazon</label
        >
        <p v-if="refresh" class="text-sm text-martinique-300">
          Amazon can replace an existing cover while the release date is unknown and through seven
          days after release. This includes custom covers.
        </p>
      </div>
      <button class="action primary" :disabled="loading">
        {{ book ? 'Save changes' : 'Add book' }}
      </button>
    </form>
  </main>
</template>
