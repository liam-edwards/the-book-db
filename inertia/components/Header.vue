<script setup lang="ts">
defineProps({
  active: { type: String, required: false, default: '' },
})

const pageSections = [
  ['Home'],
  ['Books', 'Authors', 'Series', 'Tags'],
  ['Read', 'Owned', 'Lists'],
]
</script>

<template>
  <div class="flex w-screen justify-center h-[58px] my-6">
    <div class="w-full md:w-1/3 mx-auto border rounded-xl border-martinique-800 bg-noctis-950 text-martinique-200 fixed z-90">
      <div class="m-4 flex justify-between">
        <div class="flex items-center gap-2 md:gap-6 menu-section" v-for="(section, index) in pageSections" :key="index">
          <a v-for="(page, index) in section" :key="index"
             :href="page === 'Home' ? '/' : `/${page.toLowerCase()}`"
             class="text-center hover:font-bold before:font-bold before:h-0 before:content-[attr(title)] before:invisible before:block"
             :class="{ 'font-bold': active == page }"
             :title="page">{{ page }}</a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@media (max-width: 48rem) {
  .menu-section:nth-of-type(3) {
    display: none;
  }
}
</style>
