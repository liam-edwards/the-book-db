<script setup lang="ts">
import { Link, Head, usePage } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import BookDetails from '~/components/BookDetails.vue'
import type { Series } from '~/app/types'
import { computed } from 'vue'
const props = defineProps<{
  series: Series
  discoveries: { asin: string; title: string; position: number | null }[]
}>()
const csrf = usePage().props.csrfToken
const ordered = computed(() =>
  [...props.series.books].sort(
    (a, b) =>
      (a.meta.pivot_order ?? Infinity) - (b.meta.pivot_order ?? Infinity) ||
      a.title.localeCompare(b.title)
  )
)
</script>
<template>
  <Head :title="series.name" /><Header active="Series" />
  <main class="shell">
    <div class="panel mb-5">
      <div class="rows mb-3">
        <span class="chip">{{ series.status }}</span
        ><span v-if="series.watchFrom" class="chip">Watched</span
        ><Link class="action ml-auto" :href="'/series/' + series.id + '/edit'">Edit series</Link>
      </div>
      <h1 class="title">{{ series.name }}</h1>
      <div class="rows mt-3">
        <a class="chip" v-for="t in series.tags" :key="t.id" :href="'/tags/' + t.id">{{
          t.name
        }}</a>
      </div>
      <div v-if="discoveries.length" class="mt-4">
        <h2 class="text-xl">Discovered books</h2>
        <form
          v-for="d in discoveries"
          :key="d.asin"
          method="POST"
          class="rows my-3"
          :action="'/series/' + series.id + '/dismiss'"
        >
          <input type="hidden" name="_csrf" :value="csrf" /><input
            type="hidden"
            name="asin"
            :value="d.asin"
          />
          <a :href="'https://www.amazon.com.au/dp/' + d.asin" target="_blank" rel="noopener"
            >{{ d.title }} ↗</a
          >
          <a
            class="action"
            :href="
              '/books/create?series=' +
              series.id +
              '&asin=' +
              d.asin +
              (d.position == null ? '' : '&position=' + d.position)
            "
            >Review &amp; add</a
          ><button class="action">Dismiss</button>
        </form>
      </div>
    </div>
    <BookDetails v-for="book in ordered" :key="book.id" :book="book" class="panel mb-5" />
    <p v-if="!ordered.length">No books in this series yet.</p>
  </main>
</template>
