import { computed, ref, useTemplateRef, watch, type Ref } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import type { Book } from './types'

export const ownMethods = ['Paperback', 'Hardcover', 'Audible', 'Kindle', 'Kindle Unlimited'].map(
  (name, i) => ({ id: i + 1, name })
)
export const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Australia/Sydney' }).format(new Date())
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat('en-AU', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date))
export const lastRead = (book: Book) =>
  book.readLogs
    .flatMap((l) => (l.finishDate ? [l.finishDate] : []))
    .sort()
    .at(-1)

export function useCatalogue<T extends { id: number; createdAt?: string | null }>(
  section: string,
  source: () => T[],
  matches: (item: T, term: string) => boolean,
  key: (item: T, sort: string) => string | number | undefined | null,
  first: string,
  size: number,
  filters: Ref
) {
  const prefix = section.toLowerCase() + '_'
  const search = ref('')
  const sort = ref(localStorage.getItem(prefix + 'sort') ?? first)
  const descending = ref(localStorage.getItem(prefix + 'sortDirection') === 'arrow_downward')
  watch(sort, (current, previous) => {
    if (current === 'created_at') descending.value = true
    else if (previous === 'created_at') descending.value = false
  })
  const shelf = useTemplateRef<HTMLElement>('shelf')
  const pageSize = ref(size)
  // Anchor the first item chosen by the reader across repeated resizes.
  const anchor = ref(0)
  const page = computed({
    get: () => Math.floor(anchor.value / pageSize.value) + 1,
    set: (value: number) => {
      anchor.value = (value - 1) * pageSize.value
    },
  })
  useResizeObserver(shelf, ([entry]) => {
    // auto-fill exposes all resolved tracks, even on a short final page.
    const tracks = getComputedStyle(entry.target).gridTemplateColumns
    if (!tracks || tracks === 'none') return
    const columns = tracks.split(/\s+/).length
    pageSize.value = Math.max(1, Math.round(size / columns)) * columns
  })
  const collator = new Intl.Collator('en-AU', { numeric: true, sensitivity: 'base' })
  const result = computed(() => {
    const term = search.value.trim().toLowerCase()
    const recent = sort.value === 'created_at'
    return source()
      .filter((item) => matches(item, term))
      .map((item) => ({
        item,
        value: recent
          ? item.createdAt
            ? Date.parse(item.createdAt)
            : null
          : key(item, sort.value),
      }))
      .sort(({ value: a, item: left }, { value: b, item: right }) => {
        // Imports can share timestamps or have no creation date at all.
        if (recent && a === b) return descending.value ? right.id - left.id : left.id - right.id
        if (a === null || a === undefined || b === null || b === undefined)
          return Number(a === null || a === undefined) - Number(b === null || b === undefined)
        const delta =
          typeof a === 'number' && typeof b === 'number'
            ? a - b
            : collator.compare(String(a), String(b))
        return descending.value ? -delta : delta
      })
      .map((row) => row.item)
  })
  watch(
    [search, sort, descending, filters],
    () => {
      page.value = 1
      localStorage.setItem(prefix + 'sort', sort.value)
      localStorage.setItem(
        prefix + 'sortDirection',
        descending.value ? 'arrow_downward' : 'arrow_upward'
      )
    },
    { deep: true }
  )
  return {
    page,
    search,
    sort,
    descending,
    count: computed(() => result.value.length),
    pageCount: computed(() => Math.ceil(result.value.length / pageSize.value)),
    items: computed(() =>
      result.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
    ),
  }
}
