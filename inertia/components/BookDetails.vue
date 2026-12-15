<script setup lang="ts">
import { computed } from 'vue'
import type { Book } from '~/app/types'
import { formatDate } from '~/app/catalogue'
import Cover from './Cover.vue'
const props = defineProps<{ book: Book; detail?: boolean }>()
const summary = computed(() => {
  const n = props.book.readLogs.filter((l) => l.finishDate).length
  const current = props.book.readLogs.some((l) => l.startDate && !l.finishDate)
  return (
    [n ? 'Read ' + n + (n === 1 ? ' time' : ' times') : '', current ? 'Currently reading' : '']
      .filter(Boolean)
      .join(' · ') || 'Unread'
  )
})
</script>
<template>
  <article class="grid md:grid-cols-[minmax(12rem,30%)_1fr] gap-5 md:gap-8">
    <a :href="'/books/' + book.id" class="block w-full max-md:max-w-52 mx-auto self-start"
      ><Cover
        :title="book.title"
        :src="book.imageUrl ? '/img/book/' + book.id + '?w=' + (detail ? 406 : 304) : undefined"
    /></a>
    <div class="flex flex-col gap-3">
      <div v-if="book.series.length" class="rows text-martinique-300 italic">
        <a v-for="s in book.series" :key="s.id" :href="'/series/' + s.id"
          >{{ s.name }} <span v-if="s.meta.pivot_order != null">#{{ s.meta.pivot_order }}</span></a
        >
      </div>
      <component :is="detail ? 'h1' : 'h2'" class="title"
        ><a :href="'/books/' + book.id">{{ book.title }}</a></component
      >
      <div class="rows text-lg">
        <a v-for="a in book.authors" :key="a.id" :href="'/authors/' + a.id">{{ a.name }}</a>
      </div>
      <div class="rows text-noctis-200">
        <a
          v-for="l in [...book.links].sort((a, b) => a.name.localeCompare(b.name))"
          :key="l.id"
          :href="l.url"
          target="_blank"
          rel="noopener noreferrer"
          >{{ l.name }} ↗</a
        >
      </div>
      <slot name="actions" />
      <p v-for="(p, i) in book.blurb?.split('\n')" :key="i" class="text-martinique-200">{{ p }}</p>
      <div class="rows">
        <a
          v-for="tag in [...book.effectiveTags].sort((a, b) => a.name.localeCompare(b.name))"
          :key="tag.id"
          :href="'/tags/' + tag.id"
          class="chip"
          >{{ tag.name }}</a
        >
      </div>
      <p class="mt-auto">
        {{
          [
            book.pageCount ? book.pageCount + ' pages' : '',
            book.releaseDate ? formatDate(book.releaseDate) : '',
          ]
            .filter(Boolean)
            .join(' · ')
        }}
      </p>
      <div class="rows border-t border-martinique-800 pt-3">
        <slot name="logs" :summary="summary"
          ><span>{{ summary }}</span></slot
        >
        <span v-for="s in book.ownedStatuses" :key="s.id" class="chip" :data-method="s.method">{{
          s.method
        }}</span>
      </div>
    </div>
  </article>
</template>
<style scoped>
a:hover {
  text-decoration: underline;
}
[data-method='Paperback'] {
  background-color: #11734b;
  color: #d4edbc;
}

[data-method='Hardcover'] {
  background-color: #0a53a8;
  color: #bfe0f6;
}

[data-method='Audible'] {
  background-color: #ffe5a0;
  color: #473821;
}

[data-method='Kindle'] {
  background-color: #bfe1f6;
  color: #0a53a8;
}

[data-method='Kindle Unlimited'] {
  background-color: #b10202;
  color: #ffcfc9;
}
</style>
