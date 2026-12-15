<script setup lang="ts">
import { Head } from '@inertiajs/vue3'
import Header from '~/components/Header.vue'
import type { Series } from '~/app/types'

defineProps<{
  series: Series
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
</script>

<template>
  <Head :title="series.name" />

  <Header />

  <div class="w-7xl max-w-screen mx-auto bg-martinique-950 rounded-md p-4 relative">
    <p class="ribbon" :data-status="series.status">{{ series.status }}</p>
    <h1 id="series-title" class=" font-serif font-bold text-noctis-950 border-b border-b-martinique-500 -mx-4 mb-5 pl-38 pr-4 flex justify-between items-center">{{ series.name }} <a :href="`/series/${series.id}/edit`" class="material-symbols-outlined text-4xl!">edit</a></h1>
    <div class="flex flex-col gap-8">
      <div v-for="book in series.books.sort((a, b) => {
          if (!a.meta.pivot_order) return 1
          if (!b.meta.pivot_order) return -1
          return a.meta.pivot_order - b.meta.pivot_order
        })" :key="book.id"
           class="flex max-md:flex-wrap gap-8">
        <a :href="`/books/${book.id}`" class="w-full md:w-3/12 block">
          <img :src="`/img/book/${book.id}?w=304`" v-if="book.imageUrl" :alt="book.title" class="w-1/2 md:w-full mx-auto" />
          <div v-else class="p-4 h-[608px] bg-black flex place-items-center text-center text-white font-serif">
            <span class="text-5xl w-full">{{ book.title }}</span>
          </div>
        </a>
        <div class="w-full md:w-9/12 relative pb-6">
          <div class="flex gap-4">
            <a v-for="series in book.series" :key="series.id" :href="`/series/${series.id}`"
               class="italic text-martinique-400 hover:underline underline-offset-2">{{ series.name }} <span v-if="series.meta.pivot_order">#{{ series.meta.pivot_order }}</span></a>
          </div>
          <a :href="`/books/${book.id}`" class="font-bold font-serif text-4xl text-noctis-950 flex justify-between border-b-2 border-martinique-800 mb-2">{{ book.title }}</a>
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
            <span class="block text-martinique-200 hover:underline">
              <p v-if="book.readLogs.length === 0">Unread</p>
              <p v-else-if="book.readLogs.filter(l => l.finishDate).length">Read {{ book.readLogs.filter(l => l.finishDate).length }} times</p>
              <p v-else>Currently Reading</p>
            </span>
            <a class="flex gap-2 text-martinique-200">
              <span v-for="status in book.ownedStatuses" :key="status.id" class="px-3 rounded-full" :data-method="status.method">{{ status.method }}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
#series-title {
  font-size: min(var(--text-7xl), 5vw + 1rem);
}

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

/* HTML: <div class="ribbon">Your text content</div> */
.ribbon {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
}
.ribbon {
  --f: .5em; /* control the folded part*/
  --r: .8em; /* control the ribbon shape */

  position: absolute;
  top: 1.5rem;
  left: calc(-1*var(--f));
  padding-inline: .25em;
  line-height: 1.8;
  border-bottom: var(--f) solid #0005;
  border-right: var(--r) solid #0000;
  clip-path:
    polygon(0 0,0 calc(100% - var(--f)),var(--f) 100%,
    var(--f) calc(100% - var(--f)),100% calc(100% - var(--f)),
    calc(100% - var(--r)) calc(50% - var(--f)/2),100% 0);

  &[data-status="Ongoing"] {
    background: #987F69;
  }

  &[data-status="Abandoned"] {
    background: #b10202;
  }

  &[data-status="Finished"] {
    background: #11734b;
  }
}
</style>
