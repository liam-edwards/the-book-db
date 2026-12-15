<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Series } from '~/app/types'

type SeriesInput = {
  id: number
  name: string
  order?: string
}

const props = defineProps<{
  name: string
  classes?: string
  series: Series[]
  value?: Series[]
}>()

const selectedSeries = ref(
  props.value
    ? props.value.map(s => ({
      id: s.id,
      name: s.name,
      order: s.meta.pivot_order,
    })) as SeriesInput[]
    : [] as SeriesInput[]
)
const seriesId = useId()
const dataListId = useId()
const orderId = useId()

const seriesValue = computed(() => {
  return selectedSeries.value.map(v => {
    if (v.order !== undefined) {
      return `${v.id}:${v.order}`
    }
    return v.id
  }).join(';')
})

function addSeries() {
  const seriesEl = document.getElementById(seriesId) as HTMLInputElement
  const series = seriesEl.value
  const orderEl = document.getElementById(orderId) as HTMLInputElement
  const order = orderEl.value
  const seriesDbId = props.series.find(v => v.name === series)?.id
  if (seriesDbId) {
    selectedSeries.value.push({
      id: seriesDbId,
      name: series,
      order: order.length ? order : undefined,
    })
    seriesEl.value = ''
    seriesEl.focus()
    orderEl.value = ''
  }
}

function deleteSeries(index: number) {
  selectedSeries.value.splice(index, 1)
}
</script>

<template>
  <div :class="classes">
    <input type="hidden" :name="name" :value="seriesValue" />
    <div class="flex flex-col gap-2">
      <div class="flex gap-4" v-for="(series, index) in selectedSeries" :key="series.id">
        <input type="text" class="grow bg-transparent border-0 outline-none" readonly :value="series.name" />
        <input type="tel" class="w-[50px] text-center bg-transparent border-0 outline-none" readonly :value="series.order ?? ''" />
        <div class="w-[50px]">
          <button type="button" class="cursor-pointer leading-0 bg-red-500 hover:bg-red-700 border border-red-400 text-white size-full rounded-md transition-colors duration-150 ease-in-out" @click="deleteSeries(index)">
            <span class="material-symbols-outlined">delete</span>
          </button>
        </div>
      </div>
      <div class="flex gap-4">
        <input type="text" :id="seriesId" class="grow" :list="dataListId" placeholder="Series" />
        <datalist :id="dataListId">
          <!-- TODO: Disambiguate series with same names -->
          <option v-for="seriesItem in series.filter(v => !selectedSeries.some(s => s.id === v.id)).sort((a, b) => a.name.localeCompare(b.name))" :key="seriesItem.id" :value="seriesItem.name"></option>
        </datalist>
        <input type="tel" :id="orderId" class="w-[50px] text-center" />
        <div class="w-[50px]">
          <button type="button" class="cursor-pointer leading-0 bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white size-full rounded-md transition-colors duration-150 ease-in-out" @click="addSeries()">
            <span class="material-symbols-outlined">add</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>@reference "~/css/app.css";

input, select, datalist {
  @apply bg-martinique-700;
}
</style>
