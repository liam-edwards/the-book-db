<script setup lang="ts">
  import { Head } from '@inertiajs/vue3'
  import Header from '~/components/Header.vue'
  import FullCalendar from '@fullcalendar/vue3'
  import dayGridPlugin from '@fullcalendar/daygrid'
  import type { Book } from '~/app/types'

  const activePage = 'Home'

  const props = defineProps<{
    books: Book[]
  }>()

  type BaseEvent = {
    classNames?: string[]
    borderColor?: string
    backgroundColor?: string
    textColor?: string
    display?: 'auto' | 'block' | 'list-item' | 'background' | 'inverse-background' | 'none'
  }

  type ReleaseEvent = BaseEvent & {
    title: string
    date: string
    url: string
    display: 'list-item'
  }
  type ReadingEvent = BaseEvent & {
    title: string
    url: string
    start: string
    end?: string
  }
  type Event = ReleaseEvent | ReadingEvent

  function addDay(date: string): string {
    const d = new Date(date)
    d.setDate(d.getDate() + 1)
    return d.toLocaleDateString('en-CA')
  }

  const events: Event[] = props.books.map(book => ({
    title: `${book.title} release`,
    date: book.releaseDate,
    url: `/books/${book.id}`,
    display: 'list-item',
    classNames: ['text-martinique-500'],
    borderColor: 'var(--color-noctis-400)',
  })) as ReleaseEvent[]

  props.books.forEach(book => {
    book.readLogs.filter(l => l.startDate).forEach(log => {
      const event: ReadingEvent = {
        title: `Reading ${book.title}`,
        url: `/books/${book.id}`,
        start: log.startDate!,
        end: addDay(log.finishDate ?? (new Date()).toISOString()),
      }
      events.push(event)
    })
  })

  const calendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [ dayGridPlugin ],
    events,
  }
</script>

<template>
  <Head :title="activePage" />

  <Header :active="activePage" />

  <!--
    TOOD: Add calendar: https://fullcalendar.io/docs/vue
    Calendar should display as a widget that will go to its own page.
    It will display "long events" for when books were read, and reminders for upcoming releases.
  -->
  <div class="w-7xl max-w-screen mx-auto my-5">
    <FullCalendar :options="calendarOptions" />
  </div>
</template>
