<script setup lang="ts">
import { ref, computed } from 'vue'
import { Head } from '@inertiajs/vue3'
import { useMediaQuery } from '@vueuse/core'
import Header from '~/components/Header.vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import type { Book } from '~/app/types'
import { today, formatDate } from '~/app/catalogue'
const props = defineProps<{ books: Book[] }>()
const compact = useMediaQuery('(max-width: 720px)')
const now = today()
const month = ref(now.slice(0, 7) + '-01')
function step(date: string, n: number, unit: 'day' | 'month') {
  const d = new Date(date)
  if (unit === 'day') d.setUTCDate(d.getUTCDate() + n)
  else d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 10)
}
const heading = computed(() =>
  new Intl.DateTimeFormat('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(month.value)
  )
)
const events = props.books
  .flatMap((b) => {
    const url = '/books/' + b.id
    const rows = b.readLogs
      .filter((l) => l.startDate || l.finishDate)
      .map((l) => ({
        start: (l.startDate || l.finishDate)!,
        end: step(l.finishDate || now, 1, 'day'),
        title: (l.startDate ? 'Reading ' : 'Finished ') + b.title,
        url,
        display: 'block',
      }))
    if (b.releaseDate)
      rows.push({
        title: b.title + ' release',
        start: b.releaseDate,
        end: step(b.releaseDate, 1, 'day'),
        url,
        display: 'list-item',
      })
    return rows
  })
  .sort((a, b) => a.start.localeCompare(b.start))
const agenda = computed(() =>
  events.filter((e) => e.start < step(month.value, 1, 'month') && e.end > month.value)
)
const calendarOptions = {
  initialView: 'dayGridMonth',
  initialDate: now,
  plugins: [dayGridPlugin],
  height: 'auto',
  dayMaxEvents: 4,
  events,
}
</script>
<template>
  <Head title="Home" /><Header active="Home" />
  <main class="shell">
    <FullCalendar v-if="!compact" :options="calendarOptions" />
    <section v-else>
      <div class="rows mb-4">
        <h1 class="title mr-auto">{{ heading }}</h1>
        <button class="action" @click="month = now.slice(0, 7) + '-01'">Today</button>
      </div>
      <div class="rows justify-between mb-4">
        <button class="action" @click="month = step(month, -1, 'month')">← Previous</button
        ><button class="action" @click="month = step(month, 1, 'month')">Next →</button>
      </div>
      <a class="panel block mb-3" v-for="(event, i) in agenda" :key="i" :href="event.url">
        <p class="text-sm text-noctis-200 mb-1">
          {{ formatDate(event.start)
          }}<template v-if="event.end !== step(event.start, 1, 'day')">
            – {{ formatDate(step(event.end, -1, 'day')) }}</template
          >
        </p>
        {{ event.title }}
      </a>
      <p v-if="!agenda.length" class="panel">No releases or reading entries this month.</p>
    </section>
  </main>
</template>
<style>
.fc {
  --fc-border-color: var(--color-martinique-800);
  --fc-page-bg-color: var(--color-martinique-950);
  --fc-event-bg-color: var(--color-noctis-800);
  --fc-event-border-color: var(--color-noctis-400);
  --fc-list-event-hover-bg-color: var(--color-martinique-900);
}
.fc .fc-daygrid-event {
  white-space: normal;
}
</style>
