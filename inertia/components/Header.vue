<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ active?: string }>()
const groups = [['Home'], ['Books', 'Authors', 'Series', 'Tags'], ['Read', 'Owned', 'Lists']]
const open = ref(false)
const toggle = ref<HTMLButtonElement>()
function dismiss() {
  open.value = false
  toggle.value?.focus()
}
</script>
<template>
  <header class="site-nav" @keydown.esc="dismiss">
    <div class="flex justify-between items-center md:hidden">
      <a href="/" class="font-bold">The Book DB</a>
      <button
        ref="toggle"
        class="action"
        aria-controls="sections"
        :aria-expanded="open"
        @click="open = !open"
      >
        {{ open ? 'Close' : 'Menu' }} {{ open ? '×' : '☰' }}
      </button>
    </div>
    <nav id="sections" aria-label="Main" class="md:flex" :class="open ? 'mt-2 md:mt-0' : 'hidden'">
      <div class="nav-group" v-for="group in groups" :key="group[0]">
        <a
          v-for="p in group"
          :key="p"
          :href="p === 'Home' ? '/' : '/' + p.toLowerCase()"
          :aria-current="active === p ? 'page' : undefined"
          >{{ p }}</a
        >
      </div>
    </nav>
  </header>
</template>
<style scoped>
.site-nav {
  width: min(50rem, 100% - 1.5rem);
  position: sticky;
  top: 0.5rem;
  z-index: 80;
  margin: 1rem auto 1.5rem;
  background: var(--color-noctis-950);
  border: 1px solid var(--color-martinique-800);
  border-radius: 0.85rem;
  padding: 0.5rem 0.8rem;
  color: var(--color-martinique-100);
  box-shadow: 0 4px 20px #0003;
}
nav {
  max-height: calc(100dvh - 6rem);
  overflow-y: auto;
}
.nav-group {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding-block: 0.35rem;
}
.nav-group + .nav-group {
  border-top: 1px solid var(--color-martinique-600);
}
@media (width < 48rem) {
  .nav-group {
    text-align: center;
  }
  .nav-group:first-child {
    grid-template-columns: 1fr;
  }
  .nav-group:last-child {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (min-width: 48rem) {
  .nav-group {
    display: flex;
    flex: auto;
    justify-content: space-evenly;
    padding: 0;
  }
  .nav-group + .nav-group {
    border-top: 0;
    border-left: 1px solid var(--color-martinique-600);
  }
}
nav a {
  padding: 0.65rem 0.8rem;
  border-radius: 0.5rem;
}
nav a:hover,
nav [aria-current] {
  background: var(--color-martinique-900);
  color: white;
}
</style>
